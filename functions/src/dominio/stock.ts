// Mover el stock a mano (spec `catalogo-y-stock`, `ajustarStock`): cargar unidades
// recién impresas, o restar. La transacción lee el stock, llama a esto y escribe el
// resultado; acá sólo está la cuenta y la regla de que nunca queda negativo.

import { ErrorDeDominio } from "./errores.js";

/**
 * El stock que queda después de sumar `delta` (negativo resta).
 *
 *  - `delta` entero y distinto de cero (un ajuste de cero no es un ajuste).
 *  - Si restaría más de lo que hay, se rechaza y el stock sigue como estaba.
 */
export function aplicarDeltaStock(actual: number, delta: number): number {
  if (!Number.isSafeInteger(actual) || actual < 0) {
    throw new ErrorDeDominio("monto_invalido", "El stock actual tiene que ser un entero de cero para arriba");
  }
  if (!Number.isSafeInteger(delta) || delta === 0) {
    throw new ErrorDeDominio("cantidad_invalida", "El ajuste tiene que ser un entero distinto de cero");
  }
  const nuevo = actual + delta;
  if (nuevo < 0) {
    throw new ErrorDeDominio("stock_insuficiente", `No se pueden restar ${-delta}: sólo hay ${actual}`);
  }
  if (!Number.isSafeInteger(nuevo)) {
    throw new ErrorDeDominio("monto_invalido", "El stock se sale de los enteros seguros");
  }
  return nuevo;
}
