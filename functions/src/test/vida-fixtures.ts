// Datos sembrados para los tests de la fase 6-7 (`vencerPedidos` y `cambiarEstado`).
// NO es un test (no termina en `.test.ts`) y `firebase.json` no sube `lib/test/**`.
// Todo es inventado: ningún dato real.

import {Timestamp, type Firestore} from "firebase-admin/firestore";

export const MINUTO_MS = 60 * 1000;
export const HORA_MS = 60 * MINUTO_MS;
export const DIA_MS = 24 * HORA_MS;

/** Una hora fija: 2027-01-15T12:00:00Z. Los tests no leen el reloj. */
export const AHORA_MS = Date.UTC(2027, 0, 15, 12, 0, 0);

/** Dato de PRUEBA (no del negocio): 72 horas, como las del ADR 011, cargadas en la config del test. */
export const PLAZO_DE_PRUEBA_MIN = 4320;

export const ts = (milisegundos: number): Timestamp => Timestamp.fromMillis(milisegundos);

export const PRECIO = 1500000;

export async function sembrarAdmin(db: Firestore, uid: string): Promise<void> {
  await db.collection("admins").doc(uid).set({creadoEn: ts(AHORA_MS)});
}

/** `config/tienda` con los plazos de prueba (los relojes de `rechazar_comprobante` salen de acá). */
export async function sembrarConfig(db: Firestore): Promise<void> {
  await db
    .collection("config")
    .doc("tienda")
    .set({
      plazos: {
        transferencia: {reservaMinutos: PLAZO_DE_PRUEBA_MIN, pedidoMinutos: PLAZO_DE_PRUEBA_MIN},
      },
      preventa: {activa: false, fechaEntrega: null},
    });
}

export interface OpcionesDeProducto {
  /** Stock de cada variante: `{ v1: 3 }`. Una variante por clave. */
  stock: Record<string, number>;
  limitada?: boolean;
  activo?: boolean;
  /** Ids de variantes que se siembran apagadas. */
  apagadas?: string[];
}

/** Un producto válido según el contrato (`producto`), con las variantes que pidas. */
export async function sembrarProducto(db: Firestore, productoId: string, opciones: OpcionesDeProducto): Promise<void> {
  const variantes: Record<string, unknown> = {};
  for (const [varianteId, stock] of Object.entries(opciones.stock)) {
    variantes[varianteId] = {
      atributos: {},
      activa: !(opciones.apagadas ?? []).includes(varianteId),
      precio: PRECIO,
      stock,
    };
  }
  await db
    .collection("productos")
    .doc(productoId)
    .set({
      tipo: "figura",
      nombre: `Figura ${productoId}`,
      slug: productoId,
      activo: opciones.activo ?? true,
      limitada: opciones.limitada ?? false,
      fotos: [],
      variantes,
      creadoEn: ts(AHORA_MS - 30 * DIA_MS),
      actualizadoEn: ts(AHORA_MS - 30 * DIA_MS),
    });
}

export async function sembrarCupon(
  db: Firestore,
  codigo: string,
  opciones: {usosReservados: number; usosMaximos?: number},
): Promise<void> {
  await db
    .collection("cupones")
    .doc(codigo)
    .set({
      descuento: {tipo: "porcentaje", porcentaje: 10},
      activo: true,
      usosReservados: opciones.usosReservados,
      ...(opciones.usosMaximos === undefined ? {} : {usosMaximos: opciones.usosMaximos}),
    });
}

/** Una línea del pedido: `cantidad` unidades, de las cuales `deStock` estaban apartadas. */
export function linea(productoId: string, varianteId: string, cantidad: number, deStock: number): Record<string, unknown> {
  return {
    productoId,
    varianteId,
    tipo: "figura",
    nombre: `Figura ${productoId}`,
    precioUnitario: PRECIO,
    cantidad,
    deStock,
    aImprimir: cantidad - deStock,
  };
}

/**
 * Un pedido válido según el contrato (`pedido`): 2 unidades de `fig-a/v1`, las dos
 * apartadas, por transferencia, esperando el pago, con la reserva activa y los
 * relojes en el futuro. Cada test pisa lo que necesita.
 */
