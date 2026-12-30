// GENERADO desde packages/contratos/src/catalogo.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// Productos, variantes y cajas sorpresa (spec `catalogo-y-stock`; ADR 011, sección 1).
//
// Tres formas del mismo producto:
//  - ProductoEntrada: lo que manda la gestión a `guardarProducto`. NUNCA lleva
//    `stock`: el stock sólo lo tocan las functions, y al ser un objeto estricto
//    un `stock` de más se rechaza en vez de ignorarse.
//  - Producto: el documento `productos/{id}`, que lee cualquiera. De una versión
//    secreta guarda sólo la chance.
//  - VersionesPrivadas: `productos/{id}/privado/versiones`, sólo para admins,
//    con el nombre y la foto de las secretas.

import { z } from "zod";
import {
  cantidadPositiva,
  conteo,
  idDocumento,
  instante,
  precioCentavos,
  textoCorto,
  textoLargo,
} from "./comun.ts";

// --- Variantes ---------------------------------------------------------------

export const atributos = z.strictObject({
  color: textoCorto.optional(),
  tamano: textoCorto.optional(),
});
export type Atributos = z.infer<typeof atributos>;

/** Para el cotizador de envío. Una variante sin estos datos no se cotiza (ADR 021, sección 3). */
export const medidasMm = z.strictObject({
  largo: cantidadPositiva,
  ancho: cantidadPositiva,
  alto: cantidadPositiva,
});

const camposVariante = {
  atributos,
  activa: z.boolean(),
  /** Entero en centavos de peso, mayor que cero. */
  precio: precioCentavos,
  // TODO(dato): peso y medidas de cada variante, que Agus mide al imprimir.
  pesoGramos: cantidadPositiva.optional(),
  medidasMm: medidasMm.optional(),
};

/** Lo que la gestión manda de una variante: sin `stock` (ver arriba). */
export const varianteEntrada = z.strictObject(camposVariante);
export type VarianteEntrada = z.infer<typeof varianteEntrada>;

/** La variante guardada: unidades impresas y sin dueño en `stock`. */
export const variante = z.object({ ...camposVariante, stock: conteo });
export type Variante = z.infer<typeof variante>;

/** Un producto tiene una o más variantes; uno sin opciones tiene una sola. */
const hayVariantes = (variantes: Record<string, unknown>) => Object.keys(variantes).length >= 1;
const MENSAJE_VARIANTES = "Un producto necesita al menos una variante";

// --- Cajas sorpresa ----------------------------------------------------------

/**
 * Las chances son porcentajes con hasta dos decimales y tienen que sumar 100.
 * Se suman en centésimas enteras: 33,33 + 33,33 + 33,34 da 100 justo, y con
 * números con coma daría 100,00000000000001.
 */
const centesimas = (chance: number) => Math.round(chance * 100);
const tieneHastaDosDecimales = (chance: number) => Math.abs(chance * 100 - centesimas(chance)) < 1e-9;

export const chance = z
  .number()
  .gt(0)
  .max(100)
  .refine(tieneHastaDosDecimales, "La chance admite hasta dos decimales");

/** ¿Las chances suman 100? La usa el esquema y la usa el dominio (tarea 4.3). */
export function chancesSuman100(chances: readonly number[]): boolean {
  return chances.reduce((suma, c) => suma + centesimas(c), 0) === 10000;
}

const camposVersion = { id: idDocumento, chance };

/** Lo que la gestión manda de una versión: con nombre, también la secreta. La function separa lo público de lo privado. */
export const versionEntrada = z.strictObject({
  ...camposVersion,
  nombre: textoCorto,
  foto: textoCorto.optional(),
  secreta: z.boolean(),
});
export type VersionEntrada = z.infer<typeof versionEntrada>;

/**
 * Lo que se lee en público. Una secreta tiene sólo `id` y `chance`: en el
 * documento no hay ningún dato que diga cuál figura es.
 */
