// Lo que comparten `verSeguimiento` y `solicitarArrepentimiento` (fase 8): cómo
// se encuentra un pedido a partir del token del link, y la base perezosa.
//
// Las dos buscan por `seguimientoHash == hashDeToken(token)`. Es una consulta de
// igualdad sobre un solo campo: Firestore la resuelve con el índice automático,
// sin índice compuesto.

import {getApps, initializeApp} from "firebase-admin/app";
import {
  getFirestore,
  type DocumentReference,
  type Firestore,
  type Query,
} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/https";
import {logger} from "firebase-functions/logger";
import {hashDeToken} from "./token.js";

/** La base de la function real. Los tests pasan su propio `db` al núcleo y no pasan por acá. */
export function dbPerezosa(): Firestore {
  if (getApps().length === 0) {
    initializeApp();
  }
  return getFirestore();
}

/** La consulta que encuentra el pedido de un token. Dos resultados como máximo: alcanza para detectar un duplicado. */
function consultaPorToken(db: Firestore, token: string): Query {
  return db.collection("pedidos").where("seguimientoHash", "==", hashDeToken(token)).limit(2);
}

/**
 * El pedido de un token, o `null` si no hay ninguno. Un token inventado y uno con
 * un carácter cambiado dan LO MISMO: `null`. Que haya más de un pedido con el
 * mismo hash no debería pasar nunca (el token tiene 256 bits): si pasa, es un
 * error interno que se loguea (sin el hash ni el token) y no se devuelve ninguno.
 */
export async function buscarPedidoPorToken(db: Firestore, token: string): Promise<DocumentReference | null> {
  const resultado = await consultaPorToken(db, token).get();
  if (resultado.size === 0) return null;
  if (resultado.size > 1) {
    logger.error("seguimiento: más de un pedido con el mismo hash de token", {cantidad: resultado.size});
    throw new HttpsError("internal", "Algo salió mal.");
  }
  const documento = resultado.docs[0];
  if (documento === undefined) return null;
  return documento.ref;
}
