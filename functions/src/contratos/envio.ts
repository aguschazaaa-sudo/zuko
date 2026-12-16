// GENERADO desde packages/contratos/src/envio.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// El envío: lo que manda quien compra, y lo que el pedido guarda para poder
// despachar (ADR 021, sección 6; spec `pedidos`, "El pedido guarda lo necesario
// para despachar").
//
// Dos formas distintas a propósito:
//  - EnvioSolicitud: lo que dice el navegador. NO lleva costo: el costo sale de
//    un Cotizador en el servidor y lo que diga el navegador se ignora.
//  - EnvioPedido: lo que queda guardado, con el costo y con qué se cotizó.

import { z } from "zod";
import { centavos, instante, textoCorto } from "./comun.js";

export const modoEnvio = z.enum(["sucursal", "domicilio", "a_convenir"]);
export type ModoEnvio = z.infer<typeof modoEnvio>;

/** El correo que despacha. Empieza Correo Argentino (ADR 021, sección 9); Andreani se suma después. */
export const correo = z.enum(["andreani", "correo_argentino"]);
export type Correo = z.infer<typeof correo>;

/** A domicilio: lo que pide el correo para entregar. */
export const direccion = z.strictObject({
  calle: textoCorto,
  numero: textoCorto,
  piso: textoCorto.optional(),
  localidad: textoCorto,
  provincia: textoCorto,
  // Sin formato fijo: el CPA viejo (B1636) y el de cuatro dígitos conviven.
  cp: z.string().trim().min(4).max(10),
  referencia: textoCorto.optional(),
});
export type Direccion = z.infer<typeof direccion>;

/**
 * El punto de retiro, copiado ENTERO (ADR 021, sección 6): si mañana la
 * sucursal cierra, el pedido sigue diciendo a dónde iba.
 */
export const puntoRetiro = z.strictObject({
  tipo: z.enum(["sucursal", "hop"]),
  id: textoCorto,
  nombre: textoCorto,
  direccion: textoCorto,
  horario: textoCorto,
});
export type PuntoRetiro = z.infer<typeof puntoRetiro>;

/**
 * Lo que manda el navegador. Una unión por `modo`, así que cada modo pide lo
 * suyo y rechaza lo que no le corresponde:
 *  - domicilio: la dirección; nada de punto de retiro.
 *  - sucursal: el punto de retiro; nada de dirección.
 *  - a_convenir: nada obligatorio (se arregla por WhatsApp). La dirección puede
 *    venir, para saber a dónde.
 *
 * TODO(dato): cuando entre el cotizador real (ADR 021), `crearPedido` tiene que
 * contrastar `puntoRetiro` con la lista guardada y quedarse con ésa; hasta
 * entonces se copia lo que manda el navegador (son datos de destino, no plata).
 */
export const envioSolicitud = z.discriminatedUnion("modo", [
  z.strictObject({
    modo: z.literal("domicilio"),
    correo: correo.optional(),
    direccion,
  }),
  z.strictObject({
    modo: z.literal("sucursal"),
    correo: correo.optional(),
    puntoRetiro,
  }),
  z.strictObject({
    modo: z.literal("a_convenir"),
    correo: correo.optional(),
    direccion: direccion.optional(),
  }),
]);
export type EnvioSolicitud = z.infer<typeof envioSolicitud>;

/**
 * Con qué se calculó el costo: si un costo sale raro, se sabe con qué tabla.
 * `fuente` y `version` siempre; el resto lo trae sólo el cotizador real (el
 * falso de los tests y el "a convenir" no tienen zona ni caja).
 */
export const cotizacion = z.strictObject({
  fuente: textoCorto,
  version: textoCorto,
  zona: textoCorto.optional(),
  alejado: z.boolean().optional(),
  caja: textoCorto.optional(),
  escalonKg: z.number().gt(0).optional(),
  valorDeclarado: centavos.optional(),
});
export type Cotizacion = z.infer<typeof cotizacion>;

/** Lo carga el admin al despachar. `costoReal` dice si la tabla cobra bien (ADR 021, sección 6). */
export const despacho = z.strictObject({
  seguimiento: textoCorto.optional(),
  costoReal: centavos.optional(),
  fecha: instante,
});
export type Despacho = z.infer<typeof despacho>;

/** El envío tal como queda en el pedido. */
export const envioPedido = z.object({
  modo: modoEnvio,
  correo: correo.optional(),
  direccion: direccion.optional(),
  puntoRetiro: puntoRetiro.optional(),
  costo: centavos,
  cotizacion,
  despacho: despacho.optional(),
});
export type EnvioPedido = z.infer<typeof envioPedido>;
