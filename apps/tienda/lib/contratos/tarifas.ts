// GENERADO desde packages/contratos/src/tarifas.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// La tabla de envíos de Andreani y la llamada que muestra el precio (ADR 021 y su
// enmienda del 2026-12-30).
//
//  - `config/envios`            lo carga Agus: desde dónde se despacha y en qué cajas.
//  - `envios/andreani`          la tabla de precios. La escribe sólo `actualizarAndreani`.
//  - `envios/andreani/cps/{cp}` qué tarifa le toca a cada código postal. Ídem.
//  - `envios/barrido`           por dónde va la averiguación de códigos postales. Ídem.
//
// Ningún precio, medida ni origen vive en este archivo: el repo es público.

import { z } from "zod";
import { cantidadPositiva, centavos, fechaIso, instante, textoCorto } from "./comun.ts";
import { correo } from "./envio.ts";
import { lineaSolicitud, MAXIMO_LINEAS_POR_PEDIDO } from "./solicitud.ts";

/** Un código postal de cuatro números, ya sin las letras del formato nuevo. */
export const cpCorto = z.string().regex(/^[1-9][0-9]{3}$/, "El código postal son cuatro números");

// --- config/envios -------------------------------------------------------------

const medidasCaja = z.strictObject({
  largo: cantidadPositiva,
  ancho: cantidadPositiva,
  alto: cantidadPositiva,
});

/** Una caja que de verdad se usa. El correo mide la de afuera; las piezas entran en la de adentro. */
export const cajaEnvio = z.strictObject({
  nombre: textoCorto,
  afueraMm: medidasCaja,
  adentroMm: medidasCaja,
  /** La caja vacía, con el relleno. */
  pesoVacioGramos: cantidadPositiva,
  /** Sumar volúmenes no alcanza: dos piezas pueden entrar por separado y no juntas. */
  maximoPiezas: cantidadPositiva,
});
export type CajaEnvio = z.infer<typeof cajaEnvio>;

// TODO(dato): todo este documento lo carga Agus (ADR 021, "Abierto"). Sin él no se
// consulta a Andreani ni se cotiza nada.
export const configEnvios = z.object({
  correosActivos: z.array(correo),
  cpOrigen: cpCorto,
  /** Las cajas compradas. Sin ninguna, el paquete se estima con las medidas de las figuras. */
  cajas: z.array(cajaEnvio).default([]),
  /** Con qué se estima mientras no haya cajas. Sin cargar, los valores de dominio/andreani.ts. */
  embalajeEstimado: z
    .strictObject({
      /** De cada lado de cada figura. */
      rellenoMm: cantidadPositiva,
      /** Cartón, relleno y cinta, por paquete. */
      pesoGramos: cantidadPositiva,
    })
    .optional(),
  /** Se suma al precio de Andreani. Sin cargar, cero. */
  margenPorcentaje: z.number().gt(0).max(100).optional(),
  /** Cuánto puede moverse un precio de un día al otro sin que lo mire una persona. Sin cargar, 30. */
  saltoMaximoPorcentaje: z.number().gt(0).max(1000).optional(),
});
export type ConfigEnvios = z.infer<typeof configEnvios>;

// --- envios/andreani -----------------------------------------------------------

/** Sin precio a sucursal es un dato (`null`); a domicilio hay siempre. */
export const precioEscalon = z.strictObject({
  sucursal: centavos.nullable(),
  domicilio: centavos,
});
export type PrecioEscalon = z.infer<typeof precioEscalon>;

/** Los precios de una zona, por "hasta cuántos kilos" ("1", "2", "3", "5"...). */
export const tarifaZona = z.record(z.string(), precioEscalon);
export type TarifaZona = z.infer<typeof tarifaZona>;

export const tablaAndreani = z.object({
  /** Con qué averiguación de códigos postales va: si no coincide con la del código, no se cotiza. */
  mapa: textoCorto,
  cpOrigen: cpCorto,
  medidoEn: instante,
  valorDeclarado: centavos,
  tarifas: z.record(z.string(), tarifaZona),
  /** Qué zona dio cada ciudad de control. Si un día cambia, la tabla nueva no entra. */
  controles: z.record(cpCorto, textoCorto),
});
export type TablaAndreani = z.infer<typeof tablaAndreani>;

/** Un código postal puede tener una tarifa a sucursal y otra a domicilio. */
export const zonaDeCp = z.object({
  mapa: textoCorto,
  zonaSucursal: textoCorto.nullable(),
  zonaDomicilio: textoCorto,
  /** Paga un recargo a domicilio. */
  alejado: z.boolean(),
  medidoEn: instante,
});
export type ZonaDeCp = z.infer<typeof zonaDeCp>;

export const barridoAndreani = z.object({
  mapa: textoCorto,
  /** El próximo código postal a preguntar. */
  siguiente: z.number().int(),
  terminadoEn: instante.nullable(),
  /** Los que Andreani cotiza con un precio que la tabla no explica: no se venden hasta mirarlos. */
  sinExplicar: z.array(cpCorto),
  /** Andreani nos frenó: hasta esa hora no se le pregunta nada. */
  pausadoHasta: instante.nullable(),
});
export type BarridoAndreani = z.infer<typeof barridoAndreani>;

// --- cotizarEnvio --------------------------------------------------------------

/** El navegador manda qué lleva y a qué código postal. Nada más: ni nombre ni dirección. */
export const solicitudCotizarEnvio = z.strictObject({
  lineas: z.array(lineaSolicitud).min(1).max(MAXIMO_LINEAS_POR_PEDIDO),
  cp: z.string().trim().min(4).max(10),
});
export type SolicitudCotizarEnvio = z.infer<typeof solicitudCotizarEnvio>;

export const opcionEnvio = z.strictObject({
  // A sucursal se suma cuando se pueda elegir en cuál (ADR 021, sección 4).
  modo: z.literal("domicilio"),
  correo,
  /** Para mostrar. El que se cobra lo vuelve a calcular `crearPedido`. */
  costo: centavos,
});
export type OpcionEnvio = z.infer<typeof opcionEnvio>;

export const respuestaCotizarEnvio = z.strictObject({
  opciones: z.array(opcionEnvio),
  /** Si no hay opciones, por qué: para que la pantalla lo diga. */
  motivo: textoCorto.optional(),
  /** De cuándo son los precios. */
  preciosDel: fechaIso.optional(),
});
export type RespuestaCotizarEnvio = z.infer<typeof respuestaCotizarEnvio>;