export const versionPublica = z.discriminatedUnion("secreta", [
  z.strictObject({
    ...camposVersion,
    secreta: z.literal(false),
    nombre: textoCorto,
    foto: textoCorto.optional(),
  }),
  z.strictObject({
    ...camposVersion,
    secreta: z.literal(true),
  }),
]);
export type VersionPublica = z.infer<typeof versionPublica>;

/** `productos/{id}/privado/versiones`: lo que sólo ve un admin, por id de versión. */
export const versionesPrivadas = z.object({
  secretas: z.record(
    idDocumento,
    z.strictObject({ nombre: textoCorto, foto: textoCorto.optional() }),
  ),
});
export type VersionesPrivadas = z.infer<typeof versionesPrivadas>;

const hayChances100 = (versiones: readonly { chance: number }[]) =>
  chancesSuman100(versiones.map((v) => v.chance));
const MENSAJE_CHANCES = "Las chances de las versiones tienen que sumar 100";

const idsUnicos = (versiones: readonly { id: string }[]) =>
  new Set(versiones.map((v) => v.id)).size === versiones.length;
const MENSAJE_IDS = "Dos versiones no pueden tener el mismo id";

// --- El producto -------------------------------------------------------------

/** Slug de la URL: minúsculas, números y guiones. */
export const slug = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El slug va en minúsculas, con guiones");

const camposProducto = {
  nombre: textoCorto,
  slug,
  descripcion: textoLargo.optional(),
  coleccion: textoCorto.optional(),
  activo: z.boolean(),
  /** Una limitada nunca se reimprime: sin stock, se agota (spec `catalogo-y-stock`). */
  limitada: z.boolean(),
  fotos: z.array(textoCorto),
};

/**
 * `guardarProducto`: crear (sin `productoId`) o editar. Una unión por `tipo`:
 * una caja lleva versiones que suman 100; una figura no lleva ninguna.
 */
export const productoEntrada = z.discriminatedUnion("tipo", [
  z.strictObject({
    productoId: idDocumento.optional(),
    tipo: z.literal("figura"),
    ...camposProducto,
    variantes: z.record(idDocumento, varianteEntrada).refine(hayVariantes, MENSAJE_VARIANTES),
  }),
  z
    .strictObject({
      productoId: idDocumento.optional(),
      tipo: z.literal("caja"),
      ...camposProducto,
      variantes: z.record(idDocumento, varianteEntrada).refine(hayVariantes, MENSAJE_VARIANTES),
      versiones: z.array(versionEntrada).min(1),
    })
    .refine((p) => hayChances100(p.versiones), MENSAJE_CHANCES)
    .refine((p) => idsUnicos(p.versiones), MENSAJE_IDS),
]);
export type ProductoEntrada = z.infer<typeof productoEntrada>;

const camposDocumento = { creadoEn: instante, actualizadoEn: instante };

/** El documento `productos/{id}`. Tolerante con campos nuevos: los suman otros cambios. */
export const producto = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("figura"),
    ...camposProducto,
    ...camposDocumento,
    variantes: z.record(idDocumento, variante).refine(hayVariantes, MENSAJE_VARIANTES),
  }),
  z
    .object({
      tipo: z.literal("caja"),
      ...camposProducto,
      ...camposDocumento,
      variantes: z.record(idDocumento, variante).refine(hayVariantes, MENSAJE_VARIANTES),
      versiones: z.array(versionPublica).min(1),
    })
    .refine((p) => hayChances100(p.versiones), MENSAJE_CHANCES)
    .refine((p) => idsUnicos(p.versiones), MENSAJE_IDS),
]);
export type Producto = z.infer<typeof producto>;

// --- Respuestas de las llamadas del catálogo ---------------------------------

export const respuestaGuardarProducto = z.strictObject({ productoId: idDocumento });
export type RespuestaGuardarProducto = z.infer<typeof respuestaGuardarProducto>;
