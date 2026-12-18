/**
 * Cómo se dicen el precio y la disponibilidad (ADR 022). Puro: lo usan las cards del
 * servidor y el carrito del navegador.
 */
import type { ColorPose, Disponibilidad } from './tipos.ts';

const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
/** "$14.900", sin el espacio que mete es-AR (zuco-refinar, "Terminación"). */
export const formatearPrecio = (n: number) => pesos.format(n).replace(/\s/g, '');

/** Cómo se dice la disponibilidad, en una línea. */
export function decirDisponibilidad(d: Disponibilidad): string {
  switch (d.tipo) {
    case 'stock':
      if (d.quedan === 1) return '¡Queda 1!';
      return d.quedan <= 2 ? `¡Quedan ${d.quedan}!` : `Quedan ${d.quedan}`;
    case 'a-pedido':
      // TODO(dato): inventado. Sin días: no se promete plazo de impresión (ADR 011).
      return 'Se imprime a pedido';
    case 'limitada':
      if (d.quedan === 0) return d.de === undefined ? 'Agotada' : `Agotada · eran ${d.de}`;
      return d.de === undefined ? `Quedan ${d.quedan} · no se reimprime` : `Quedan ${d.quedan} de ${d.de}`;
    case 'drop':
      return `Sale el ${d.cuando}`;
  }
}

/** Para el fondo de una card: la variable de la paleta. */
export const fondo = (c: ColorPose) => `var(--${c})`;
