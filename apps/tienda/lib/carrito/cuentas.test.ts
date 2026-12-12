// Corren en CI con el runner de Node (`npm test`), que entiende TypeScript sin instalar nada.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leerGuardado, mover, poner, repartir, reponer, resumir, type Existencia } from './cuentas.ts';

const repone = (impresas: number): Existencia => ({ tipo: 'se-repone', impresas });
const tirada = (quedan: number): Existencia => ({ tipo: 'tirada', quedan });

test('lo que no está impreso se imprime, sin tope', () => {
  assert.deepEqual(repartir(3, repone(1)), { cantidad: 3, deStock: 1, aImprimir: 2, faltan: 0 });
  assert.deepEqual(repartir(40, repone(0)), { cantidad: 40, deStock: 0, aImprimir: 40, faltan: 0 });
});

test('una tirada nunca se imprime de más: el resto falta', () => {
  assert.deepEqual(repartir(5, tirada(3)), { cantidad: 3, deStock: 3, aImprimir: 0, faltan: 2 });
  assert.deepEqual(repartir(1, tirada(0)), { cantidad: 0, deStock: 0, aImprimir: 0, faltan: 1 });
});

test('sumar frena en el tope de la tirada', () => {
  let c = mover([], 'a', 1, tirada(2));
  c = mover(c, 'a', 1, tirada(2));
  assert.deepEqual(mover(c, 'a', 1, tirada(2)), [{ id: 'a', cantidad: 2 }]);
});

test('una agotada no entra', () => {
  assert.deepEqual(mover([], 'a', 1, tirada(0)), []);
});

test('restar cuando otro se llevó parte arranca de lo que hay hoy, no de lo pedido', () => {
  assert.deepEqual(mover([{ id: 'a', cantidad: 5 }], 'a', -1, tirada(3)), [{ id: 'a', cantidad: 2 }]);
});

test('bajar de una a cero saca la línea', () => {
  assert.deepEqual(mover([{ id: 'a', cantidad: 1 }], 'a', -1, repone(9)), []);
});

test('deshacer la devuelve a su lugar y con su cantidad, una sola vez', () => {
  const antes = [{ id: 'a', cantidad: 1 }, { id: 'b', cantidad: 4 }, { id: 'c', cantidad: 2 }];
  const sinB = poner(antes, 'b', 0);
  const vuelta = reponer(sinB, antes[1], 1);
  assert.deepEqual(vuelta, antes);
  assert.deepEqual(reponer(vuelta, antes[1], 1), antes);
});

test('el subtotal cuenta sólo lo que se puede llevar', () => {
  const catalogo: Record<string, { precio: number; existencia: Existencia }> = {
    a: { precio: 19900, existencia: tirada(2) },
    b: { precio: 4900, existencia: repone(0) },
    c: { precio: 1000, existencia: tirada(0) },
  };
  const carrito = [
    { id: 'a', cantidad: 3 },
    { id: 'b', cantidad: 2 },
    { id: 'c', cantidad: 1 },
    { id: 'fantasma', cantidad: 9 },
  ];
  const r = resumir(carrito, (id) => catalogo[id]);
  assert.equal(r.subtotal, 19900 * 2 + 4900 * 2);
  assert.equal(r.unidades, 4);
  assert.deepEqual(r.lineas.map((l) => l.id), ['a', 'b', 'c']);
});

test('lo guardado y roto no rompe nada', () => {
  assert.deepEqual(leerGuardado(null), []);
  assert.deepEqual(leerGuardado('{no es json'), []);
  assert.deepEqual(leerGuardado('{"id":"a"}'), []);
  assert.deepEqual(
    leerGuardado('[null,{"id":"a","cantidad":-2},{"id":"b","cantidad":1.5},{"id":7,"cantidad":1},{"id":"ok","cantidad":2}]'),
    [{ id: 'ok', cantidad: 2 }],
  );
});

test('el precio guardado en el navegador se ignora', () => {
  assert.deepEqual(leerGuardado('[{"id":"a","cantidad":1,"precio":1}]'), [{ id: 'a', cantidad: 1 }]);
});
