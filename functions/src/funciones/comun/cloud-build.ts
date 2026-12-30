// Lo mínimo de Cloud Build que usan las functions (ADR 021): lanzar un trabajo y ver cómo
// terminó. Está porque Andreani bloquea la red de las functions y ésta no. Entra con la
// cuenta del proyecto: no hay ninguna clave.

import {applicationDefault} from "firebase-admin/app";

export const PROYECTO = "zuko-3d";
const API = `https://cloudbuild.googleapis.com/v1/projects/${PROYECTO}/builds`;
const TOPE_MS = 5_000;

export interface Trabajo {
  steps: {name: string; entrypoint: string; args: string[]; env?: string[]}[];
  timeout: string;
  options: {logging: "CLOUD_LOGGING_ONLY"};
  tags: string[];
  source?: {storageSource: {bucket: string; object: string}};
}

export interface EstadoDeTrabajo {
  status?: string;
  results?: {buildStepOutputs?: string[]};
}

async function llamar(url: string, cuerpo?: Trabajo): Promise<unknown> {
  const {access_token: token} = await applicationDefault().getAccessToken();
  const respuesta = await fetch(url, {
    headers: {"Authorization": `Bearer ${token}`, "Content-Type": "application/json"},
    signal: AbortSignal.timeout(TOPE_MS),
    ...(cuerpo === undefined ? {} : {method: "POST", body: JSON.stringify(cuerpo)}),
  });
  if (!respuesta.ok) throw new Error(`Cloud Build contestó HTTP ${respuesta.status}`);
  return respuesta.json();
}

/** Lo pone a correr y devuelve su id. No espera a que termine. */
export async function lanzarTrabajo(trabajo: Trabajo): Promise<string> {
  const operacion = (await llamar(API, trabajo)) as {metadata?: {build?: {id?: string}}};
  const id = operacion.metadata?.build?.id;
  if (id === undefined) throw new Error("Cloud Build no dijo el id del trabajo");
  return id;
}

export const verTrabajo = async (id: string): Promise<EstadoDeTrabajo> => (await llamar(`${API}/${id}`)) as EstadoDeTrabajo;
