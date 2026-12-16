// Ayudas SÓLO para los tests del dominio. Ninguna function las importa.

import assert from "node:assert/strict";
import { ErrorDeDominio, type CodigoErrorDominio } from "./errores.js";

/**
 * Pasa si `fn` lanza un ErrorDeDominio con ESE código. Un rechazo por otra razón
 * (un TypeError, otro código) hace fallar el test: un test que se conforma con
 * "algo falló" pasaría por cualquier error.
 */
export function rechazaCon(codigo: CodigoErrorDominio, fn: () => unknown): void {
  assert.throws(fn, (error: unknown) => {
    if (!(error instanceof ErrorDeDominio)) {
      throw error;
    }
    assert.equal(error.codigo, codigo);
    return true;
  });
}

/**
 * Devuelve el valor o hace fallar el test si no está. Sirve para sacar un `undefined`
 * del tipo sin depender de que `assert.ok` lo estreche (no todas las versiones lo hacen).
 */
export function existe<T>(valor: T | undefined | null, que = "el valor"): T {
  if (valor === undefined || valor === null) {
    throw new assert.AssertionError({ message: `Tendría que existir ${que} y no está` });
  }
  return valor;
}

/** Una fecha de Firestore de mentira: sólo sabe decir su valor en milisegundos. */
export function instanteDe(milisegundos: number): { toMillis(): number } {
  return { toMillis: () => milisegundos };
}

export const MINUTO = 60 * 1000;
export const HORA = 60 * MINUTO;
export const DIA = 24 * HORA;

/** Una hora fija para los tests: el dominio nunca lee el reloj. 2027-01-15T12:00:00Z. */
export const AHORA = Date.UTC(2027, 0, 15, 12, 0, 0);
