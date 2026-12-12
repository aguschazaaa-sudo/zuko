/**
 * Las cuentas del carrito (ADR 017). Código puro: sin React, sin navegador, sin catálogo.
 * Los tests están al lado (cuentas.test.ts) y corren en CI.
 *
 * Lo que sale de acá es para MOSTRAR. El total que se cobra lo calcula el servidor, que
 * recibe sólo qué y cuánto (ADR 004, regla 4; ADR 011, sección 3).
 */

/** Lo único que se guarda: qué y cuánto quiere. Nunca el precio ni el stock. */
export type Linea = { id: string; cantidad: number };
export type Carrito = readonly Linea[];

/**
 * Cómo se consigue una pieza (ADR 011, N1 y N2):
 * - `se-repone`: si no alcanzan las impresas, el resto se imprime. No tiene tope.
 * - `tirada`: edición limitada, no se reimprime. El tope es lo que queda.
 */
export type Existencia = { tipo: 'se-repone'; impresas: number } | { tipo: 'tirada'; quedan: number };

export type Reparto = {
  /** Las que de verdad se puede llevar. */
  cantidad: number;
  /** De ésas, las ya impresas y las que hay que imprimir. */
  deStock: number;
  aImprimir: number;
  /** Las que quería y ya no hay (sólo en una tirada). */
  faltan: number;
};

const entero = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

export function repartir(pedida: number, existencia: Existencia): Reparto {
  const quiere = entero(pedida);
  if (existencia.tipo === 'tirada') {
    const cantidad = Math.min(quiere, entero(existencia.quedan));
    return { cantidad, deStock: cantidad, aImprimir: 0, faltan: quiere - cantidad };
  }
  const deStock = Math.min(quiere, entero(existencia.impresas));
  return { cantidad: quiere, deStock, aImprimir: quiere - deStock, faltan: 0 };
}

/** ¿Entra una más? En una tirada, hasta que se terminan; el resto, siempre (N13: sin topes). */
export const entraOtra = (cantidad: number, existencia: Existencia) =>
  existencia.tipo === 'se-repone' || cantidad < entero(existencia.quedan);

export const cantidadDe = (carrito: Carrito, id: string) => carrito.find((l) => l.id === id)?.cantidad ?? 0;

/** Deja la línea en esa cantidad. Con cero, la saca. Si no estaba, va al final. */
export function poner(carrito: Carrito, id: string, cantidad: number): Carrito {
  const n = entero(cantidad);
  if (n === 0) return carrito.filter((l) => l.id !== id);
  if (!carrito.some((l) => l.id === id)) return [...carrito, { id, cantidad: n }];
  return carrito.map((l) => (l.id === id ? { id, cantidad: n } : l));
}

/** Suma o resta sobre lo que se puede llevar HOY, no sobre lo que había pedido antes. */
export function mover(carrito: Carrito, id: string, paso: number, existencia: Existencia): Carrito {
  const hoy = repartir(cantidadDe(carrito, id), existencia).cantidad;
  if (paso > 0 && !entraOtra(hoy, existencia)) return carrito;
  return poner(carrito, id, hoy + paso);
}

/** Deshacer: la línea vuelve al lugar donde estaba. Si ya la agregó de nuevo, no se duplica. */
export function reponer(carrito: Carrito, linea: Linea, indice: number): Carrito {
  if (carrito.some((l) => l.id === linea.id)) return carrito;
  return [...carrito.slice(0, indice), linea, ...carrito.slice(indice)];
}

type ConPrecio = { precio: number; existencia: Existencia };
export type LineaVista<V> = V & Reparto & { id: string; total: number; entraOtra: boolean };
export type Resumen<V> = { lineas: LineaVista<V>[]; unidades: number; subtotal: number };

/** El carrito contra el catálogo y el stock de este momento. Lo que el catálogo no conoce, no está. */
export function resumir<V extends ConPrecio>(carrito: Carrito, buscar: (id: string) => V | undefined): Resumen<V> {
  const lineas: LineaVista<V>[] = [];
  for (const { id, cantidad } of carrito) {
    const v = buscar(id);
    if (!v) continue;
    const reparto = repartir(cantidad, v.existencia);
    lineas.push({
      ...v,
      ...reparto,
      id,
      total: v.precio * reparto.cantidad,
      entraOtra: entraOtra(reparto.cantidad, v.existencia),
    });
  }
  return {
    lineas,
    unidades: lineas.reduce((n, l) => n + l.cantidad, 0),
    subtotal: lineas.reduce((n, l) => n + l.total, 0),
  };
}

/** Lee lo guardado en el navegador. Cualquiera puede haberlo tocado: lo que no se entiende, se ignora. */
export function leerGuardado(texto: string | null): Carrito {
  if (!texto) return [];
  let crudo: unknown;
  try {
    crudo = JSON.parse(texto);
  } catch {
    return [];
  }
  if (!Array.isArray(crudo)) return [];
  let carrito: Carrito = [];
  for (const l of crudo as unknown[]) {
    if (typeof l !== 'object' || l === null) continue;
    const { id, cantidad } = l as Record<string, unknown>;
    if (typeof id !== 'string' || typeof cantidad !== 'number' || !Number.isSafeInteger(cantidad) || cantidad < 1) continue;
    carrito = poner(carrito, id, cantidad);
  }
  return carrito;
}
