/**
 * /tienda, estantes por colección (nació como la variante T2 de la exploración del
 * 2026-12-11, ADR 016): lo que la tienda deriva del catálogo simulado
 * (`lib/catalogo-simulado.ts`). Nada de esto es un dato.
 *
 * - El orden de los estantes y el color de cada franja. El catálogo trae un color
 *   por colección, pero con tres amarillos y dos teal seguidos la página se
 *   leía de un solo color; acá se reparte para que no haya dos franjas iguales
 *   pegadas, y De series va de noche (teal oscuro: el drop es un evento).
 * - Títulos y bajadas que cambian: la de De series trae un TODO(dato) en el texto,
 *   y eso no puede llegar a la pantalla.
 * - Los filtros (qué y cuándo) y cómo se decide si una pieza pasa.
 */
import { productos, type IdColeccion, type Producto } from '@/lib/catalogo-simulado';

export type Banda = 'naranja' | 'amarillo' | 'teal' | 'teal-oscuro' | 'marron-claro' | 'crema';

type DefEstante = {
  id: IdColeccion;
  /** El ancla de la sección (para los enlaces "#…"). */
  ancla: string;
  banda: Banda;
  titulo?: string;
  bajada?: string;
  /** Los drops van como ticket; el resto, como card. */
  forma: 'cards' | 'tickets';
};

// TODO(dato): inventado — títulos y bajadas que pisan al catálogo.
export const estantes: DefEstante[] = [
  {
    id: 'zuko-serie-1',
    ancla: 'serie-1',
    banda: 'crema',
    titulo: 'Serie 1, de a una',
    bajada: '¿Ya sabés cuál querés? Llevate esa y listo.',
    forma: 'cards',
  },
  { id: 'bichos', ancla: 'bichos', banda: 'teal', forma: 'cards' },
  { id: 'museo', ancla: 'museo', banda: 'amarillo', forma: 'cards' },
  { id: 'casa', ancla: 'casa', banda: 'marron-claro', forma: 'cards' },
  { id: 'chiquitos', ancla: 'chiquitos', banda: 'naranja', forma: 'cards' },
  {
    id: 'series',
    ancla: 'series',
    banda: 'teal-oscuro',
    bajada: 'Todavía no salieron. Anotá el día: son pocas y pintadas a mano.',
    forma: 'tickets',
  },
];

// --- Filtros ------------------------------------------------------------------

export type Que = 'figuras' | 'casa' | 'chiquitos';
export type Cuando = 'ya' | 'imprime';
export type Filtro = { que: Que | null; cuando: Cuando | null };

export const sinFiltro: Filtro = { que: null, cuando: null };

/** Las pastillas, en orden. "Todo" limpia las dos familias. */
export const pastillas: Array<
  { familia: 'todo'; etiqueta: string } | { familia: 'que'; valor: Que; etiqueta: string } | { familia: 'cuando'; valor: Cuando; etiqueta: string }
> = [
  { familia: 'todo', etiqueta: 'Todo' },
  { familia: 'que', valor: 'figuras', etiqueta: 'Figuras' },
  { familia: 'que', valor: 'casa', etiqueta: 'Para la casa' },
  { familia: 'que', valor: 'chiquitos', etiqueta: 'Chiquitos' },
  { familia: 'cuando', valor: 'ya', etiqueta: 'Hay ya' },
  { familia: 'cuando', valor: 'imprime', etiqueta: 'Se imprime' },
];

const coleccionesSegun: Record<Que, IdColeccion[]> = {
  figuras: ['zuko-serie-1', 'bichos', 'museo', 'series'],
  casa: ['casa'],
  chiquitos: ['chiquitos'],
};

/** "Hay ya": lo que está en el estante hoy (con stock o de una tirada que no se terminó). */
const hayYa = (p: Producto) =>
  (p.disponibilidad.tipo === 'stock' || p.disponibilidad.tipo === 'limitada') && p.disponibilidad.quedan > 0;

export function pasa(p: Producto, f: Filtro): boolean {
  if (f.que && !coleccionesSegun[f.que].includes(p.coleccion)) return false;
  if (f.cuando === 'ya') return hayYa(p);
  if (f.cuando === 'imprime') return p.disponibilidad.tipo === 'a-pedido';
  return true;
}

/** La caja cerrada es una figura que se lleva hoy. TODO(dato): inventado (el catálogo no dice su stock). */
export const cajaPasa = (f: Filtro) => (f.que === null || f.que === 'figuras') && f.cuando !== 'imprime';

export const productosVisibles = (f: Filtro) => productos.filter((p) => pasa(p, f));
