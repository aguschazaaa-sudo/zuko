// GENERADO desde packages/contratos/src/config.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// Los documentos de configuración que lee el servidor: `config/tienda` y los
// cupones (spec `pedidos`; ADR 011, sección 8).
//
// NINGÚN valor de negocio vive acá. Los plazos, el descuento por medio de pago
// y los días de arrepentimiento los carga Agus en `config/tienda`; el esquema
// sólo dice qué forma tienen. Un dato que falta es `undefined`, y el dominio
// decide qué hacer: sin plazos de un medio, `crearPedido` lo rechaza (falla
// cerrado); sin `arrepentimientoDias`, el arrepentimiento se deja pedir.

import { z } from "zod";
import { conteo, descuento, instante } from "./comun.js";

const minutos = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);

/**
 * Los dos relojes de un pedido (ADR 011, sección 2):
 *  - `reservaMinutos`: cuánto retiene el stock.
 *  - `pedidoMinutos`: cuánto tarda en caerse el pedido.
 * En una transferencia son iguales (la reserva dura lo que el pedido); en
 * Mercado Pago la reserva dura mucho menos. La reserva nunca dura más que el pedido.
 */
export const plazoDePago = z
  .strictObject({ reservaMinutos: minutos, pedidoMinutos: minutos })
  .refine((p) => p.reservaMinutos <= p.pedidoMinutos, "La reserva no puede durar más que el pedido");
export type PlazoDePago = z.infer<typeof plazoDePago>;

/** Qué medio tiene sus plazos cargados. El que falta se rechaza al crear el pedido. */
export const plazos = z.strictObject({
  transferencia: plazoDePago.optional(),
  mercadopago: plazoDePago.optional(),
});
export type Plazos = z.infer<typeof plazos>;

/** Preventa: la prende un admin, con fecha, cuando la cola de impresión se llena. */
export const preventa = z
  .strictObject({
    activa: z.boolean(),
    fechaEntrega: instante.nullable(),
  })
  .refine((p) => !p.activa || p.fechaEntrega !== null, "Una preventa prendida necesita su fecha de entrega");
export type Preventa = z.infer<typeof preventa>;

/** El documento `config/tienda`. Sólo lo lee un admin y lo escribe una function. */
export const configTienda = z.object({
  plazos,
  // TODO(dato): cuántos días de la ley. Sin cargar, el arrepentimiento se acepta igual.
  arrepentimientoDias: z.number().int().min(0).optional(),
  preventa,
  // TODO(dato): qué medio, cuánto y cómo (ADR 011, N5). Sin cargar, no hay descuento.
  descuentoMedioPago: z
    .strictObject({
      transferencia: descuento.optional(),
      mercadopago: descuento.optional(),
    })
    .optional(),
});
export type ConfigTienda = z.infer<typeof configTienda>;

/**
 * `cupones/{codigo}`: sólo admin. Un uso se aparta al crear el pedido y se
 * libera con la reserva (spec `pedidos`, "Un cupón se aparta como el stock").
 */
export const cupon = z.object({
  descuento,
  activo: z.boolean(),
  desde: instante.optional(),
  hasta: instante.optional(),
  /** Sin tope: un cupón de usos ilimitados. */
  usosMaximos: conteo.optional(),
  usosReservados: conteo,
});
export type Cupon = z.infer<typeof cupon>;
