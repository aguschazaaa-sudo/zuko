/**
 * /tienda, estantes por colección (ADR 016): lo que la tienda deriva del catálogo
 * simulado (`lib/catalogo-simulado.ts`). Nada de esto es un dato.
 *
 * - El orden de los estantes y el color de cada franja: se reparte para que no haya dos
 *   iguales pegadas, y De series va de noche (teal oscuro: el drop es un evento).
 * - `cartel`: el nombre corto, para el cartel que cuelga (Carteles.tsx). Los seis tienen
 *   que entrar en 360 px sin deslizar.
 * - La Serie 1 no tiene estante: se vende sólo en caja cerrada (Agus, 2026-12-11).
 * - Ya no hay filtros: con trece piezas, saltar a un estante sirve más que filtrar.
 */
import { productos, productosDe, type IdColeccion } from '@/lib/catalogo-simulado';

export type Banda = 'naranja' | 'amarillo' | 'teal' | 'teal-oscuro' | 'marron-claro';

type DefEstante = {
  id: IdColeccion;
  /** El ancla de la sección (para los enlaces "#…"). */
  ancla: string;
  cartel: string;
  banda: Banda;
  /** Pisa la bajada del catálogo. */
  bajada?: string;
  /** Los drops van como ticket; el resto, como card. */
  forma: 'cards' | 'tickets';
  /** En la compu, de qué lado va el título. Se alterna; con 4 piezas, siempre a la izquierda (la fila se desliza hacia la derecha). */
  lado: 'izquierda' | 'derecha';
};

// TODO(dato): inventado — carteles y bajadas que pisan al catálogo.
export const estantes: DefEstante[] = [
  { id: 'bichos', ancla: 'bichos', cartel: 'Bichos', banda: 'teal', forma: 'cards', lado: 'izquierda' },
  { id: 'museo', ancla: 'museo', cartel: 'Museo', banda: 'amarillo', forma: 'cards', lado: 'derecha' },
  { id: 'casa', ancla: 'casa', cartel: 'Casa', banda: 'marron-claro', forma: 'cards', lado: 'izquierda' },
  { id: 'chiquitos', ancla: 'chiquitos', cartel: 'Chiquitos', banda: 'naranja', forma: 'cards', lado: 'derecha' },
  {
    id: 'series',
    ancla: 'series',
    cartel: 'Series',
    banda: 'teal-oscuro',
    bajada: 'Todavía no salieron. Anotá el día: son pocas y pintadas a mano.',
    forma: 'tickets',
    lado: 'izquierda',
  },
];

/** Los carteles que cuelgan: la caja y cada estante, en el orden de la página. */
export const carteles: Array<{ ancla: string; nombre: string; banda: Banda }> = [
  { ancla: 'caja', nombre: 'La caja', banda: 'naranja' },
  ...estantes.map((e) => ({ ancla: e.ancla, nombre: e.cartel, banda: e.banda })),
];

/** Cuántas piezas hay para elegir (la Serie 1 no cuenta: ésa te toca). */
export const piezasSueltas = productos.length - productosDe('zuko-serie-1').length;

/** La vidriera de la llegada: una pieza de cada estante, y a dónde lleva. */
const deVidriera = (id: string, ancla: string) => ({ pieza: productos.find((p) => p.id === id)!, ancla });

export const vidriera = {
  arriba: [deVidriera('museo-1', 'museo'), deVidriera('dragon', 'bichos'), deVidriera('serie-1', 'series')],
  abajo: [deVidriera('florero-naranja', 'casa'), deVidriera('llavero', 'chiquitos')],
};
