// El carrito guardado: deshacer, su plazo y dos pestañas. Con un navegador de mentira.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { crearAlmacen } from './almacen.ts';
import type { Existencia } from './cuentas.ts';

const clave = 'zuco:carrito:1';
const guardado = new Map<string, string>();
const ventana = {
  localStorage: {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => void guardado.set(k, v),
  },
  addEventListener() {},
  removeEventListener() {},
};
Object.defineProperty(globalThis, 'window', { value: ventana, configurable: true });

const existencias: Record<string, Existencia> = {
  a: { tipo: 'se-repone', impresas: 1 },
  b: { tipo: 'tirada', quedan: 2 },
};

function abrir() {
  const almacen = crearAlmacen((id) => existencias[id]);
  almacen.foto();
  return almacen;
}

beforeEach(() => {
  guardado.clear();
  mock.timers.reset();
});

test('guarda qué y cuánto, y nada más', () => {
  const t = abrir();
  t.agregar('a');
  t.agregar('a');
  assert.equal(guardado.get(clave), '[{"id":"a","cantidad":2}]');
});

test('lo que no se vende no entra, y la tirada frena', () => {
  const t = abrir();
  t.agregar('inventado');
  for (let i = 0; i < 5; i += 1) t.agregar('b');
  assert.deepEqual(t.foto().carrito, [{ id: 'b', cantidad: 2 }]);
});

test('deshacer sigue a mano aunque agregues otra cosa, y se vence', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const t = abrir();
  t.agregar('b');
  t.agregar('b');
  t.sacar('b');
  t.agregar('a');
  t.deshacer();
  assert.deepEqual(t.foto().carrito, [{ id: 'b', cantidad: 2 }, { id: 'a', cantidad: 1 }]);

  t.sacar('a');
  mock.timers.tick(60_000);
  t.deshacer();
  assert.deepEqual(t.foto().carrito, [{ id: 'b', cantidad: 2 }]);
});

test('si la volvés a agregar, deshacer ya no tiene qué devolver', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const t = abrir();
  t.agregar('a');
  t.agregar('a');
  t.sacar('a');
  t.agregar('a');
  t.deshacer();
  assert.deepEqual(t.foto().carrito, [{ id: 'a', cantidad: 1 }]);
});

test('si el navegador no deja guardar, el carrito sigue en memoria', () => {
  const original = ventana.localStorage;
  const bloqueado = () => {
    throw new Error('bloqueado');
  };
  ventana.localStorage = { getItem: bloqueado, setItem: bloqueado };
  try {
    const t = abrir();
    t.agregar('a');
    t.suscribir(() => {});
    assert.deepEqual(t.foto().carrito, [{ id: 'a', cantidad: 1 }]);
  } finally {
    ventana.localStorage = original;
  }
});

test('al volver a mirar, toma lo que agregó otra pestaña en vez de pisarlo', () => {
  const t = abrir();
  t.agregar('a');
  guardado.set(clave, '[{"id":"a","cantidad":1},{"id":"b","cantidad":1}]');
  t.suscribir(() => {});
  t.agregar('a');
  assert.equal(guardado.get(clave), '[{"id":"a","cantidad":2},{"id":"b","cantidad":1}]');
});
