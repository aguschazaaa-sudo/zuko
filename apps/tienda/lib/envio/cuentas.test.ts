// Tests de lo puro de la cotización de envío (ADR 021). Cada rechazo, con su control.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aPesos, claveDe, leerCp } from './cuentas.ts';

test('el código postal: cuatro números o el formato largo', () => {
  assert.equal(leerCp('5000'), '5000');
  assert.equal(leerCp(' 5000 '), '5000');
  assert.equal(leerCp('X5000ABC'), '5000');
  assert.equal(leerCp('b1640'), '1640');
});

test('lo que no es un código postal se rechaza', () => {
  for (const mal of ['', '500', '50000', '0500', 'cinco', '5000AB', '50 cm']) assert.equal(leerCp(mal), null, mal);
});

test('la clave cambia con el código, la cantidad o la pieza, y no con el orden', () => {
  const a = { productoId: 'a', varianteId: 'unica', cantidad: 1 };
  const b = { productoId: 'b', varianteId: 'unica', cantidad: 1 };
  assert.equal(claveDe('5000', [a, b]), claveDe('5000', [b, a]));
  assert.notEqual(claveDe('5000', [a]), claveDe('1425', [a]));
  assert.notEqual(claveDe('5000', [a]), claveDe('5000', [{ ...a, cantidad: 2 }]));
  assert.notEqual(claveDe('5000', [a]), claveDe('5000', [a, b]));
});

test('los centavos se redondean para arriba', () => {
  assert.equal(aPesos(1470206), 14703);
  assert.equal(aPesos(1470200), 14702);
});
