/**
 * Lo puro de la cotización de envío en el carrito (ADR 021): qué se pregunta, si el código
 * postal está bien escrito y cómo se muestra el precio. Sin React, sin red.
 *
 * El precio es para MOSTRAR: el que se cobra lo vuelve a calcular `crearPedido`.
 */

/** Lo que viaja: qué lleva y cuánto. Nunca precios ni medidas: los pone el servidor. */
export type LineaACotizar = { productoId: string; varianteId: string; cantidad: number };

export type Cotizacion =
  /** `costo`: centavos, como lo devuelve el servidor. */
  | { tipo: 'precio'; costo: number }
  /** El servidor contestó que no hay precio, y por qué. */
  | { tipo: 'sin-precio'; motivo: string };

export type Cotizar = (cp: string, lineas: readonly LineaACotizar[]) => Promise<Cotizacion>;

/** "5000", o el formato largo "X5000ABC". Devuelve los cuatro números, o null. */
export function leerCp(escrito: string): string | null {
  const m = /^[a-z]?([1-9]\d{3})(?:[a-z]{3})?$/i.exec(escrito.replace(/\s/g, ''));
  return m ? m[1] : null;
}

/** Para saber si un precio sigue valiendo: cambia si cambia el código postal o lo que lleva. */
export const claveDe = (cp: string, lineas: readonly LineaACotizar[]) =>
  [cp, ...lineas.map((l) => `${l.productoId}/${l.varianteId}x${l.cantidad}`).sort((a, b) => a.localeCompare(b))].join('|');

/**
 * El motivo del servidor termina ofreciendo «a convenir», que se elige al comprar. En el
 * carrito esa opción todavía no existe: se saca. TODO(ruta): se borra cuando haya checkout.
 */
export const sinAConvenir = (motivo: string) => motivo.replace(/(?:[:,]| y)?\s*(?:o\s+)?elegí «a convenir».*$/, '.');

/** De centavos a pesos enteros, para arriba: nunca mostrar menos de lo que se va a cobrar. */
export const aPesos = (centavos: number) => Math.ceil(centavos / 100);
