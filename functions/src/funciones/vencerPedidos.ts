// `vencerPedidos` (tarea 6.1; spec `vida-del-pedido`, "Los vencimientos corren solos";
// ADR 011, sección 5): la function programada que suelta las reservas vencidas y
// pasa a `vencido` los pedidos que se cayeron.
//
// Cada 30 minutos hace dos consultas y, por cada pedido que encuentra, UNA transacción:
//
//   1. Reservas para soltar:  reservaActiva == true  y  reservaVenceEn <= ahora
//        → libera stock y cupón, `reservaActiva = false`; el estado no cambia
//          (la pre-reserva de Mercado Pago).
//   2. Pedidos para vencer:   estado == "esperando_pago"  y  venceEn <= ahora
//        → `vencido`, liberando si la reserva seguía activa.
//
// Las consultas sólo BUSCAN (devuelven ids, sin datos). Entre la búsqueda y la
// escritura el pedido pudo pagarse, recibir un comprobante o ser liberado por
// otra corrida, así que la transacción lo vuelve a leer y decide de nuevo con el
// dominio (`debeVencerPedido`, `debeSoltarReserva`). Un pedido en
// `comprobante_recibido` NUNCA se toca: es firme y sólo un admin lo saca (N4).
//
// Los dos índices compuestos que piden estas consultas están en `firestore.indexes.json`.
// El emulador no los exige: sin ellos, en producción las consultas fallan y nada
// vence nunca. Por eso un fallo se loguea con el marcador fijo `MARCADOR_DE_FALLO`,
// que es lo que mira la alerta (tarea 6.4).

import {getApps, initializeApp} from "firebase-admin/app";
import {getFirestore, Timestamp, type Firestore, type Query} from "firebase-admin/firestore";
import {logger} from "firebase-functions/logger";
import {onSchedule} from "firebase-functions/scheduler";
import {pedido as esquemaPedido} from "../contratos/index.js";
import {debeSoltarReserva, debeVencerPedido, resolverEfectoDeReserva, resolverTransicion} from "../dominio/index.js";
import {REGION} from "./comun/llamada.js";
import {escribirReserva, leerReserva, notaDeSalteadas, relojesAEscribir} from "./comun/reserva.js";

/**
 * El texto fijo de cada log de error de esta function. La alerta de Cloud Monitoring
 * (tarea 6.4) filtra por este mensaje: no se cambia sin cambiar la alerta.
 */
export const MARCADOR_DE_FALLO = "vencerPedidos: fallo";

/** Cuántos pedidos por consulta y por corrida. Si hay más, los agarra la corrida siguiente. */
const LOTE = 200;

/** Lo único que se lee del pedido: tolerante con el resto del documento. */
const camposDelPedido = esquemaPedido.pick({
  estado: true,
  reservaActiva: true,
  lineas: true,
  descuentos: true,
  venceEn: true,
  reservaVenceEn: true,
});

export interface OpcionesDeVencimiento {
  /** La hora de la corrida, en milisegundos. El núcleo no lee el reloj. */
  ahoraMs: number;
}

export interface ResumenDeVencimientos {
  /** Pedidos distintos que las consultas trajeron. */
  candidatos: number;
  vencidos: number;
  /** Pre-reservas soltadas sin cambiar el estado. */
  soltadas: number;
  /** Candidatos que, al releerlos, ya no había nada que hacer (otra corrida o un pago ganó). */
  sinCambio: number;
  /** Pedidos ilegibles que se apartaron para revisar a mano (también cuentan en `errores`). */
  enRevision: number;
  /** Pedidos o consultas que fallaron. Cada uno quedó en el log con `MARCADOR_DE_FALLO`. */
  errores: number;
}

type Resultado = "vencido" | "soltada" | "sin_cambio" | "en_revision";

/**
 * Del error, sólo QUÉ es: nombre y código. Nunca el mensaje: el de un error de datos
 * (un zod, un Firestore) puede traer un valor del pedido, que es de quien compró.
 */
function huellaDe(error: unknown): {tipo: string; codigo?: string | number} {
  if (!(error instanceof Error)) {
    return {tipo: typeof error};
  }
  const {code, codigo} = error as Error & {code?: unknown; codigo?: unknown};
  const sello = [code, codigo].find((valor): valor is string | number => typeof valor === "string" || typeof valor === "number");
  return sello === undefined ? {tipo: error.name} : {tipo: error.name, codigo: sello};
}

