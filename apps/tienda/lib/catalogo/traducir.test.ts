// Tests de la traducción del catálogo (ADR 022): lo que llega de Firestore y lo que
// dibuja la tienda. Cada rechazo lleva su control positivo al lado.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decirChance, disponibilidadDe, leerClaveMarca, traducir, type ResolverFoto } from './traducir.ts';

const instante = { toMillis: () => 0 };

function figura(cambios: Record<string, unknown> = {}, variante: Record<string, unknown> = {}) {
  return {
    tipo: 'figura',
    nombre: 'Dragón articulado',
    slug: 'dragon',
    descripcion: 'Mové la cola, dale.',
    coleccion: 'bichos',
    activo: true,
    limitada: false,
    fotos: ['https://upload.wikimedia.org/dragon.jpg'],
    variantes: { unica: { atributos: { tamano: '22 cm' }, activa: true, precio: 2450000, stock: 3, ...variante } },
    creadoEn: instante,
    actualizadoEn: instante,
    ...cambios,
  };
}

const caja = {
  tipo: 'caja',
  nombre: 'Zúko · Serie 1',
  slug: 'caja-zuko-serie-1',
  coleccion: 'zuko-serie-1',
  activo: true,
  limitada: false,
  fotos: ['marca:vistas/saluda/frente'],
  variantes: { unica: { atributos: { tamano: '5 cm' }, activa: true, precio: 1290000, stock: 12 } },
  versiones: [
    { id: 'saluda', nombre: 'Zúko saluda', foto: 'marca:vistas/saluda/frente', chance: 45.84, secreta: false },
    { id: 'contento', nombre: 'Zúko contento', foto: 'marca:vistas/contento/frente', chance: 45.84, secreta: false },
    { id: 'secreta', chance: 8.32, secreta: true },
  ],
  creadoEn: instante,
  actualizadoEn: instante,
};

// Un resolver de mentira: las URLs pasan, las claves de marca dan un texto reconocible.
const resolver: ResolverFoto = (texto) => {
  if (texto.startsWith('https://')) return { foto: texto };
  const clave = leerClaveMarca(texto);
  return clave ? { foto: `render-${clave.pose}` } : null;
};

const doc = (id: string, data: unknown) => ({ id, data });

test('una figura llega con precio en pesos, su stock y su presentación', () => {
  const { catalogo, problemas } = traducir([doc('a1', figura())], resolver);
  assert.deepEqual(problemas, []);
  const [p] = catalogo.productos;
  assert.equal(p.id, 'dragon');
  assert.equal(p.precio, 24500);
  assert.deepEqual(p.disponibilidad, { tipo: 'stock', quedan: 3 });
  assert.equal(p.medida, '22 cm');
  assert.equal(p.nota, 'Mové la cola, dale.');
  assert.equal(p.elegido, true);
  assert.equal(p.color, 'marron-claro');
  assert.deepEqual(catalogo.vendibles[0].existencia, { tipo: 'se-repone', impresas: 3 });
});

test('lo que se vende lleva los ids de Firestore, con los que se cotiza el envío', () => {
  const { vendibles } = traducir([doc('a1', figura()), doc('k', caja)], resolver).catalogo;
  assert.deepEqual(
    vendibles.map(({ id, productoId, varianteId }) => ({ id, productoId, varianteId })),
    [
      { id: 'dragon', productoId: 'a1', varianteId: 'unica' },
      { id: 'caja-zuko-serie-1', productoId: 'k', varianteId: 'unica' },
    ],
  );
});

test('un producto apagado no aparece, y no es un problema (control: prendido sí)', () => {
  const apagado = traducir([doc('a1', figura({ activo: false }))], resolver);
  assert.equal(apagado.catalogo.productos.length, 0);
  assert.deepEqual(apagado.problemas, []);
  assert.equal(traducir([doc('a1', figura({ activo: true }))], resolver).catalogo.productos.length, 1);
});

test('con todas las variantes apagadas no se vende', () => {
  const { catalogo } = traducir([doc('a1', figura({}, { activa: false }))], resolver);
  assert.equal(catalogo.productos.length, 0);
  assert.equal(catalogo.vendibles.length, 0);
});

test('un documento roto se saltea y queda anotado, sin tirar el resto', () => {
  const roto = figura({ variantes: {} });
  const { catalogo, problemas } = traducir([doc('roto', roto), doc('bien', figura({ slug: 'elefante' }))], resolver);
  assert.deepEqual(catalogo.productos.map((p) => p.id), ['elefante']);
  assert.equal(problemas.length, 1);
  assert.match(problemas[0], /productos\/roto/);
});

test('una colección que la tienda no conoce, o una foto que no sabe mostrar, se saltean', () => {
  const { catalogo, problemas } = traducir(
    [doc('c', figura({ coleccion: 'inventada' })), doc('f', figura({ fotos: ['marca:otra-cosa'] }))],
    resolver,
  );
  assert.equal(catalogo.productos.length, 0);
  assert.equal(problemas.length, 2);
});

test('la caja trae sus poses sin la secreta, y la chance dicha en palabras', () => {
  const { catalogo, problemas } = traducir([doc('k', caja)], resolver);
  assert.deepEqual(problemas, []);
  assert.ok(catalogo.caja);
  assert.equal(catalogo.caja.precio, 12900);
  assert.equal(catalogo.caja.versiones, 2);
  assert.equal(catalogo.caja.chanceSecreta, '1 cada 12 cajas');
  assert.deepEqual(catalogo.caja.poses.map((p) => p.foto), ['render-saluda', 'render-contento']);
  assert.equal(catalogo.productos.length, 0, 'la caja no es una figura suelta');
  assert.equal(catalogo.vendibles[0].id, 'caja-zuko-serie-1');
});

test('disponibilidad: sin stock y no limitada es a pedido; limitada sin stock, agotada', () => {
  assert.deepEqual(disponibilidadDe(false, 0), { tipo: 'a-pedido' });
  assert.deepEqual(disponibilidadDe(false, 2), { tipo: 'stock', quedan: 2 });
  assert.deepEqual(disponibilidadDe(true, 0), { tipo: 'limitada', quedan: 0 });
});

test('una limitada se vende como tirada, que no se repone', () => {
  const { catalogo } = traducir([doc('m', figura({ slug: 'museo-1', limitada: true }, { stock: 7 }))], resolver);
  assert.deepEqual(catalogo.vendibles[0].existencia, { tipo: 'tirada', quedan: 7 });
});

test('la chance: 8,32 % es 1 cada 12; 100 % no dice "1 cada 1"', () => {
  assert.equal(decirChance(8.32), '1 cada 12 cajas');
  assert.equal(decirChance(100), 'casi siempre');
});

test('la clave de marca se lee, y un texto cualquiera no', () => {
  assert.deepEqual(leerClaveMarca('marca:vistas/se-rie/espalda'), { pose: 'se-rie', angulo: 'espalda' });
  assert.equal(leerClaveMarca('https://x/marca:vistas/a/b'), null);
});
