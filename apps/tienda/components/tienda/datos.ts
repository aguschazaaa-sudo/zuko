/**
 * /tienda, estantes por colección (ADR 016): lo que la tienda deriva del catálogo, que
 * desde el ADR 022 se lee de Firestore (`lib/server/catalogo.ts`). Los estantes, los
 * carteles y qué va en la vidriera no son datos del catálogo: son de la página.
 *
 * - El orden de los estantes y el color de cada franja: se reparte para que no haya dos
 *   iguales pegadas, y De series va de noche (teal oscuro: el drop es un evento).
 * - `cartel`: el nombre corto, para el cartel que cuelga (Carteles.tsx). Los seis tienen
 *   que entrar en 360 px sin deslizar.
 * - La Serie 1 no tiene estante: se vende sólo en caja cerrada (Agus, 2026-12-11).
 * - Ya no hay filtros: con trece piezas, saltar a un estante sirve más que filtrar.
 */
import type { Catalogo, IdColeccion, Producto } from '@/lib/catalogo/tipos';

export type Banda = 'naranja' | 'amarillo' | 'teal' | 'teal-oscuro' | 'marron-claro';

type DefEstante = {
  id: IdColeccion;
  /** El ancla de la sección (para los enlaces "#…"). */
  ancla: string;
  cartel: string;
  banda: Banda;
  /** Pisa la bajada del catálogo. */
  bajada?: string;
  /** En la compu, de qué lado va el título. Se alterna; con 4 piezas, siempre a la izquierda (la fila se desliza hacia la derecha). */
  lado: 'izquierda' | 'derecha';
};

// TODO(dato): inventado — carteles y bajadas que pisan al catálogo.
export const estantes: DefEstante[] = [
  { id: 'bichos', ancla: 'bichos', cartel: 'Bichos', banda: 'teal', lado: 'izquierda' },
  { id: 'museo', ancla: 'museo', cartel: 'Museo', banda: 'amarillo', lado: 'derecha' },
  { id: 'casa', ancla: 'casa', cartel: 'Casa', banda: 'marron-claro', lado: 'izquierda' },
  { id: 'chiquitos', ancla: 'chiquitos', cartel: 'Chiquitos', banda: 'naranja', lado: 'derecha' },
  // Los drops iban como tickets con su fecha ("Todavía no salieron. Anotá el día"). El
  // backend todavía no guarda la fecha de la preventa: hasta entonces son cards comunes
  // (ADR 022). Un producto con disponibilidad `drop` vuelve a salir como ticket (Tienda.tsx).
  { id: 'series', ancla: 'series', cartel: 'Series', banda: 'teal-oscuro', lado: 'izquierda' },
];

/** Los carteles que cuelgan: la caja y cada estante, en el orden de la página. */
export const carteles: Array<{ ancla: string; nombre: string; banda: Banda }> = [
  { ancla: 'caja', nombre: 'La caja', banda: 'naranja' },
  ...estantes.map((e) => ({ ancla: e.ancla, nombre: e.cartel, banda: e.banda })),
];

/** Las piezas sueltas de un estante (la caja no es una pieza suelta: ésa te toca). */
export const productosDe = (catalogo: Catalogo, id: IdColeccion) => catalogo.productos.filter((p) => p.coleccion === id);

/** Cuántas piezas hay para elegir. */
export const piezasSueltas = (catalogo: Catalogo) => catalogo.productos.length;

export type PiezaDeVidriera = { pieza: Producto; ancla: string };

/** La pieza elegida para la vidriera; si no está, la primera de su estante; si el estante está vacío, ninguna. */
function deVidriera(catalogo: Catalogo, slug: string, coleccion: IdColeccion): PiezaDeVidriera | null {
  const pieza = catalogo.productos.find((p) => p.id === slug) ?? productosDe(catalogo, coleccion)[0];
  return pieza ? { pieza, ancla: coleccion } : null;
}

/** La vidriera de la llegada: una pieza de cada estante, y a dónde lleva. TODO(dato): cuáles. */
export function vidrieraDe(catalogo: Catalogo) {
  return {
    arriba: [deVidriera(catalogo, 'museo-1', 'museo'), deVidriera(catalogo, 'dragon', 'bichos'), deVidriera(catalogo, 'serie-1', 'series')],
    abajo: [deVidriera(catalogo, 'florero-naranja', 'casa'), deVidriera(catalogo, 'llavero', 'chiquitos')] as const,
  };
}
