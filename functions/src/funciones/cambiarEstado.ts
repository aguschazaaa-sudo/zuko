// `cambiarEstado` (tarea 7.1; spec `vida-del-pedido`): la única puerta por la que un
// admin mueve un pedido. Callable, sólo admin.
//
// QUÉ transición hace y si vale desde el estado actual lo decide la tabla única del
// dominio (`resolverTransicion`); esto sólo la aplica, en UNA transacción:
//
//   leer el pedido → resolver la transición → leer lo que la reserva necesita
//   → escribir estado, reserva (stock y cupón), relojes, revisión e historial.
//
// Todo lo que decide (estado, `reservaActiva`, stock) se lee DENTRO de la transacción.
// Por eso dos admins que confirman a la vez dejan un solo cambio y una sola reserva:
// el segundo relee el pedido ya pagado y la tabla no tiene "confirmar" desde `pagado`.
//
// App Check: no se exige. La gestión (Flutter web) todavía no existe, y esta function
// ya pide una sesión de admin (`admins/{uid}`) en cada llamada, que es la defensa que
// importa acá. Cuando la gestión tenga App Check se suma `enforceAppCheck: true`.

import {getApps, initializeApp} from "firebase-admin/app";
import {FieldValue, getFirestore, Timestamp, type DocumentData, type Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {logger} from "firebase-functions/logger";
import {
  cambioDeEstado,
  pedido as esquemaPedido,
  plazos as esquemaPlazos,
  type CambioDeEstado,
  type MedioPago,
  type RespuestaCambioDeEstado,
} from "../contratos/index.js";
import {
  ErrorDeDominio,
  calcularRelojes,
  esErrorDeDominio,
  motivosDeRevisionAlPagar,
  resolverEfectoDeReserva,
  resolverTransicion,
  textoDeRevision,
  type MotivoRevision,
} from "../dominio/index.js";
import {aErrorDeLlamada, contextoDe, exigirAdmin, REGION, type Contexto} from "./comun/llamada.js";
import {escribirReserva, leerReserva, notaDeSalteadas, relojesAEscribir} from "./comun/reserva.js";

/** Lo único que se lee del pedido: tolerante con el resto del documento. */
const camposDelPedido = esquemaPedido.pick({
  estado: true,
  medioPago: true,
  lineas: true,
  descuentos: true,
  total: true,
  reservaActiva: true,
  requiereRevision: true,
  motivoRevision: true,
  creadoEn: true,
  devolucion: true,
  montoRecibido: true,
});

type PedidoLeido = ReturnType<typeof camposDelPedido.parse>;

export interface OpcionesCambiarEstado {
  /** La hora del cambio, en milisegundos. El núcleo no lee el reloj. */
  ahoraMs: number;
}

/** Cómo se llama cada acción en el historial del pedido. */
const TEXTO_DE_ACCION: Readonly<Record<CambioDeEstado["accion"], string>> = {
  confirmar_transferencia: "Confirmó la transferencia",
  pago_tardio: "Confirmó un pago tardío",
  rechazar_comprobante: "Rechazó el comprobante",
  cancelar: "Canceló el pedido",
  limpiar_revision: "Levantó la revisión",
  iniciar_produccion: "Pasó a producción",
  marcar_listo: "Marcó el pedido listo",
  marcar_enviado: "Marcó el pedido enviado",
  marcar_entregado: "Marcó el pedido entregado",
  marcar_devuelto: "Marcó el paquete devuelto",
  registrar_devolucion_dinero: "Registró la devolución de la plata",
};

/**
 * Confirmar, cobrar tarde o rechazar un comprobante son cosas de la transferencia
 * (la tabla no mira el medio de pago; lo mira esta function). Un pedido de Mercado
 * Pago entra a `pagado` por la consulta a Mercado Pago, no por la mano de un admin.
 */
const SOLO_TRANSFERENCIA: ReadonlySet<CambioDeEstado["accion"]> = new Set<CambioDeEstado["accion"]>([
  "confirmar_transferencia",
  "pago_tardio",
  "rechazar_comprobante",
]);

function verificarReglasPropias(datos: CambioDeEstado, pedido: PedidoLeido): void {
  const medio: MedioPago = pedido.medioPago;
  if (SOLO_TRANSFERENCIA.has(datos.accion) && medio !== "transferencia") {
    throw new ErrorDeDominio("transicion_invalida", `"${datos.accion}" sólo vale para un pedido por transferencia`);
  }
  if (datos.accion === "limpiar_revision" && !pedido.requiereRevision) {
    // Dos admins que lo limpian a la vez: el segundo ve que ya no hay nada que limpiar.
    throw new ErrorDeDominio("transicion_invalida", "El pedido no está frenado para revisar");
  }
  if (datos.accion === "registrar_devolucion_dinero") {
    if (pedido.devolucion !== undefined) {
      // Un solo registro por pedido (el contrato guarda uno): evita anotar dos veces la misma plata.
      throw new ErrorDeDominio("transicion_invalida", "El pedido ya tiene una devolución registrada");
    }
    const tope = Math.max(pedido.total, pedido.montoRecibido ?? 0);
    if (datos.monto > tope) {
      throw new ErrorDeDominio("monto_invalido", "La devolución no puede ser mayor que lo que se cobró");
    }
  }
}

function montoRecibidoDe(datos: CambioDeEstado): number | undefined {
  return datos.accion === "confirmar_transferencia" || datos.accion === "pago_tardio" ? datos.montoRecibido : undefined;
}

/**
 * El núcleo. `ctx` dice quién llama: sin sesión o sin `admins/{uid}`, se rechaza
 * antes de mirar los datos y antes de leer el pedido. Los datos entran como
 * `unknown` y se validan DESPUÉS de saber que es admin: a quien no lo es no se le
 * dice nada de la forma de la entrada (igual que `guardarProducto` y `ajustarStock`).
 */
export async function cambiarEstadoNucleo(
  db: Firestore,
  ctx: Contexto,
  entrada: unknown,
  opciones: OpcionesCambiarEstado,
): Promise<RespuestaCambioDeEstado> {
  const uid = await exigirAdmin(db, ctx);

  const analisis = cambioDeEstado.safeParse(entrada);
  if (!analisis.success) {
    throw new HttpsError("invalid-argument", "Los datos del cambio de estado no son válidos.", {
      problemas: analisis.error.issues.map((problema) => ({camino: problema.path.map(String).join("."), mensaje: problema.message})),
    });
  }
  const datos: CambioDeEstado = analisis.data;

  const ahora = Timestamp.fromMillis(opciones.ahoraMs);
  const ref = db.collection("pedidos").doc(datos.pedidoId);

  return db.runTransaction(async (tx): Promise<RespuestaCambioDeEstado> => {
    // --- Lecturas: todas antes de la primera escritura ---
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new HttpsError("not-found", "No existe ese pedido.");
    }
    const pedido = camposDelPedido.parse(snap.data());

    const resuelta = resolverTransicion(
      datos.accion,
      {estado: pedido.estado, requiereRevision: pedido.requiereRevision},
      "admin",
    );
    const {fila} = resuelta;
    verificarReglasPropias(datos, pedido);

    const efecto = resolverEfectoDeReserva(fila.reserva, pedido.reservaActiva);
    const lectura = await leerReserva(db, tx, pedido, efecto);

    // Rechazar un comprobante devuelve los relojes a su fecha original: hacen falta los plazos.
    let relojesRestaurados: {venceEnMs: number; reservaVenceEnMs: number} | undefined;
    if (fila.relojes === "restaurar") {
      const config = await tx.get(db.collection("config").doc("tienda"));
      const plazos = esquemaPlazos.safeParse(config.data()?.plazos);
      // Sin plazos cargados, `calcularRelojes` se niega (falla cerrado): nada se escribe.
      relojesRestaurados = calcularRelojes(
        pedido.medioPago,
        plazos.success ? plazos.data : undefined,
        pedido.creadoEn.toMillis(),
      );
    }

    // --- Escrituras ---
    const reserva = escribirReserva(tx, lectura, pedido, efecto);

    const motivos: MotivoRevision[] = [];
    if (fila.comparaMonto) {
      const montoRecibido = montoRecibidoDe(datos);
      if (montoRecibido === undefined) {
        throw new ErrorDeDominio("monto_invalido", "Falta el monto recibido");
      }
      motivos.push(...motivosDeRevisionAlPagar(resuelta, pedido.total, montoRecibido));
    }
    if (reserva.faltaLimitada) motivos.push("limitada_agotada");
    if (reserva.cuponAgotado) motivos.push("cupon_agotado");
    const textoDeMotivos = textoDeRevision(motivos);

    const cambios: DocumentData = {
      estado: resuelta.a,
      reservaActiva: reserva.reservaActiva,
      actualizadoEn: ahora,
      ...relojesAEscribir(fila.relojes),
    };
    if (efecto.stock === "apartar") {
      cambios.lineas = reserva.lineas;
    }
    if (relojesRestaurados !== undefined) {
      cambios.venceEn = Timestamp.fromMillis(relojesRestaurados.venceEnMs);
      cambios.reservaVenceEn = Timestamp.fromMillis(relojesRestaurados.reservaVenceEnMs);
    }
    if (fila.guardaEntregadoEn) {
      cambios.entregadoEn = ahora;
    }
    if (datos.accion === "confirmar_transferencia" || datos.accion === "pago_tardio") {
      cambios.montoRecibido = datos.montoRecibido;
    }
    if (datos.accion === "marcar_enviado") {
      // Sin `undefined`: Firestore rechaza un campo sin valor.
      cambios["envio.despacho"] = {
        fecha: ahora,
        ...(datos.seguimiento === undefined ? {} : {seguimiento: datos.seguimiento}),
        ...(datos.costoReal === undefined ? {} : {costoReal: datos.costoReal}),
      };
    }
    if (datos.accion === "registrar_devolucion_dinero") {
      cambios.devolucion = {monto: datos.monto, medio: datos.medio, fecha: Timestamp.fromMillis(Date.parse(datos.fecha))};
    }

    let requiereRevision = pedido.requiereRevision;
    if (datos.accion === "limpiar_revision") {
      requiereRevision = false;
      cambios.requiereRevision = false;
      cambios.motivoRevision = FieldValue.delete();
    } else if (textoDeMotivos !== undefined) {
      requiereRevision = true;
      cambios.requiereRevision = true;
      // Si ya estaba frenado por otra cosa, se suman los motivos (el campo admite 200 caracteres).
      cambios.motivoRevision = [pedido.motivoRevision, textoDeMotivos]
        .filter((parte): parte is string => parte !== undefined)
        .join("; ")
        .slice(0, 200);
    }

    tx.update(ref, cambios);

    const motivoDelHistorial = [
      TEXTO_DE_ACCION[datos.accion],
      datos.motivo,
      textoDeMotivos === undefined ? undefined : `Queda en revisión: ${textoDeMotivos}`,
      notaDeSalteadas(reserva.salteadas),
    ]
      .filter((parte): parte is string => parte !== undefined)
      .join(" · ")
      .slice(0, 200);
    tx.set(ref.collection("transiciones").doc(), {
      de: resuelta.de,
      a: resuelta.a,
      quien: uid,
      cuando: ahora,
      motivo: motivoDelHistorial,
    });

    return {estado: resuelta.a, requiereRevision};
  });
}

/** La base de la function real. Los tests pasan su propio `db` al núcleo y no pasan por acá. */
function dbPerezosa(): Firestore {
  if (getApps().length === 0) {
    initializeApp();
  }
  return getFirestore();
}

export const cambiarEstado = onCall({region: REGION}, async (req) => {
  try {
    return await cambiarEstadoNucleo(dbPerezosa(), contextoDe(req), req.data, {ahoraMs: Date.now()});
  } catch (error) {
    if (!(error instanceof HttpsError) && !esErrorDeDominio(error)) {
      // Sólo el tipo: el mensaje de un error de datos podría traer un valor del pedido.
      logger.error("cambiarEstado: error no controlado", {tipo: error instanceof Error ? error.name : typeof error});
    }
    throw aErrorDeLlamada(error);
  }
});
