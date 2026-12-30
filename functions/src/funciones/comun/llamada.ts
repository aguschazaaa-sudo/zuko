// Lo que comparten todas las functions: quién llama, si es admin, cómo se
// traduce un rechazo del dominio y la región.
//
// Cada function tiene un núcleo que recibe `db` y un `Contexto`, y una envoltura
// `onCall`/`onSchedule` finita que arma ese contexto. Los tests de emulador
// llaman al núcleo directo (ver functions/src/test/emulador.ts).

import type {Firestore} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/https";
import type {CallableRequest} from "firebase-functions/https";
import {logger} from "firebase-functions/logger";
import {esErrorDeDominio} from "../../dominio/index.js";
import type {CodigoErrorDominio} from "../../dominio/errores.js";

/**
 * La región va con App Hosting y con Firestore (design.md, decisión 6). Elegida
 * por Agus el 2026-12-16; la documentación de Firestore la ofrece. El CD frena
 * si la base no está acá (ADR 019, enmienda del 2026-12-16).
 */
export const REGION = "us-east4";

/** Quién llama. `appCheck` es true sólo si Firebase verificó el token de App Check. */
export interface Contexto {
  uid?: string;
  appCheck: boolean;
}

/** Arma el contexto desde una llamada real. Nunca se confía en datos del cliente. */
export function contextoDe(req: CallableRequest<unknown>): Contexto {
  return {uid: req.auth?.uid, appCheck: req.app !== undefined};
}

/**
 * Admin = existe `admins/{uid}`: lo mismo que preguntan las reglas de Firestore
 * (spec acceso-y-reglas). Un claim del token no alcanza: se revoca borrando el doc.
 */
export async function exigirAdmin(db: Firestore, ctx: Contexto): Promise<string> {
  if (!ctx.uid) {
    throw new HttpsError("unauthenticated", "Hay que iniciar sesión.");
  }
  const admin = await db.collection("admins").doc(ctx.uid).get();
  if (!admin.exists) {
    throw new HttpsError("permission-denied", "Esta cuenta no está habilitada.");
  }
  return ctx.uid;
}

/** App Check obligatorio donde lo pide la spec (crearPedido). */
export function exigirAppCheck(ctx: Contexto): void {
  if (!ctx.appCheck) {
    throw new HttpsError("failed-precondition", "Falta App Check.");
  }
}

// Qué código de llamada corresponde a cada rechazo del dominio. Los de stock y
// estado son `failed-precondition` (la entrada es válida, el mundo no lo permite);
// los de forma, `invalid-argument`.
const CODIGO_DE_LLAMADA: Record<CodigoErrorDominio, "invalid-argument" | "failed-precondition" | "not-found"> = {
  monto_invalido: "invalid-argument",
  cantidad_invalida: "invalid-argument",
  sin_lineas: "invalid-argument",
  linea_duplicada: "invalid-argument",
  producto_inexistente: "not-found",
  producto_apagado: "failed-precondition",
  variante_inexistente: "not-found",
  variante_apagada: "failed-precondition",
  sin_stock_limitada: "failed-precondition",
  stock_insuficiente: "failed-precondition",
  chances_no_suman_100: "invalid-argument",
  versiones_repetidas: "invalid-argument",
  id_reservado: "invalid-argument",
  plazos_no_cargados: "failed-precondition",
  plazos_invalidos: "failed-precondition",
  transicion_invalida: "failed-precondition",
  requiere_revision: "failed-precondition",
  envio_no_cotizable: "failed-precondition",
};

/**
 * Traduce un error a uno que el cliente puede ver. El código del dominio viaja
 * en `details.codigo` para que la UI y los tests pregunten por él, no por el texto.
 * Un error que no es de dominio ni HttpsError se oculta como `internal`, y queda en el
 * log: sólo el tipo, porque el mensaje podría traer un dato de quien compra.
 */
export function aErrorDeLlamada(error: unknown): HttpsError {
  if (error instanceof HttpsError) return error;
  if (esErrorDeDominio(error)) {
    return new HttpsError(CODIGO_DE_LLAMADA[error.codigo], error.message, {codigo: error.codigo});
  }
  const {code} = (error ?? {}) as {code?: unknown};
  logger.error("Error no controlado en una llamada", {
    tipo: error instanceof Error ? error.name : typeof error,
    ...(typeof code === "string" || typeof code === "number" ? {codigo: code} : {}),
  });
  return new HttpsError("internal", "Algo salió mal.");
}
