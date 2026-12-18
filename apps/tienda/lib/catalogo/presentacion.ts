/**
 * Lo que la tienda muestra y Firestore no guarda (ADR 022, sección 3): el nombre, la
 * bajada y el color de cada colección, el color de fondo de cada card y qué piezas son
 * "Elegidas por Zúko" o nuevas.
 *
 * TODO(dato): inventado — es lo mismo que tenía el catálogo simulado. Cuando haya
 * gestión, lo que sea del negocio (elegidos, nuevos) pasa a Firestore.
 */
import type { Coleccion, ColorPose, IdColeccion } from './tipos.ts';

export const colecciones: readonly Coleccion[] = [
  {
    id: 'zuko-serie-1',
    nombre: 'Zúko · Serie 1',
    bajada: 'Cuatro poses y una secreta. En caja cerrada: no sabés cuál te toca.',
    color: 'naranja',
  },
  {
    id: 'bichos',
    nombre: 'Bichos que se mueven',
    bajada: 'Articulados de una sola impresión. Salen de la cama ya moviéndose.',
    color: 'teal',
  },
  {
    id: 'museo',
    nombre: 'Museo de bolsillo',
    bajada: 'Piezas de museo escaneadas, en chiquito. Tirada única: no se reimprime.',
    color: 'amarillo',
    limitada: true,
  },
  { id: 'casa', nombre: 'Para la casa', bajada: 'Floreros y cosas que sirven para algo.', color: 'marron-claro' },
  { id: 'chiquitos', nombre: 'Chiquitos', bajada: 'Para la mochila, las llaves o para regalar de pasada.', color: 'amarillo' },
  {
    id: 'series',
    nombre: 'De series',
    // TODO(dato): qué series y qué se dice de la licencia.
    bajada: 'Personajes que ya querés, impresos y pintados a mano.',
    color: 'teal',
  },
];

export function esIdColeccion(id: string): id is IdColeccion {
  return colecciones.some((c) => c.id === id);
}

export function coleccionDe(id: IdColeccion): Coleccion {
  const c = colecciones.find((col) => col.id === id);
  if (!c) throw new Error(`No hay presentación para la colección ${id}`);
  return c;
}

/**
 * El fondo de cada card, por slug (o por id de versión, para las poses de la caja). Va
 * distinto del de la franja de su estante (components/tienda/datos.ts), o se funden.
 */
const colorPorSlug: Record<string, ColorPose> = {
  saluda: 'teal',
  contento: 'amarillo',
  'se-rie': 'marron-claro',
  sentado: 'teal',
  dragon: 'marron-claro',
  rana: 'amarillo',
  elefante: 'marron-claro',
  lagarto: 'naranja',
  'museo-1': 'naranja',
  'museo-2': 'marron-claro',
  'museo-3': 'teal',
  'florero-espiral': 'teal',
  'florero-naranja': 'amarillo',
  llavero: 'amarillo',
  boomerang: 'teal',
  'serie-1': 'marron-claro',
  'serie-2': 'amarillo',
};

const rotacion: readonly ColorPose[] = ['amarillo', 'teal', 'marron-claro', 'naranja'];

/** Un slug sin color asignado toma uno de la rotación, siempre el mismo para el mismo slug. */
export function colorDe(slug: string): ColorPose {
  const fijo = colorPorSlug[slug];
  if (fijo) return fijo;
  let suma = 0;
  for (const letra of slug) suma = (suma + letra.charCodeAt(0)) % rotacion.length;
  return rotacion[suma];
}

const elegidos = new Set(['dragon', 'museo-1']);
const nuevos = new Set(['dragon', 'boomerang']);

export const esElegido = (slug: string) => elegidos.has(slug);
export const esNuevo = (slug: string) => nuevos.has(slug);
