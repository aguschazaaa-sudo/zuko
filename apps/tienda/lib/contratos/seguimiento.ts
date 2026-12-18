// GENERADO desde packages/contratos/src/seguimiento.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// El seguimiento sin cuenta y el arrepentimiento (spec `seguimiento-y-arrepentimiento`).
//
// LO QUE SE VE ACÁ ES LO ÚNICO QUE SALE DEL PEDIDO HACIA UN NAVEGADOR SIN
// CUENTA. La respuesta es una lista blanca: número, estado, líneas, fechas,
// `fechaPrometida` y el código del correo. No hay campo para el nombre, el mail,
// el WhatsApp, el DNI ni la dirección, y el objeto es estricto: agregar uno
// obliga a tocar este archivo (y que lo vea quien revise el diff). Los tipos de
// TypeScript lo hacen imposible por construcción: no existe `respuesta.email`.
//
// Las fechas viajan como texto ISO (es una llamada, no un documento).

import { z } from "zod";
import { conteo, fechaIso, textoCorto, tipoProducto } from "./comun.ts";
import { estadoPedido } from "./pedido.ts";

/**
 * El token del link. Sin formato fijo a propósito: un token con un carácter
 * cambiado o inventado tiene que llegar a la function y dar la MISMA respuesta
 * que uno inventado; si el esquema rechazara los "mal formados", se podría
 * distinguir. Sólo se acota el largo.
 */
export const tokenSeguimiento = z.string().min(1).max(256);

export const solicitudSeguimiento = z.strictObject({ token: tokenSeguimiento });
export type SolicitudSeguimiento = z.infer<typeof solicitudSeguimiento>;

/** Una línea vista desde afuera: sin precios ni ids internos. Qué parte se imprime sí se dice. */
export const lineaSeguimiento = z.strictObject({
  nombre: textoCorto,
  tipo: tipoProducto,
  cantidad: z.number().int().min(1),
  deStock: conteo,
  aImprimir: conteo,
});
export type LineaSeguimiento = z.infer<typeof lineaSeguimiento>;

export const pedidoSeguimiento = z.strictObject({
  numero: textoCorto,
  estado: estadoPedido,
  lineas: z.array(lineaSeguimiento),
  fechas: z.strictObject({
    creadoEn: fechaIso,
    entregadoEn: fechaIso.optional(),
    // La página lo necesita para no ofrecer el botón de nuevo.
    arrepentimientoSolicitadoEn: fechaIso.optional(),
  }),
  /** Sólo con preventa prendida y unidades a imprimir. */
  fechaPrometida: fechaIso.optional(),
  /** El código de seguimiento del correo (`despacho.seguimiento`), cuando el pedido ya salió. */
  codigoCorreo: textoCorto.optional(),
});
export type PedidoSeguimiento = z.infer<typeof pedidoSeguimiento>;

/**
 * Un token que no existe y uno que existe pero con un carácter cambiado dan
 * EXACTAMENTE `{ encontrado: false }`: no se puede averiguar si un pedido existe.
 */
export const respuestaSeguimiento = z.discriminatedUnion("encontrado", [
  z.strictObject({ encontrado: z.literal(true), pedido: pedidoSeguimiento }),
  z.strictObject({ encontrado: z.literal(false) }),
]);
export type RespuestaSeguimiento = z.infer<typeof respuestaSeguimiento>;

/** `solicitarArrepentimiento` recibe lo mismo que el seguimiento: el token. */
export const solicitudArrepentimiento = solicitudSeguimiento;
export type SolicitudArrepentimiento = SolicitudSeguimiento;

/**
 * Qué pasó. Marcar no cancela nada ni cambia el estado: el pedido queda para
 * que un admin hable con quien compró.
 *  - `solicitado`: se marcó recién.
 *  - `ya_solicitado`: ya estaba marcado; apretarlo dos veces tiene un solo efecto.
 *  - `plazo_vencido`: pasaron `arrepentimientoDias` desde la entrega; no cambia nada.
 *  - `no_encontrado`: el token no existe (igual para uno inventado y uno alterado).
 */
export const respuestaArrepentimiento = z.strictObject({
  resultado: z.enum(["solicitado", "ya_solicitado", "plazo_vencido", "no_encontrado"]),
});
export type RespuestaArrepentimiento = z.infer<typeof respuestaArrepentimiento>;
