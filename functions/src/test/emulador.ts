// Ayudante de los tests que necesitan Firestore (emulador). NO es un test: no
// termina en `.test.ts`, así que `node --test` no lo corre solo, y firebase.json
// no sube `lib/test/**` al deploy.
//
// CÓMO SE USA (fases 5 a 8: crearPedido, vencerPedidos, cambiarEstado...)
//
//   import { after, beforeEach, describe, it } from "node:test";
//   import { cerrarEmulador, dbEmulador, limpiarEmulador } from "../test/emulador.js";
//
//   const PROYECTO = "demo-zuco-pedidos";          // uno por archivo de test
//   const db = dbEmulador(PROYECTO);
//
//   beforeEach(() => limpiarEmulador(PROYECTO));  // arrancar cada test sin datos
//   after(() => cerrarEmulador(PROYECTO));        // si no, el archivo puede no terminar
//
// Los tests llaman al NÚCLEO de la function con ese `db` (no hace falta
// firebase-functions-test). El emulador lo levanta el CI con
//   firebase emulators:exec --only firestore --project demo-zuco "npm test"
// que define FIRESTORE_EMULATOR_HOST. Sin esa variable, esto falla con un
// mensaje claro en vez de tocar Firestore de verdad.
//
// UN PROJECT ID POR ARCHIVO DE TEST, siempre con prefijo `demo-`:
//  - `node --test` corre cada archivo en su propio proceso y en paralelo, contra
//    el MISMO emulador. El emulador separa los datos por projectId; si dos
//    archivos compartieran uno, el `limpiarEmulador` de uno borraría los datos
//    del otro a mitad de un test, y fallaría a veces (el peor tipo de fallo).
//  - `demo-` es la convención de Firebase para proyectos que no existen: nada de
//    esto puede tocar un proyecto real, ni siquiera por error.

import { deleteApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const PREFIJO = "demo-";

/** `host:puerto` del emulador, o un error que dice qué falta. */
export function hostEmulador(): string {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  if (!host) {
    throw new Error(
      "Falta FIRESTORE_EMULATOR_HOST: este test necesita el emulador de Firestore. " +
        'Corrélo con `firebase emulators:exec --only firestore --project demo-zuco "npm test"` ' +
        "(en CI lo hace el job `functions`). Nunca contra un proyecto real.",
    );
  }
  return host;
}

function verificarProyecto(projectId: string): void {
  if (!projectId.startsWith(PREFIJO)) {
    throw new Error(`El projectId de un test tiene que empezar con "${PREFIJO}" (recibí "${projectId}")`);
  }
}

// Una app de firebase-admin por projectId, con nombre propio para no chocar con
// la app por defecto ni con otros archivos de test.
function nombreDeApp(projectId: string): string {
  return `test-${projectId}`;
}

function appDe(projectId: string): App {
  const nombre = nombreDeApp(projectId);
  return getApps().find((a) => a.name === nombre) ?? initializeApp({ projectId }, nombre);
}

/**
 * Un `Firestore` de firebase-admin apuntado al emulador, aislado por `projectId`.
 * Llamarla dos veces con el mismo projectId devuelve la misma instancia.
 */
export function dbEmulador(projectId: string): Firestore {
  verificarProyecto(projectId);
  hostEmulador(); // falla acá, claro, y no más tarde con un error de red
  // firebase-admin lee FIRESTORE_EMULATOR_HOST solo: no hay que configurar nada más.
  return getFirestore(appDe(projectId));
}

/**
 * Borra TODOS los documentos de ese projectId en el emulador (endpoint REST de
 * limpieza del emulador). Se llama entre tests, no en producción.
 */
export async function limpiarEmulador(projectId: string): Promise<void> {
  verificarProyecto(projectId);
  const url = `http://${hostEmulador()}/emulator/v1/projects/${projectId}/databases/(default)/documents`;
  const respuesta = await fetch(url, { method: "DELETE" });
  if (!respuesta.ok) {
    throw new Error(`El emulador no borró los datos de ${projectId}: HTTP ${respuesta.status}`);
  }
}

/** Cierra la conexión de ese projectId, para que el proceso de test pueda terminar. */
export async function cerrarEmulador(projectId: string): Promise<void> {
  verificarProyecto(projectId);
  const nombre = nombreDeApp(projectId);
  const app = getApps().find((a) => a.name === nombre);
  if (!app) return;
  // Es limpieza: si alguna de las dos ya cerró la conexión, no es un fallo del test.
  await getFirestore(app).terminate().catch(() => undefined);
  await deleteApp(app).catch(() => undefined);
}
