// Datos y ayudas de los tests de crearPedido, guardarProducto y ajustarStock
// (fase 5). NO es un test (no termina en `.test.ts`): sólo lo importan los tests.
// Los datos son de mentira: nombres, mails y direcciones inventados.

import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import {aErrorDeLlamada} from "../funciones/comun/llamada.js";
import type {Contexto} from "../funciones/comun/llamada.js";
import {AHORA} from "../dominio/ayudas-de-prueba.js";

export const PRODUCTO = "zuko-sentado";
export const VARIANTE = "unica";
export const PRECIO = 1500000;
export const ADMIN = "admin-de-prueba";

export const CON_APP_CHECK: Contexto = {appCheck: true};
export const SIN_APP_CHECK: Contexto = {appCheck: false};
export const COMO_ADMIN: Contexto = {uid: ADMIN, appCheck: true};
/** Con cuenta, pero sin `admins/{uid}`. */
export const COMO_CUENTA_COMUN: Contexto = {uid: "cuenta-sin-habilitar", appCheck: true};

export const ahoraFijo = (): number => AHORA;

export async function sembrarAdmin(db: Firestore, uid: string = ADMIN): Promise<void> {
  await db.collection("admins").doc(uid).set({creadoEn: Timestamp.fromMillis(AHORA)});
}

/** `config/tienda` con la transferencia en 72 horas (4320 minutos: dato de prueba) y sin preventa. */
export async function sembrarConfig(db: Firestore, cambios: Record<string, unknown> = {}): Promise<void> {
  await db
    .collection("config")
    .doc("tienda")
    .set({
      plazos: {transferencia: {reservaMinutos: 4320, pedidoMinutos: 4320}},
      arrepentimientoDias: 10,
      preventa: {activa: false, fechaEntrega: null},
      ...cambios,
    });
}

export interface OpcionesProducto {
  stock?: number;
  limitada?: boolean;
  precio?: number;
  activo?: boolean;
  varianteActiva?: boolean;
}

/** Un producto de una sola variante (`unica`), con el contrato cumplido. */
export async function sembrarProducto(
  db: Firestore,
  productoId: string = PRODUCTO,
  opciones: OpcionesProducto = {},
): Promise<void> {
  await db
    .collection("productos")
    .doc(productoId)
    .set({
      tipo: "figura",
      nombre: "Zuko sentado",
      slug: productoId,
      activo: opciones.activo ?? true,
      limitada: opciones.limitada ?? false,
      fotos: [],
      variantes: {
        [VARIANTE]: {
          atributos: {},
          activa: opciones.varianteActiva ?? true,
          precio: opciones.precio ?? PRECIO,
          stock: opciones.stock ?? 1,
        },
      },
      creadoEn: Timestamp.fromMillis(AHORA),
      actualizadoEn: Timestamp.fromMillis(AHORA),
    });
}

/** Una compra válida de una unidad por transferencia, con envío a domicilio. Cada llamada trae su clave. */
export function compra(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    lineas: [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 1}],
    medioPago: "transferencia",
    envio: {
      modo: "domicilio",
      direccion: {
        calle: "Calle de Prueba",
        numero: "123",
        localidad: "Ciudad de Prueba",
        provincia: "Provincia de Prueba",
        cp: "1000",
      },
    },
    comprador: {
      nombre: "Ana",
      apellido: "De Prueba",
      email: "comprador@example.com",
      whatsapp: "+54 9 11 5555 0000",
    },
    claveIdempotencia: randomUUID(),
    ...cambios,
  };
}

export async function leerStock(db: Firestore, productoId: string = PRODUCTO, varianteId: string = VARIANTE): Promise<number> {
  const snap = await db.collection("productos").doc(productoId).get();
  const stock: unknown = snap.get(`variantes.${varianteId}.stock`);
  assert.equal(typeof stock, "number", "el stock tiene que ser un número");
  return stock as number;
}

export async function contar(db: Firestore, coleccion: string): Promise<number> {
  return (await db.collection(coleccion).get()).size;
}

export type Resultado<T> = {ok: true; valor: T} | {ok: false; error: unknown};

/** Como `Promise.allSettled` (que el target es2017 no trae): espera todas, falle la que falle. */
export function resolverTodas<T>(promesas: Promise<T>[]): Promise<Resultado<T>[]> {
  return Promise.all(
    promesas.map((promesa) =>
      promesa.then(
        (valor): Resultado<T> => ({ok: true, valor}),
        (error: unknown): Resultado<T> => ({ok: false, error}),
      ),
    ),
  );
}

/**
 * Pasa sólo si la llamada se rechaza con ESE código de llamada (y, si se pide,
 * con ese código de dominio). Un rechazo por otra razón (un error de contención,
 * un TypeError) falla el test: acá `internal` sería ese caso.
 */
export async function rechazaLlamada(promesa: Promise<unknown>, code: string, codigoDominio?: string): Promise<void> {
  let rechazo: unknown;
  let seRechazo = false;
  try {
    await promesa;
  } catch (error) {
    rechazo = error;
    seRechazo = true;
  }
  assert.ok(seRechazo, "Tendría que haberse rechazado y no se rechazó");
  const error = aErrorDeLlamada(rechazo);
  assert.equal(error.code, code, `código de llamada: ${error.code} (${error.message})`);
  if (codigoDominio !== undefined) {
    const detalles = error.details as {codigo?: string} | undefined;
    assert.equal(detalles?.codigo, codigoDominio);
  }
}
