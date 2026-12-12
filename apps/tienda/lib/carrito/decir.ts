/**
 * Lo que el carrito dice de una línea, en una frase corta (ADR 017).
 * TODO(dato): inventado — las frases. Los plazos de impresión no se dicen: no hay dato.
 */
import type { Reparto } from './cuentas';

export function decirLinea({ cantidad, deStock, aImprimir, faltan }: Reparto): string {
  if (cantidad === 0) return 'Se fue la última mientras elegías';
  if (faltan > 0) return cantidad === 1 ? `Querías ${cantidad + faltan} y queda 1` : `Querías ${cantidad + faltan} y quedan ${cantidad}`;
  if (aImprimir === 0) return cantidad === 1 ? 'Ya está impresa' : `Las ${cantidad} ya están impresas`;
  if (deStock === 0) return cantidad === 1 ? 'La imprimimos para vos' : 'Las imprimimos para vos';
  return `${deStock} ya ${deStock === 1 ? 'está' : 'están'}, ${aImprimir} ${aImprimir === 1 ? 'la' : 'las'} imprimimos`;
}

/** Hay algo que la persona tiene que saber: otro se llevó lo que quería. */
export const hayAviso = (r: Reparto) => r.faltan > 0;

export const decirPiezas = (n: number) => (n === 1 ? '1 pieza' : `${n} piezas`);
