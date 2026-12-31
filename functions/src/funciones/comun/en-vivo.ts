// Preguntarle a Andreani en el momento, cuando un cliente cotiza (ADR 021, tercera y cuarta
// enmiendas): si el código existe, cuánto sale a domicilio, qué puntos de retiro hay cerca
// y cuánto sale cada uno. Es un trabajo de Cloud Build de unos segundos, que no instala
// nada: el programa está en consulta-en-vivo.ts, y contesta por la salida del trabajo.
//
// Si no contesta a tiempo, o nos bloquea, devuelve undefined y se cotiza con la tabla.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {z} from "zod";
import {cpCorto, puntoRetiro, type PuntoRetiro} from "../../contratos/index.js";
import {DISTANCIA_MAXIMA_KM, MAXIMO_PUNTOS, type PrecioMedido} from "../../dominio/index.js";
import {FRASE_DE_BLOQUEO, SITIO, cuerpoDePrecio, leerPrecios} from "./andreani.js";
import {lanzarTrabajo, verTrabajo, type Trabajo} from "./cloud-build.js";
import {CONSULTA_EN_VIVO} from "./consulta-en-vivo.js";

const DIA = 24 * 60 * 60 * 1000;
/** Lo que se le hace esperar a quien cotiza. Lo normal es menos de la mitad. */
const ESPERA_MS = 30_000;
const CADA_MS = 700;
const GEOREF = "https://apis.datos.gob.ar/georef/api";

export interface Pregunta {
  origen: string;
  /** El de quien cotiza. */
  cp: string;
  escalonKg: number;
  /** El código postal de cada sucursal propia, por su id. La lista en vivo no lo trae. */
  propias: Readonly<Record<string, string>>;
  /** Dónde queda el código, si el mapa no conoce sus localidades: [lat, lng]. */
  respaldo: readonly [number, number] | null;
}

export interface PuntoEnVivo {
  punto: PuntoRetiro;
  cp: string;
  /** null: Andreani no contestó el precio de ese código. */
  costo: number | null;
}

export interface RespuestaEnVivo {
  /** false: Andreani no conoce ese código postal. null: no lo supo decir. */
  existe: boolean | null;
  domicilio: number | null;
  /** Los que entregan cerca, del más cercano al más lejano. null: no se pudo averiguar. */
  puntos: PuntoEnVivo[] | null;
}

/** De dónde sale cada cosa. Los tests lo apuntan a un Andreani de mentira. */
export const FUENTES = {andreani: SITIO, georef: GEOREF};

/** Lo que recibe el programa. Va como dato, nunca adentro del código. */
export const datosDe = ({origen, cp, escalonKg, propias, respaldo}: Pregunta, fuentes = FUENTES) => ({
  ...fuentes,
  cp: cpCorto.parse(cp),
  propias,
  respaldo,
  cuerpo: cuerpoDePrecio(origen, cp, escalonKg),
  fraseDeBloqueo: FRASE_DE_BLOQUEO,
  km: DISTANCIA_MAXIMA_KM,
  maximo: MAXIMO_PUNTOS,
});

export function trabajoEnVivo(pregunta: Pregunta): Trabajo {
  return {
    // Una imagen que las máquinas de Cloud Build ya tienen, con Python: otra tarda el doble.
    steps: [
      {
        name: "gcr.io/cloud-builders/gcloud",
        entrypoint: "python3",
        args: ["-c", CONSULTA_EN_VIVO],
        env: [`PREGUNTA=${JSON.stringify(datosDe(pregunta))}`],
      },
    ],
    timeout: "60s",
    options: {logging: "CLOUD_LOGGING_ONLY"},
    tags: ["cotizar-en-vivo"],
  };
}

const esquemaSalida = z.object({
  bloqueado: z.boolean(),
  existe: z.boolean().nullable(),
  casa: z.unknown(),
  puntos: z.array(z.unknown()).nullable(),
});
const esquemaPunto = z.object({...puntoRetiro.shape, cp: cpCorto, precio: z.unknown()});

/** "bloqueado": alguna respuesta es la del cortafuegos. undefined: no se entiende. */
export function leerSalida(salida: string): RespuestaEnVivo | "bloqueado" | undefined {
  let crudo: unknown;
  try {
    crudo = JSON.parse(salida);
  } catch {
    return undefined;
  }
  const analisis = esquemaSalida.safeParse(crudo);
  if (!analisis.success) return undefined;
  const {bloqueado, existe, casa, puntos} = analisis.data;
  if (bloqueado) return "bloqueado";
  const precio = (cuerpo: unknown, modo: keyof PrecioMedido) => leerPrecios(cuerpo)?.[modo] ?? null;
  return {
    existe,
    domicilio: precio(casa, "domicilio"),
    // Un punto mal cargado se saltea: no puede tirar toda la cotización.
    puntos:
      puntos?.flatMap((cruda) => {
        const leido = esquemaPunto.safeParse(cruda);
        if (!leido.success) return [];
        const {cp, precio: cuerpo, ...punto} = leido.data;
        return [{punto, cp, costo: precio(cuerpo, "sucursal")}];
      }) ?? null,
  };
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
      const leida = leerSalida(salida);
      if (leida === "bloqueado") {
        logger.error("Andreani nos bloqueó: por un día se cotiza con la tabla");
        await refBarrido.set({pausadoHasta: Timestamp.fromMillis(ahoraMs() + DIA)}, {merge: true});
        return undefined;
      }
      if (leida === undefined) logger.error("Andreani en vivo: la salida no se entiende", {status, largo: salida.length});
      return leida;
    }
    logger.warn("Andreani en vivo: no contestó a tiempo");
  } catch (error) {
    logger.error("Andreani en vivo: no se pudo preguntar", {motivo: error instanceof Error ? error.message : "desconocido"});
  }
  return undefined;
}