/** Lo que queda escrito en `motivoRevision` de un pedido que no se pudo leer (cabe en 200 caracteres). */
const MOTIVO_ILEGIBLE = "No se pudo leer el pedido: revisalo a mano";

/**
 * Una transacción por pedido: relee, decide de nuevo y escribe estado, reserva,
 * relojes e historial juntos.
 */
async function procesarPedido(db: Firestore, pedidoId: string, ahoraMs: number): Promise<Resultado> {
  const ref = db.collection("pedidos").doc(pedidoId);
  const ahora = Timestamp.fromMillis(ahoraMs);

  return db.runTransaction(async (tx): Promise<Resultado> => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      return "sin_cambio";
    }
    const analisis = camposDelPedido.safeParse(snap.data());
    if (!analisis.success) {
      // Un pedido que no cumple el contrato no se puede vencer (no sabemos qué stock devolver).
      // Si se lo dejara como está, con su reloj viejo, volvería a salir primero en cada
      // consulta: con 200 así, taparía a todos los demás para siempre. Se lo aparta:
      // sus relojes pasan a `null` (ya no cumple ninguna de las dos consultas) y queda
      // frenado para revisar. NO se toca el stock ni `reservaActiva`: sin leer las líneas
      // sólo se adivinaría. Lo arregla una persona, a mano (el id queda en el log).
      const previo: unknown = snap.get("motivoRevision");
      tx.update(ref, {
        requiereRevision: true,
        motivoRevision: [MOTIVO_ILEGIBLE, typeof previo === "string" ? previo : undefined]
          .filter((parte): parte is string => parte !== undefined)
          .join("; ")
          .slice(0, 200),
        venceEn: null,
        reservaVenceEn: null,
        actualizadoEn: ahora,
      });
      return "en_revision";
    }
    const pedido = analisis.data;

    const reloj = {
      estado: pedido.estado,
      reservaActiva: pedido.reservaActiva,
      reservaVenceEnMs: pedido.reservaVenceEn === null ? null : pedido.reservaVenceEn.toMillis(),
      venceEnMs: pedido.venceEn === null ? null : pedido.venceEn.toMillis(),
    };
    // Si el pedido ya se cae, vence (y libera de paso); si no, sólo se suelta la pre-reserva.
    const accion = debeVencerPedido(reloj, ahoraMs) ? "vencer" : debeSoltarReserva(reloj, ahoraMs) ? "soltar_reserva" : undefined;
    if (accion === undefined) {
      return "sin_cambio";
    }

    const resuelta = resolverTransicion(accion, {estado: pedido.estado, requiereRevision: false}, "sistema");
    const efecto = resolverEfectoDeReserva(resuelta.fila.reserva, pedido.reservaActiva);

    // Todas las lecturas antes de la primera escritura.
    const lectura = await leerReserva(db, tx, pedido, efecto);

    const reserva = escribirReserva(tx, lectura, pedido, efecto);
    tx.update(ref, {
      estado: resuelta.a,
      reservaActiva: reserva.reservaActiva,
      ...relojesAEscribir(resuelta.fila.relojes),
      actualizadoEn: ahora,
    });

    const motivo = [
      accion === "vencer" ? "Venció el plazo de pago" : "Venció la pre-reserva: se soltó el stock",
      notaDeSalteadas(reserva.salteadas),
    ]
      .filter((parte): parte is string => parte !== undefined)
      .join(" · ")
      .slice(0, 200);
    tx.set(ref.collection("transiciones").doc(), {de: resuelta.de, a: resuelta.a, quien: "sistema", cuando: ahora, motivo});

    return accion === "vencer" ? "vencido" : "soltada";
  });
}

/**
 * El núcleo. Las dos consultas sólo traen ids (`select()`): los datos se leen
 * dentro de la transacción. Una consulta que falla (típicamente, un índice que
 * falta) no impide procesar la otra, y deja su marcador en el log.
 */
