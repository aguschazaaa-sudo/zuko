// La cotización de un cliente dispara la actualización de precios (ADR 021, tercera
// enmienda del 2026-12-30). El cliente recibe su precio de la tabla, sin esperar; si la
// tabla tiene más de un día, se lanza la actualización y el que viene ya ve lo nuevo. Sin
// visitas no corre nada.
//
// La actualización corre en Cloud Build y no acá: Andreani bloquea la red de las functions.
// Usa el MISMO paquete con que se desplegó esta function: no hay otra copia del código.

import {applicationDefault} from "firebase-admin/app";
import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {REGION} from "./llamada.js";

const DIA = 24 * 60 * 60 * 1000;
const PROYECTO = "zuko-3d";
/** Donde Google guarda lo que se despliega. El número es el del proyecto (está en cd.yml). */
const PAQUETES = `gcf-v2-sources-327553320820-${REGION}`;
const TOPE_MS = 5_000;

/** Si la tabla es vieja, la actualiza. Nunca lanza: una cotización no falla por esto. */
export async function dispararSiEsVieja(
  db: Firestore,
  medidoEnMs: number,
  {ahoraMs, lanzar}: {ahoraMs: number; lanzar: () => Promise<void>},
): Promise<boolean> {
  if (ahoraMs - medidoEnMs < DIA) return false;
  try {
    // Una sola por día, aunque coticen mil a la vez: la transacción deja pasar a una.
    const ref = db.collection("envios").doc("disparo");
    const meToca = await db.runTransaction(async (tx) => {
      const ultimo: unknown = (await tx.get(ref)).get("lanzadoEn");
      if (ultimo instanceof Timestamp && ahoraMs - ultimo.toMillis() < DIA) return false;
      tx.set(ref, {lanzadoEn: Timestamp.fromMillis(ahoraMs)});
      return true;
    });
    if (!meToca) return false;
    await lanzar();
    logger.info("Andreani: una cotización disparó la actualización");
    return true;
  } catch (error) {
    logger.error("Andreani: no se pudo disparar la actualización", {
      motivo: error instanceof Error ? error.message : "desconocido",
    });
    return false;
  }
}

/** Lo que corre en Cloud Build. Escribe en Firestore con la cuenta del proyecto: sin claves. */
export const TRABAJO = {
  source: {storageSource: {bucket: PAQUETES, object: "cotizarEnvio/function-source.zip"}},
  steps: [
    {
      name: "node:24-slim",
      entrypoint: "bash",
      env: [`GOOGLE_CLOUD_PROJECT=${PROYECTO}`],
      args: ["-ec", "npm ci --omit=dev --no-audit --no-fund && node lib/envios/cli.js"],
    },
  ],
  timeout: "28800s",
  options: {logging: "CLOUD_LOGGING_ONLY"},
  tags: ["actualizar-andreani"],
};

export async function lanzarEnCloudBuild(): Promise<void> {
  const {access_token: token} = await applicationDefault().getAccessToken();
  const respuesta = await fetch(`https://cloudbuild.googleapis.com/v1/projects/${PROYECTO}/builds`, {
    method: "POST",
    headers: {"Authorization": `Bearer ${token}`, "Content-Type": "application/json"},
    body: JSON.stringify(TRABAJO),
    signal: AbortSignal.timeout(TOPE_MS),
  });
  if (!respuesta.ok) throw new Error(`Cloud Build contestó HTTP ${respuesta.status}`);
}
