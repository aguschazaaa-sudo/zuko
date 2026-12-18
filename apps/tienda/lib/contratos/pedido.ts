// GENERADO desde packages/contratos/src/pedido.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// El pedido: el documento `pedidos/{id}` y su historial (spec `pedidos` y
// `vida-del-pedido`; ADR 011, secciones 3 y 4; ADR 021, secciones 6 y 7).
//
// Sólo lo escriben las functions y sólo lo lee un admin. Tolerante con campos
// de más (`z.object`): Mercado Pago y el comprobante, que son otros cambios,
// le suman los suyos.

import { z } from "zod";
import {
  centavos,
  conteo,
  idDocumento,
  instante,
  medioPago,
  precioCentavos,
  textoCorto,
  tipoProducto,
} from "./comun.ts";
import { atributos } from "./catalogo.ts";
import { envioPedido } from "./envio.ts";

/**
 * Todos los estados: los del ADR 011 más `devuelto` (ADR 021, sección 7).
 * Las transiciones válidas NO viven acá: están en una tabla única en el
 * dominio de functions/ (spec `vida-del-pedido`).
 */
export const estadoPedido = z.enum([
  "esperando_pago",
  "comprobante_recibido",
  "pagado",
  "en_produccion",
  "listo",
  "enviado",
  "entregado",
  "vencido",
  "cancelado",
  "devuelto",
]);
export type EstadoPedido = z.infer<typeof estadoPedido>;

/**
 * Una línea guarda el nombre y el precio DEL MOMENTO: si mañana cambia el
 * precio o se apaga la variante, el pedido de ayer no cambia.
 * `deStock + aImprimir` es siempre la cantidad pedida.
 */
export const lineaPedido = z
  .object({
    productoId: idDocumento,
    varianteId: idDocumento,
    /** El tipo del producto en ese momento: el seguimiento lo muestra (una caja no se ve igual que una figura). */
    tipo: tipoProducto,
    nombre: textoCorto,
    atributos: atributos.optional(),
    precioUnitario: precioCentavos,
    cantidad: z.number().int().min(1),
    /** Lo que había impreso: se descontó del stock y queda reservado para este pedido. */
    deStock: conteo,
    /** Lo que falta imprimir: no toca el stock. */
    aImprimir: conteo,
  })
  .refine((l) => l.deStock + l.aImprimir === l.cantidad, "deStock y aImprimir tienen que sumar la cantidad");
export type LineaPedido = z.infer<typeof lineaPedido>;

export const compradorPedido = z.object({
  nombre: textoCorto,
  apellido: textoCorto,
  email: z.email(),
  whatsapp: textoCorto,
  /** Dato personal: sólo si el envío lo exige, y lo lee sólo un admin. Nunca sale en el seguimiento. */
  dni: textoCorto.optional(),
});
export type CompradorPedido = z.infer<typeof compradorPedido>;

/** Lo que se descontó, con qué y cuánto. `monto` es lo que se resta, en centavos. */
export const descuentoAplicado = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("cupon"), codigo: textoCorto, monto: centavos }),
  z.object({ tipo: z.literal("medio_pago"), monto: centavos }),
]);
export type DescuentoAplicado = z.infer<typeof descuentoAplicado>;

/** Lo que el admin registra al devolver la plata, a mano y fuera del sistema. */
export const devolucion = z.object({
  monto: precioCentavos,
  /** Cómo se devolvió (transferencia, Mercado Pago...): texto libre, es un registro. */
  medio: textoCorto,
  fecha: instante,
});
export type Devolucion = z.infer<typeof devolucion>;

/** El hash (SHA-256 en hexadecimal) del token del link. El token nunca se guarda en el pedido. */
export const hashSeguimiento = z.string().regex(/^[0-9a-f]{64}$/, "Tiene que ser un SHA-256 en hexadecimal");

export const pedido = z.object({
  /** Correlativo y legible por WhatsApp, por ejemplo Z-0042. */
  numero: textoCorto,
  estado: estadoPedido,
  medioPago,
  comprador: compradorPedido,
  envio: envioPedido,
  lineas: z.array(lineaPedido).min(1),

  subtotal: centavos,
  descuentos: z.array(descuentoAplicado),
  costoEnvio: centavos,
  total: centavos,

  // Los dos relojes. `null` es "sin reloj" (pedido firme, o reserva ya soltada).
  // Van explícitos en `null` y no ausentes: así la consulta de `vencerPedidos`
  // por rango no los encuentra, y el documento dice qué pasó.
  venceEn: instante.nullable(),
  reservaVenceEn: instante.nullable(),
  /** `true` mientras el pedido retiene stock y cupón. Es la guarda contra liberar o apartar dos veces. */
  reservaActiva: z.boolean(),

  /** Frena `en_produccion` y `listo` hasta que un admin lo limpie con motivo. */
  requiereRevision: z.boolean(),
  motivoRevision: textoCorto.optional(),

  /** Sólo con la preventa prendida y unidades `aImprimir`. Sin preventa, lo que se imprime no tiene fecha prometida. */
  fechaPrometida: instante.optional(),
  /** De acá corre el plazo de arrepentimiento. */
  entregadoEn: instante.optional(),
  /** Transferencia: lo carga el admin al confirmar. */
  montoRecibido: centavos.optional(),
  arrepentimiento: z.object({ solicitadoEn: instante }).optional(),
  devolucion: devolucion.optional(),

  seguimientoHash: hashSeguimiento,
  creadoEn: instante,
  actualizadoEn: instante,
});
export type Pedido = z.infer<typeof pedido>;

/**
 * `pedidos/{id}/transiciones/{id}`: el historial. `de` es `null` cuando el
 * pedido nace. Un evento sin cambio de estado (soltar la pre-reserva, pedir el
 * arrepentimiento) lleva el mismo estado en `de` y `a`.
 */
export const transicion = z.object({
  de: estadoPedido.nullable(),
  a: estadoPedido,
  /** El `uid` del admin, o `sistema` / `comprador` cuando no hay un admin. */
  quien: textoCorto,
  cuando: instante,
  motivo: textoCorto.optional(),
});
export type Transicion = z.infer<typeof transicion>;
