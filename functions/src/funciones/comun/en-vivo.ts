// Preguntarle a Andreani en el momento, cuando un cliente cotiza (ADR 021, tercera
// enmienda del 2026-12-30). Son unos 8 segundos: un trabajo de Cloud Build que hace las
// consultas juntas y devuelve las respuestas en su salida. No instala ni escribe nada.
//
// Si no contesta a tiempo, o nos bloquea, devuelve undefined y se cotiza con la tabla.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import type {PrecioMedido} from "../../dominio/index.js";
import {BASE, FRASE_DE_BLOQUEO, cuerpoDePrecio, leerExistencia, leerPrecios} from "./andreani.js";
import {lanzarTrabajo, verTrabajo, type Trabajo} from "./cloud-build.js";

const DIA = 24 * 60 * 60 * 1000;
/** Lo que se le hace esperar a quien cotiza. Medido: 7,5 s. */
const ESPERA_MS = 25_000;
const CADA_MS = 700;
/** La salida de un trabajo entra en 4 KB: cada respuesta se recorta. */
const TOPE_POR_RESPUESTA = 400;

export interface Pregunta {
  origen: string;
  /** El de quien cotiza. */
  cp: string;
  /** Los de las sucursales que se le ofrecen. */
  sucursales: readonly string[];
  escalonKg: number;
}

export interface RespuestaEnVivo {
  /** false: Andreani no conoce ese código postal. undefined: no lo supo decir. */
  existe: boolean | undefined;
  precios: Map<string, PrecioMedido>;
}

const CP = /^[1-9][0-9]{3}$/;

/**
 * El trabajo. Cada consulta deja una línea: "E código bloqueo cuerpo" (¿existe?) o "P cp
 * código bloqueo cuerpo" (precio). `bloqueo`: cuántas veces aparece la frase del
 * cortafuegos en la página entera, que después se recorta. Los códigos postales van
 * adentro de un script: sólo cuatro números.
 */
export function trabajoEnVivo({origen, cp, sucursales, escalonKg}: Pregunta): Trabajo {
  const destinos = [...new Set([cp, ...sucursales])];
  if (![origen, ...destinos].every((codigo) => CP.test(codigo))) throw new Error("Un código postal no son cuatro números");
  const pedir = (nombre: string, etiqueta: string, resto: string) =>
    `(c=$(curl -s -m 12 -o /tmp/${nombre} -w '%{http_code}' ${resto}); ` +
    `b=$(grep -ciE '${FRASE_DE_BLOQUEO}' /tmp/${nombre}); ` +
    `echo "${etiqueta} $c $b $(head -c ${TOPE_POR_RESPUESTA} /tmp/${nombre} | tr -d '\\n')" > /tmp/${nombre}.linea) &`;
  const script = [
    pedir("existe", "E", `'${BASE}/locations?search=${cp}'`),
    ...destinos.map((destino) =>
      pedir(
        destino,
        `P ${destino}`,
        `-X POST '${BASE}/prices' -H 'Content-Type: application/json' -d '${JSON.stringify(cuerpoDePrecio(origen, destino, escalonKg))}'`,
      ),
    ),
    "wait",
    "cat /tmp/*.linea > $BUILDER_OUTPUT/output",
  ].join("\n");
  return {
    // Una imagen que las máquinas de Cloud Build ya tienen: con otra, tarda el doble.
    steps: [{name: "gcr.io/cloud-builders/curl", entrypoint: "bash", args: ["-c", script.replaceAll("$", "$$$$")]}],
    timeout: "60s",
    options: {logging: "CLOUD_LOGGING_ONLY"},
    tags: ["cotizar-en-vivo"],
  };
}

function leerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

/** "bloqueado": alguna respuesta es la página del cortafuegos, o un 401, 403 o 429. */
export function leerSalida(salida: string, cp: string): RespuestaEnVivo | "bloqueado" {
  const respuesta: RespuestaEnVivo = {existe: undefined, precios: new Map()};
  for (const linea of salida.split("\n")) {
    const partes = /^(?:E|P (\d{4})) (\d{3}) (\d*) (.*)$/.exec(linea);
    if (partes === null) continue;
    const [, destino, codigo, bloqueo, cuerpo] = partes as unknown as [string, string | undefined, string, string, string];
    if (["401", "403", "429"].includes(codigo) || (codigo !== "200" && Number(bloqueo) > 0)) return "bloqueado";
    if (codigo !== "200") continue;
    if (destino === undefined) {
      // Una lista larga llega cortada y no es JSON: ahí alcanza con ver el código escrito.
      respuesta.existe = leerExistencia(leerJson(cuerpo), cp) ?? (cuerpo.includes(`"codigoPostal":"${cp}"`) ? true : undefined);
    } else {
      const leido = leerPrecios(leerJson(cuerpo));
      if (leido !== undefined) respuesta.precios.set(destino, leido);
    }
  }
  return respuesta;
}

/** Lo que se cambia en los tests. */
export interface Medios {
  lanzar: typeof lanzarTrabajo;
  ver: typeof verTrabajo;
  ahoraMs: () => number;
  dormir: (ms: number) => Promise<unknown>;
}
const REALES: Medios = {
  lanzar: lanzarTrabajo,
  ver: verTrabajo,
  ahoraMs: Date.now,
  dormir: (ms) => new Promise((listo) => setTimeout(listo, ms)),
};

export async function preguntarEnVivo(
  db: Firestore,
  pregunta: Pregunta,
  {lanzar, ver, ahoraMs, dormir}: Medios = REALES,
): Promise<RespuestaEnVivo | undefined> {
  const inicio = ahoraMs();
  const refBarrido = db.collection("envios").doc("barrido");
  try {
    // La misma pausa que respeta la actualización: si nos frenaron, por un día no se insiste.
    const pausa: unknown = (await refBarrido.get()).get("pausadoHasta");
    if (pausa instanceof Timestamp && pausa.toMillis() > inicio) return undefined;

    const id = await lanzar(trabajoEnVivo(pregunta));
    while (ahoraMs() - inicio < ESPERA_MS) {
      await dormir(CADA_MS);
      const {status, results} = await ver(id);
      if (status === "QUEUED" || status === "PENDING" || status === "WORKING") continue;
      const salida = Buffer.from(results?.buildStepOutputs?.[0] ?? "", "base64").toString("utf8");
      const leida = leerSalida(salida, pregunta.cp);
      if (leida === "bloqueado") {
        logger.error("Andreani nos bloqueó: por un día se cotiza con la tabla");
        await refBarrido.set({pausadoHasta: Timestamp.fromMillis(ahoraMs() + DIA)}, {merge: true});
        return undefined;
      }
      if (leida.precios.size === 0) logger.warn("Andreani en vivo: sin precios", {status});
      return leida;
    }
    logger.warn("Andreani en vivo: no contestó a tiempo");
  } catch (error) {
    logger.error("Andreani en vivo: no se pudo preguntar", {motivo: error instanceof Error ? error.message : "desconocido"});
  }
  return undefined;
}
