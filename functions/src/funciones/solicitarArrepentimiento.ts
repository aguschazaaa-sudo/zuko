// `solicitarArrepentimiento` (tarea 8.2; spec `seguimiento-y-arrepentimiento`).
//
// Callable SIN login: el botón vive sólo en la página de seguimiento. PIDE, no cancela:
// anota la fecha, deja el pedido en revisión y lo escribe en el historial. NO cambia el
// estado, NO toca el stock ni el cupón, NO devuelve plata. Cancelar y devolver lo hace un
// admin después de hablar con quien compró.
//
// Todo lo que decide se vuelve a leer DENTRO de la transacción (el pedido y
// `config/tienda`), con las dos lecturas antes de cualquier escritura. Dos llamadas a
// la vez: una marca y la otra, ya con la marca a la vista, responde `ya_solicitado`
// sin reescribir la fecha.
//
// Qué decide el plazo es del dominio (`evaluarArrepentimiento`). Sin `arrepentimientoDias`
// en `config/tienda` (o con un valor que no es un entero de cero para arriba) el dominio lo
// trata como "no cargado" y deja pedir: "ante la duda, se deja pedir" (spec, "El plazo del
// arrepentimiento es el de la ley"; dominio/arrepentimiento.ts).
//
// Una caja sorpresa se marca igual: que una caja abierta no tenga arrepentimiento lo
// resuelve un admin al hablar con quien compró (spec). Acá no se mira el tipo de línea.
//
// App Check: exigido, por lo mismo que `verSeguimiento` (pública y sin cuenta).

import {Timestamp, type Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {logger} from "firebase-functions/logger";
import {
  solicitudArrepentimiento,
  type ConfigTienda,
  type Pedido,
  type RespuestaArrepentimiento,
  type SolicitudArrepentimiento,
} from "../contratos/index.js";
import {evaluarArrepentimiento, TEXTO_MOTIVO_REVISION} from "../dominio/index.js";
import {aErrorDeLlamada, contextoDe, REGION, type Contexto} from "./comun/llamada.js";
import {buscarPedidoPorToken, dbPerezosa} from "./comun/seguimiento-busqueda.js";

/** `motivoRevision` es un texto de hasta 200 caracteres (contrato `textoCorto`). */
const LARGO_MAXIMO_MOTIVO = 200;

export interface OpcionesArrepentimiento {
  /** El reloj es de quien llama: los tests fijan la hora. Por defecto, la de ahora. */
  ahoraMs?: number;
}

/**
 * El motivo de revisión después de marcar. Si el pedido ya estaba frenado por otra
 * razón (monto distinto, una limitada agotada...), esa razón no se pierde: se suma.
 */
function motivoConArrepentimiento(motivoPrevio: string | undefined): string {
  const propio = TEXTO_MOTIVO_REVISION.arrepentimiento;
  if (motivoPrevio === undefined || motivoPrevio.length === 0) return propio;
  if (motivoPrevio.includes(propio)) return motivoPrevio;
  return `${propio}; ${motivoPrevio}`.slice(0, LARGO_MAXIMO_MOTIVO);
}

export async function solicitarArrepentimientoNucleo(
  db: Firestore,
  _ctx: Contexto,
  datos: SolicitudArrepentimiento,
  opciones: OpcionesArrepentimiento = {},
): Promise<RespuestaArrepentimiento> {
  const ref = await buscarPedidoPorToken(db, datos.token);
  if (ref === null) return {resultado: "no_encontrado"};

  const ahoraMs = opciones.ahoraMs ?? Date.now();

  return db.runTransaction(async (tx): Promise<RespuestaArrepentimiento> => {
    // Lecturas primero (las dos), después las escrituras.
    const documento = await tx.get(ref);
    const configuracion = await tx.get(db.collection("config").doc("tienda"));

    if (!documento.exists) return {resultado: "no_encontrado"};
    const pedido = documento.data() as Pedido;
    const config: Partial<ConfigTienda> = configuracion.exists ? (configuracion.data() as Partial<ConfigTienda>) : {};

    const decision = evaluarArrepentimiento({
      ahoraMs,
      entregadoEnMs: pedido.entregadoEn?.toMillis(),
      solicitadoEnMs: pedido.arrepentimiento?.solicitadoEn?.toMillis(),
      arrepentimientoDias: config.arrepentimientoDias,
    });

    if (decision === "ya_solicitado") return {resultado: "ya_solicitado"};
    if (decision === "plazo_vencido") return {resultado: "plazo_vencido"};

    const ahora = Timestamp.fromMillis(ahoraMs);
    // `update` con un campo que lleva el objeto entero: no toca estado, stock ni relojes.
    tx.update(ref, {
      arrepentimiento: {solicitadoEn: ahora},
      requiereRevision: true,
      motivoRevision: motivoConArrepentimiento(pedido.motivoRevision),
      actualizadoEn: ahora,
    });
    // Un evento sin cambio de estado lleva el mismo estado en `de` y `a` (contrato `transicion`).
    tx.create(ref.collection("transiciones").doc(), {
      de: pedido.estado,
      a: pedido.estado,
      quien: "comprador",
      cuando: ahora,
      motivo: TEXTO_MOTIVO_REVISION.arrepentimiento,
    });
    return {resultado: "solicitado"};
  });
}

export const solicitarArrepentimiento = onCall({region: REGION, enforceAppCheck: true}, async (req) => {
  const entrada = solicitudArrepentimiento.safeParse(req.data);
  if (!entrada.success) {
    throw new HttpsError("invalid-argument", "El link de seguimiento no es válido.");
  }
  try {
    return await solicitarArrepentimientoNucleo(dbPerezosa(), contextoDe(req), entrada.data);
  } catch (error) {
    if (!(error instanceof HttpsError)) {
      // Sólo el tipo: el mensaje de un error de datos podría traer un valor del pedido.
      logger.error("arrepentimiento: error no controlado", {tipo: error instanceof Error ? error.name : typeof error});
    }
    throw aErrorDeLlamada(error);
  }
});
