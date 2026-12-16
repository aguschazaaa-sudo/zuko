// ajustarStock (tarea 5.3; spec `catalogo-y-stock`; ADR 011, sección 2).
//
// Sólo un admin. Suma (cargar unidades recién impresas) o resta unidades del
// stock de una variante. Una transacción: lee el stock de ahora, calcula con
// `aplicarDeltaStock` (que rechaza dejarlo negativo) y escribe SÓLO ese campo.
// Escribir un solo campo, y no el documento, es lo que no pisa nada más.
//
// TODO(dato): el `motivo` del contrato se acepta pero no se guarda: no hay una
// colección de movimientos de stock en la spec.

import type {Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {ajusteStock, respuestaAjusteStock, type RespuestaAjusteStock} from "../contratos/index.js";
import {ErrorDeDominio, aplicarDeltaStock, esIdReservado, leerPropio} from "../dominio/index.js";
import {REGION, aErrorDeLlamada, contextoDe, exigirAdmin} from "./comun/llamada.js";
import type {Contexto} from "./comun/llamada.js";
import {firestoreDeProduccion} from "./comun/fase5-ayudas.js";

/** El stock de una variante es un punto caliente (crearPedido también lo toca): más reintentos que los 5 de siempre. */
const INTENTOS_DE_TRANSACCION = 10;

export async function ajustarStockNucleo(db: Firestore, ctx: Contexto, datos: unknown): Promise<RespuestaAjusteStock> {
  await exigirAdmin(db, ctx);

  const analisis = ajusteStock.safeParse(datos);
  if (!analisis.success) {
    throw new HttpsError("invalid-argument", "El ajuste no es válido.", {
      motivos: analisis.error.issues.map((problema) => ({
        ruta: problema.path.map(String).join("."),
        mensaje: problema.message,
      })),
    });
  }
  const ajuste = analisis.data;

  // Un id `__x__` no es un documento válido de Firestore: no puede existir.
  if (esIdReservado(ajuste.productoId)) {
    throw new ErrorDeDominio("producto_inexistente", `No existe el producto ${ajuste.productoId}`);
  }
  const ref = db.collection("productos").doc(ajuste.productoId);

  const stock = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new ErrorDeDominio("producto_inexistente", `No existe el producto ${ajuste.productoId}`);
    }
    const variantes: unknown = snap.get("variantes");
    const variante =
      typeof variantes === "object" && variantes !== null
        ? leerPropio(variantes as Record<string, {stock?: unknown} | undefined>, ajuste.varianteId)
        : undefined;
    if (variante === undefined) {
      throw new ErrorDeDominio("variante_inexistente", `No existe la variante ${ajuste.productoId}/${ajuste.varianteId}`);
    }
    // Lanza `stock_insuficiente` si quedaría negativo: la transacción aborta sin escribir.
    const nuevo = aplicarDeltaStock(variante.stock as number, ajuste.delta);
    tx.update(ref, {[`variantes.${ajuste.varianteId}.stock`]: nuevo});
    return nuevo;
  }, {maxAttempts: INTENTOS_DE_TRANSACCION});

  return respuestaAjusteStock.parse({stock});
}

/** La function que llama la gestión. Sólo admin. */
export const ajustarStock = onCall({region: REGION}, async (req) => {
  try {
    return await ajustarStockNucleo(firestoreDeProduccion(), contextoDe(req), req.data);
  } catch (error) {
    throw aErrorDeLlamada(error);
  }
});
