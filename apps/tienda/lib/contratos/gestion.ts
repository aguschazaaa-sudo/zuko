// GENERADO desde packages/contratos/src/gestion.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// Las llamadas que la gestión le hace a las functions de admin (spec
// `acceso-y-reglas`, `catalogo-y-stock` y `vida-del-pedido`). `guardarProducto`
// tiene su esquema en catalogo.ts (`productoEntrada`).
//
// Todas son objetos estrictos: un campo que no está acá se rechaza. En
// particular, ninguna acepta `stock` por otra puerta que `ajustarStock`.

import { z } from "zod";
import { centavos, conteo, fechaIso, idDocumento, precioCentavos, textoCorto } from "./comun.ts";
import { estadoPedido } from "./pedido.ts";

// --- ajustarStock ------------------------------------------------------------

/**
 * Sumar (cargar unidades recién impresas) o restar unidades de una variante.
 * `delta` es entero y distinto de cero; que no deje el stock negativo lo
 * decide la function, dentro de la transacción.
 */
export const ajusteStock = z.strictObject({
  productoId: idDocumento,
  varianteId: idDocumento,
  delta: z
    .number()
    .int()
    .min(-Number.MAX_SAFE_INTEGER)
    .max(Number.MAX_SAFE_INTEGER)
    .refine((d) => d !== 0, "El ajuste no puede ser cero"),
  motivo: textoCorto.optional(),
});
export type AjusteStock = z.infer<typeof ajusteStock>;

export const respuestaAjusteStock = z.strictObject({ stock: conteo });
export type RespuestaAjusteStock = z.infer<typeof respuestaAjusteStock>;

// --- cambiarEstado -----------------------------------------------------------

/**
 * Las acciones de un admin sobre un pedido. Cada una es un movimiento que
 * pide datos propios; QUÉ transición hace (y si es válida desde el estado en
 * que está el pedido) lo decide la tabla del dominio en functions/, no esta
 * lista. Una acción que no vale desde el estado actual se rechaza ahí.
 *
 *  - confirmar_transferencia: `esperando_pago` o `comprobante_recibido` → `pagado`, con el monto recibido.
 *  - pago_tardio: `vencido` o `cancelado` → `pagado`, con el monto recibido (desde `cancelado` queda en revisión).
 *  - rechazar_comprobante: `comprobante_recibido` → `esperando_pago`.
 *  - cancelar: a `cancelado`, con motivo; también desde `devuelto` (no suma stock).
 *  - limpiar_revision: baja `requiereRevision`, con motivo; no cambia el estado.
 *  - iniciar_produccion: `pagado` → `en_produccion`.
 *  - marcar_listo: `pagado` o `en_produccion` → `listo`.
 *  - marcar_enviado: `listo` → `enviado`, o `devuelto` → `enviado` (otro código de seguimiento).
 *  - marcar_entregado: `enviado` → `entregado`; guarda `entregadoEn`.
 *  - marcar_devuelto: `enviado` → `devuelto`, con motivo. No toca el stock.
 *  - registrar_devolucion_dinero: anota la devolución de la plata (a mano, fuera del sistema); no cambia el estado.
 */
const pedidoYMotivo = { pedidoId: idDocumento, motivo: textoCorto.optional() };
const motivoObligatorio = { pedidoId: idDocumento, motivo: textoCorto };

export const cambioDeEstado = z.discriminatedUnion("accion", [
  z.strictObject({
    accion: z.literal("confirmar_transferencia"),
    ...pedidoYMotivo,
    // El monto que de verdad entró; la function lo compara con el total.
    montoRecibido: centavos,
  }),
  z.strictObject({ accion: z.literal("pago_tardio"), ...pedidoYMotivo, montoRecibido: centavos }),
  z.strictObject({ accion: z.literal("rechazar_comprobante"), ...motivoObligatorio }),
  z.strictObject({ accion: z.literal("cancelar"), ...motivoObligatorio }),
  z.strictObject({ accion: z.literal("limpiar_revision"), ...motivoObligatorio }),
  z.strictObject({ accion: z.literal("iniciar_produccion"), ...pedidoYMotivo }),
  z.strictObject({ accion: z.literal("marcar_listo"), ...pedidoYMotivo }),
  z.strictObject({
    accion: z.literal("marcar_enviado"),
    ...pedidoYMotivo,
    /** El código del correo, si hay (ADR 021, sección 6). */
    seguimiento: textoCorto.optional(),
    /** Lo que cobró el correo al despachar: dice si la tabla cobra bien. */
    costoReal: centavos.optional(),
  }),
  z.strictObject({ accion: z.literal("marcar_entregado"), ...pedidoYMotivo }),
  z.strictObject({ accion: z.literal("marcar_devuelto"), ...motivoObligatorio }),
  z.strictObject({
    accion: z.literal("registrar_devolucion_dinero"),
    ...pedidoYMotivo,
    monto: precioCentavos,
    medio: textoCorto,
    fecha: fechaIso,
  }),
]);
export type CambioDeEstado = z.infer<typeof cambioDeEstado>;

/** El pedido después del cambio. */
export const respuestaCambioDeEstado = z.strictObject({
  estado: estadoPedido,
  requiereRevision: z.boolean(),
});
export type RespuestaCambioDeEstado = z.infer<typeof respuestaCambioDeEstado>;
