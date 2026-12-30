// Carga los productos de prueba con los MISMOS núcleos que usa la gestión
// (guardarProducto y ajustarStock), para que queden con la forma exacta del
// contrato: el script no escribe Firestore por su cuenta.
//
// Se puede correr las veces que haga falta: busca cada producto por su slug y,
// si ya existe, lo edita en vez de crear otro; el stock se lleva al número de la
// lista con un ajuste (la diferencia), no se suma de nuevo.
//
// Pide un admin de verdad (`admins/{uid}`), igual que la gestión: el script no
// se salta la puerta.

import type {Firestore} from "firebase-admin/firestore";
import {producto as esquemaProducto, productoEntrada} from "../contratos/index.js";
import {guardarProductoNucleo} from "../funciones/guardarProducto.js";
import {ajustarStockNucleo} from "../funciones/ajustarStock.js";
import type {Contexto} from "../funciones/comun/llamada.js";
import type {ProductoDePrueba} from "./productos-prueba.js";

export interface ResultadoDeUno {
  slug: string;
  productoId: string;
  /** "creado" si no existía; "editado" si ya estaba con ese slug. */
  accion: "creado" | "editado";
  /** Lo que se sumó o restó por variante para llegar al stock de la lista (0 = ya estaba). */
  ajustes: Record<string, number>;
}

/** Busca el producto por slug. Más de uno con el mismo slug es un error: no se adivina cuál. */
async function buscarPorSlug(db: Firestore, slug: string): Promise<string | undefined> {
  const snap = await db.collection("productos").where("slug", "==", slug).limit(2).get();
  if (snap.size > 1) {
    throw new Error(`Hay más de un producto con el slug "${slug}": arreglalo a mano antes de cargar.`);
  }
  return snap.docs[0]?.id;
}

async function stockActual(db: Firestore, productoId: string): Promise<Record<string, number>> {
  const snap = await db.collection("productos").doc(productoId).get();
  const doc = esquemaProducto.parse(snap.data());
  const stock: Record<string, number> = {};
  for (const [varianteId, variante] of Object.entries(doc.variantes)) {
    stock[varianteId] = variante.stock;
  }
  return stock;
}

/**
 * Revisa la lista sin tocar Firestore: cada producto cumple el contrato, los
 * slugs no se repiten y el stock nombra variantes que existen. Devuelve los
 * problemas (vacío = todo bien). Es lo que corre `--simular`.
 */
export function revisarProductosDePrueba(productos: readonly ProductoDePrueba[]): string[] {
  const problemas: string[] = [];
  const slugs = new Set<string>();
  for (const {entrada, stock} of productos) {
    const analisis = productoEntrada.safeParse(entrada);
    if (!analisis.success) {
      for (const problema of analisis.error.issues) {
        problemas.push(`${entrada.slug}: ${problema.path.map(String).join(".")} ${problema.message}`);
      }
    }
    if (slugs.has(entrada.slug)) problemas.push(`${entrada.slug}: slug repetido`);
    slugs.add(entrada.slug);
    for (const [varianteId, unidades] of Object.entries(stock)) {
      if (!Object.hasOwn(entrada.variantes, varianteId)) {
        problemas.push(`${entrada.slug}: el stock nombra la variante ${varianteId}, que no existe`);
      }
      if (!Number.isInteger(unidades) || unidades < 0) {
        problemas.push(`${entrada.slug}: el stock de ${varianteId} tiene que ser un entero de 0 para arriba`);
      }
    }
  }
  return problemas;
}

export async function cargarProductosDePrueba(
  db: Firestore,
  ctx: Contexto,
  productos: readonly ProductoDePrueba[],
): Promise<ResultadoDeUno[]> {
  const resultados: ResultadoDeUno[] = [];
  for (const {entrada, stock} of productos) {
    const existente = await buscarPorSlug(db, entrada.slug);
    const {productoId} = await guardarProductoNucleo(
      db,
      ctx,
      existente === undefined ? entrada : {...entrada, productoId: existente},
    );

    const actual = await stockActual(db, productoId);
    const ajustes: Record<string, number> = {};
    for (const [varianteId, objetivo] of Object.entries(stock)) {
      const delta = objetivo - (actual[varianteId] ?? 0);
      ajustes[varianteId] = delta;
      if (delta !== 0) {
        await ajustarStockNucleo(db, ctx, {productoId, varianteId, delta, motivo: "carga de prueba"});
      }
    }
    resultados.push({slug: entrada.slug, productoId, accion: existente === undefined ? "creado" : "editado", ajustes});
  }
  return resultados;
}