export function pedidoBase(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    numero: "Z-0001",
    estado: "esperando_pago",
    medioPago: "transferencia",
    comprador: {
      nombre: "Prueba",
      apellido: "De Test",
      email: "comprador@example.com",
      whatsapp: "1100000000",
    },
    envio: {modo: "a_convenir", costo: 0, cotizacion: {fuente: "falso", version: "0"}},
    lineas: [linea("fig-a", "v1", 2, 2)],
    subtotal: 2 * PRECIO,
    descuentos: [],
    costoEnvio: 0,
    total: 2 * PRECIO,
    venceEn: ts(AHORA_MS + DIA_MS),
    reservaVenceEn: ts(AHORA_MS + DIA_MS),
    reservaActiva: true,
    requiereRevision: false,
    seguimientoHash: "a".repeat(64),
    creadoEn: ts(AHORA_MS - 2 * DIA_MS),
    actualizadoEn: ts(AHORA_MS - 2 * DIA_MS),
    ...cambios,
  };
}

export async function sembrarPedido(db: Firestore, pedidoId: string, cambios: Record<string, unknown> = {}): Promise<void> {
  await db.collection("pedidos").doc(pedidoId).set(pedidoBase(cambios));
}

/** Los relojes ya vencidos: pasaron hace un minuto. */
export const VENCIDO = {venceEn: ts(AHORA_MS - MINUTO_MS), reservaVenceEn: ts(AHORA_MS - MINUTO_MS)};

// --- Concurrencia ---

export type Resultado<T> = {ok: true; valor: T} | {ok: false; error: unknown};

/** Como `Promise.allSettled` (que el target es2017 no trae): espera todas, falle la que falle. */
export function resolverTodas<T>(promesas: Array<Promise<T>>): Promise<Array<Resultado<T>>> {
  return Promise.all(
    promesas.map((promesa) =>
      promesa.then(
        (valor): Resultado<T> => ({ok: true, valor}),
        (error: unknown): Resultado<T> => ({ok: false, error}),
      ),
    ),
  );
}

// --- Leer lo que quedó ---

export async function stockDe(db: Firestore, productoId: string, varianteId: string): Promise<number> {
  const snap = await db.collection("productos").doc(productoId).get();
  const stock: unknown = snap.get(`variantes.${varianteId}.stock`);
  if (typeof stock !== "number") {
    throw new Error(`No hay stock numérico en ${productoId}/${varianteId}`);
  }
  return stock;
}

export async function usosDe(db: Firestore, codigo: string): Promise<number> {
  const snap = await db.collection("cupones").doc(codigo).get();
  const usos: unknown = snap.get("usosReservados");
  if (typeof usos !== "number") {
    throw new Error(`El cupón ${codigo} no tiene usosReservados`);
  }
  return usos;
}

/** El documento del pedido, o un error si no está (así los tests no repiten el chequeo). */
export async function leerPedido(db: Firestore, pedidoId: string): Promise<Record<string, unknown>> {
  const snap = await db.collection("pedidos").doc(pedidoId).get();
  const datos = snap.data();
  if (!snap.exists || datos === undefined) {
    throw new Error(`No existe el pedido ${pedidoId}`);
  }
  return datos;
}

/** El historial del pedido, sin orden garantizado. */
export async function leerTransiciones(db: Firestore, pedidoId: string): Promise<Array<Record<string, unknown>>> {
  const snap = await db.collection("pedidos").doc(pedidoId).collection("transiciones").get();
  return snap.docs.map((doc) => doc.data());
}

/** `Timestamp` de un campo del pedido, en milisegundos, o `null` si el campo es null. */
export function milisDe(valor: unknown): number | null {
  if (valor === null) return null;
  if (typeof valor === "object" && valor !== null && typeof (valor as {toMillis?: unknown}).toMillis === "function") {
    return (valor as {toMillis(): number}).toMillis();
  }
  throw new Error("El campo no es una fecha ni null");
}
