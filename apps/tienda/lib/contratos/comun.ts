// GENERADO desde packages/contratos/src/comun.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// Piezas chicas que comparten todos los contratos: plata, ids, fechas.
//
// Fuente de verdad: packages/contratos/src. functions/src/contratos es una copia
// generada (scripts/sincronizar_contratos.sh). No se edita la copia.

import { z } from "zod";

/** El entero más grande que un número de JavaScript guarda sin perder unidades. */
const MAXIMO_ENTERO = Number.MAX_SAFE_INTEGER;

/**
 * Plata: un entero de centavos de peso, nunca un número con coma (los
 * redondeos de coma flotante cambian totales; ADR 011, sección 1).
 * Cero vale: un descuento o un envío pueden ser cero.
 */
export const centavos = z.number().int().min(0).max(MAXIMO_ENTERO);

/** Un precio es plata y además tiene que ser mayor que cero: nada se vende gratis por error. */
export const precioCentavos = z.number().int().min(1).max(MAXIMO_ENTERO);

/** Una cantidad de unidades: entera, de 1 para arriba. Sin tope por persona (ADR 011, N13). */
export const cantidadPositiva = z.number().int().min(1).max(MAXIMO_ENTERO);

/** Un conteo que puede ser cero (stock, usos). */
export const conteo = z.number().int().min(0).max(MAXIMO_ENTERO);

/**
 * Un id de documento de Firestore que viaja por una llamada. Sin barras ni
 * puntos raros: se usa como ruta (`productos/{id}`), y una barra abriría otra
 * colección.
 */
export const idDocumento = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, "Un id sólo lleva letras, números, guion y guion bajo");

/** Texto libre corto (nombres, motivos). Se recorta: " " solo no es un nombre. */
export const textoCorto = z.string().trim().min(1).max(200);

/** Texto libre largo (descripciones, motivos largos). */
export const textoLargo = z.string().trim().min(1).max(5000);

/** Fecha que viaja por una llamada: ISO 8601 con zona (`2027-02-10T00:00:00Z`). */
export const fechaIso = z.iso.datetime({ offset: true });

/**
 * Fecha tal como la guarda Firestore. El contrato no importa Firebase (lo lee
 * también la tienda), así que pide sólo lo que usa: que sepa decir su valor en
 * milisegundos. El `Timestamp` de firebase-admin y el del SDK de cliente lo
 * cumplen.
 */
export interface Instante {
  toMillis(): number;
}

export const instante = z.custom<Instante>(
  (valor) =>
    typeof valor === "object" &&
    valor !== null &&
    typeof (valor as { toMillis?: unknown }).toMillis === "function",
  "Tiene que ser una fecha de Firestore (Timestamp)",
);

/** Los dos medios de pago (ADR 004). Mercado Pago queda sin plazos hasta que Agus los cargue. */
export const medioPago = z.enum(["transferencia", "mercadopago"]);
export type MedioPago = z.infer<typeof medioPago>;

/** Qué se vende. Las cajas sorpresa llevan versiones y chances (catalogo.ts). */
export const tipoProducto = z.enum(["figura", "caja"]);
export type TipoProducto = z.infer<typeof tipoProducto>;

/**
 * Descuento: un porcentaje o un monto fijo. Cuál se usa, y si el del cupón y el
 * del medio de pago se suman, es TODO(dato) de Agus (ADR 011, sección 8): acá
 * están las dos formas, sin ningún valor.
 */
export const descuento = z.discriminatedUnion("tipo", [
  z.strictObject({
    tipo: z.literal("porcentaje"),
    // Puede tener decimales (7,5 %); el dominio redondea al centavo en cada paso.
    porcentaje: z.number().gt(0).max(100),
  }),
  z.strictObject({
    tipo: z.literal("monto"),
    monto: precioCentavos,
  }),
]);
export type Descuento = z.infer<typeof descuento>;