export async function vencerPedidosNucleo(db: Firestore, opciones: OpcionesDeVencimiento): Promise<ResumenDeVencimientos> {
  const {ahoraMs} = opciones;
  const ahora = Timestamp.fromMillis(ahoraMs);
  const resumen: ResumenDeVencimientos = {candidatos: 0, vencidos: 0, soltadas: 0, sinCambio: 0, enRevision: 0, errores: 0};

  const pedidos = db.collection("pedidos");
  // Orden explícito por el campo de la desigualdad, el más viejo primero: es el mismo que el
  // de Firestore por defecto y lo cubre el mismo índice (el campo de la desigualdad va último),
  // pero así el `limit` agarra siempre los más atrasados y no depende de un detalle implícito.
  // Índice compuesto 1: pedidos(reservaActiva ASC, reservaVenceEn ASC).
  const paraSoltar: Query = pedidos
    .where("reservaActiva", "==", true)
    .where("reservaVenceEn", "<=", ahora)
    .orderBy("reservaVenceEn", "asc")
    .limit(LOTE);
  // Índice compuesto 2: pedidos(estado ASC, venceEn ASC).
  const paraVencer: Query = pedidos
    .where("estado", "==", "esperando_pago")
    .where("venceEn", "<=", ahora)
    .orderBy("venceEn", "asc")
    .limit(LOTE);

  // Un pedido de transferencia aparece en las dos (su reserva y su plazo coinciden): se procesa una vez.
  const ids = new Set<string>();
  for (const [nombre, consulta] of [
    ["soltar", paraSoltar],
    ["vencer", paraVencer],
  ] as const) {
    try {
      const resultado = await consulta.select().get();
      resultado.forEach((doc) => ids.add(doc.id));
    } catch (error) {
      resumen.errores += 1;
      // Sólo qué consulta y qué tipo de error: el mensaje no se loguea.
      logger.error(MARCADOR_DE_FALLO, {consulta: nombre, ...huellaDe(error)});
    }
  }
  resumen.candidatos = ids.size;

  // Uno por uno: con una impresora y dos admins, nunca va a haber muchos, y así un
  // pico no abre cientos de transacciones a la vez.
  for (const pedidoId of ids) {
    try {
      const resultado = await procesarPedido(db, pedidoId, ahoraMs);
      if (resultado === "vencido") resumen.vencidos += 1;
      else if (resultado === "soltada") resumen.soltadas += 1;
      else if (resultado === "en_revision") {
        // Sigue siendo un fallo (alguien tiene que mirarlo), pero queda apartado: no vuelve a salir.
        resumen.enRevision += 1;
        resumen.errores += 1;
        logger.error(MARCADOR_DE_FALLO, {pedidoId, motivo: "pedido_ilegible_apartado_para_revision"});
      } else resumen.sinCambio += 1;
    } catch (error) {
      // Un pedido que falla no frena a los demás. Sólo el id y el tipo de error: nada del pedido.
      resumen.errores += 1;
      logger.error(MARCADOR_DE_FALLO, {pedidoId, ...huellaDe(error)});
    }
  }

  return resumen;
}

/** La base de la function real. Los tests pasan su propio `db` al núcleo y no pasan por acá. */
function dbPerezosa(): Firestore {
  if (getApps().length === 0) {
    initializeApp();
  }
  return getFirestore();
}

export const vencerPedidos = onSchedule(
  {
    // Cada 30 minutos (Agus, 2026-12-16): con transferencia (72 h) la diferencia no se nota,
    // y son 96 lecturas por día en vez de 576. Mercado Pago (pre-reserva de 15 min) todavía
    // no está prendido: cuando entre, se revisa si hace falta bajarlo (ADR 011, sección 5).
    schedule: "every 30 minutes",
    region: REGION,
    timeZone: "America/Argentina/Buenos_Aires",
    timeoutSeconds: 300,
  },
  async () => {
    const resumen = await vencerPedidosNucleo(dbPerezosa(), {ahoraMs: Date.now()});
    logger.info("vencerPedidos: corrida", resumen);
    if (resumen.errores > 0) {
      // Que la corrida figure como fallida, además del log de cada error.
      throw new Error(`${MARCADOR_DE_FALLO}: ${resumen.errores} error(es) en la corrida`);
    }
  },
);
