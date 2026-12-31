// La ÚNICA pieza que le pregunta algo a Andreani: su cotizador web público, sin
// cuenta ni clave (ADR 021). Viajan dos códigos postales y un peso; ningún dato de
// quien compra. La usa `actualizarAndreani`; la cotización en vivo (en-vivo.ts) manda lo
// mismo por otro camino. Una compra, nunca.
//
// OJO: que dé un precio NO prueba que el código postal exista. El 9999, que no existe,
// devuelve la tarifa B (medido el 2026-12-30). Por eso está `existeCp`.

import {VALOR_DECLARADO} from "../../dominio/index.js";
import type {PrecioMedido} from "../../dominio/index.js";

export const SITIO = "https://www.andreani.com/api";
const BASE = `${SITIO}/cotizador`;
/** Todas sus sucursales, con los códigos postales que atiende cada una. También pública. */
const SUCURSALES = "https://apis.andreani.com/v2/sucursales";
// Los identificadores de "paquetería" y "bulto" del formulario público.
const PAQUETERIA = "9c16612c-a916-48cf-9fbb-dbad2b097e9e";
const BULTO = "b1a076ac-5b7b-4b16-aec1-e0b90bae7c6c";
const TOPE_MS = 15_000;

/** Lo que puede salir mal. Quien llama corta en los dos casos. */
export type SinRespuesta =
  /** Nos frenaron: no se insiste. */
  | {tipo: "bloqueado"; estado: number}
  /** Caído, lento, o contestó algo que no se entiende. */
  | {tipo: "fallo"; detalle: string};

export type RespuestaPrecio = {tipo: "precio"; precio: PrecioMedido} | {tipo: "sin_precio"} | SinRespuesta;
export type RespuestaCp = {tipo: "cp"; existe: boolean} | SinRespuesta;

export interface Andreani {
  pedirPrecio(origen: string, destino: string, kg: number): Promise<RespuestaPrecio>;
  existeCp(cp: string): Promise<RespuestaCp>;
}

/** `[{type: "branch" | "home" | "today", price: 9242.14}]` → centavos. undefined: no tiene esa forma. */
export function leerPrecios(cuerpo: unknown): PrecioMedido | undefined {
  if (!Array.isArray(cuerpo)) return undefined;
  const medido: PrecioMedido = {sucursal: null, domicilio: null};
  for (const fila of cuerpo as unknown[]) {
    const {type, price} = (fila ?? {}) as {type?: unknown; price?: unknown};
    // "today" es la entrega en el día, que no se ofrece.
    if (type !== "branch" && type !== "home") continue;
    if (price === null || price === undefined) continue;
    if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return undefined;
    medido[type === "branch" ? "sucursal" : "domicilio"] = Math.round(price * 100);
  }
  return medido;
}

/** ¿Está ESE código en la lista? El buscador también devuelve los que sólo se parecen. */
export function leerExistencia(cuerpo: unknown, cp: string): boolean | undefined {
  if (!Array.isArray(cuerpo)) return undefined;
  return (cuerpo as unknown[]).some((fila) => (fila as {codigoPostal?: unknown} | null)?.codigoPostal === cp);
}

/**
 * Su cortafuegos contesta 500, como una caída, con una página que dice que no. Así le
 * contesta a la red de las Cloud Functions (ADR 021, segunda enmienda del 2026-12-30).
 */
export const FRASE_DE_BLOQUEO = "web page blocked|has been blocked";
export const esBloqueo = (pagina: string): boolean => new RegExp(FRASE_DE_BLOQUEO, "i").test(pagina);

type Consulta ={tipo: "json"; cuerpo: unknown} | {tipo: "rechazado"; estado: number} | SinRespuesta;

async function consultar(url: string, cuerpo?: unknown): Promise<Consulta> {
  try {
    const respuesta = await fetch(url, {
      signal: AbortSignal.timeout(TOPE_MS),
      ...(cuerpo === undefined
        ? {}
        : {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(cuerpo)}),
    });
    if ([401, 403, 429].includes(respuesta.status)) return {tipo: "bloqueado", estado: respuesta.status};
    if (respuesta.status >= 400 && respuesta.status < 500) return {tipo: "rechazado", estado: respuesta.status};
    if (!respuesta.ok) {
      return esBloqueo(await respuesta.text())
        ? {tipo: "bloqueado", estado: respuesta.status}
        : {tipo: "fallo", detalle: `HTTP ${respuesta.status}`};
    }
    return {tipo: "json", cuerpo: await respuesta.json()};
  } catch (error) {
    return {tipo: "fallo", detalle: error instanceof Error ? error.name : "desconocido"};
  }
}

const OTRA_FORMA: SinRespuesta = {tipo: "fallo", detalle: "respuesta con otra forma"};

/** Lo que se le manda para pedir un precio. También lo usa la cotización en vivo (en-vivo.ts). */
export const cuerpoDePrecio = (origen: string, destino: string, kg: number) => ({
  codigoPostalOrigen: origen,
  codigoPostalDestino: destino,
  tipoDeEnvioId: PAQUETERIA,
  bultos: [
    {
      itemId: BULTO,
      // Caja mínima y kilos justos: así manda el peso, y no se cae en su error de los
      // 2001 g, que devuelve el precio de 50 kg.
      altoCm: "5",
      anchoCm: "5",
      largoCm: "5",
      peso: String(kg * 1000),
      unidad: "grs",
      valorDeclarado: String(VALOR_DECLARADO / 100),
    },
  ],
});

/** La lista cruda; la lee dominio/sucursales.ts. */
export async function pedirSucursales(): Promise<{tipo: "lista"; cuerpo: unknown} | SinRespuesta> {
  const consulta = await consultar(SUCURSALES);
  if (consulta.tipo === "rechazado") return {tipo: "fallo", detalle: `HTTP ${consulta.estado}`};
  return consulta.tipo === "json" ? {tipo: "lista", cuerpo: consulta.cuerpo} : consulta;
}

export const andreaniReal: Andreani = {
  async pedirPrecio(origen, destino, kg) {
    const consulta = await consultar(`${BASE}/prices`, cuerpoDePrecio(origen, destino, kg));
    // Un destino que no acepta (el 0000) contesta 409.
    if (consulta.tipo === "rechazado") return {tipo: "sin_precio"};
    if (consulta.tipo !== "json") return consulta;
    const precio = leerPrecios(consulta.cuerpo);
    if (precio === undefined) return OTRA_FORMA;
    return precio.sucursal === null && precio.domicilio === null ? {tipo: "sin_precio"} : {tipo: "precio", precio};
  },

  async existeCp(cp) {
    const consulta = await consultar(`${BASE}/locations?search=${encodeURIComponent(cp)}`);
    // Acá un rechazo no dice que el código no exista: es que cambió la página.
    if (consulta.tipo === "rechazado") return {tipo: "fallo", detalle: `HTTP ${consulta.estado}`};
    if (consulta.tipo !== "json") return consulta;
    const existe = leerExistencia(consulta.cuerpo, cp);
    return existe === undefined ? OTRA_FORMA : {tipo: "cp", existe};
  },
};
