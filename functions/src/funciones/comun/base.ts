// La base real, para las envolturas `onCall` y `onSchedule`. Los tests del núcleo pasan su
// propio `db` y no pasan por acá; el de este archivo es base.test.ts.

import {getApps, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";

/** El nombre que firebase-admin le pone a la app que se inicia sin nombre. */
const APP_POR_DEFECTO = "[DEFAULT]";

/**
 * Perezosa: inicia la app sólo si falta. Pregunta por la app POR DEFECTO, no si hay
 * alguna: cuando una llamada trae App Check o una sesión, firebase-functions arma antes
 * una propia, con otro nombre, y con `getApps().length === 0` la nuestra no se iniciaba
 * nunca. Toda llamada con App Check válido terminaba en "Algo salió mal" (visto en
 * producción el 2026-12-30, en `cotizarEnvio`).
 */
export function firestoreDeProduccion(): Firestore {
  if (!getApps().some((app) => app.name === APP_POR_DEFECTO)) {
    initializeApp();
  }
  return getFirestore();
}
