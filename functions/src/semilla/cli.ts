// Carga los productos de prueba en Firestore (ver productos-prueba.ts y cargar.ts).
//
// Se corre desde functions/, sin compilar (Node 24 entiende TypeScript; el
// cargador sólo le dice que los imports `.js` son los `.ts` de al lado):
//
//   node --import ./semilla-ts.mjs src/semilla/cli.ts --simular
//       Revisa la lista contra el contrato. No se conecta a nada.
//
//   node --import ./semilla-ts.mjs src/semilla/cli.ts --proyecto zuko-3d --uid <uid de un admin>
//       Escribe en ese proyecto, con las credenciales de `gcloud auth
//       application-default login`. El uid tiene que tener su `admins/{uid}`.
//       Con FIRESTORE_EMULATOR_HOST definido, escribe en el emulador.
//
//   node --import ./semilla-ts.mjs src/semilla/cli.ts --proyecto zuko-3d --admin-temporal
//       Igual, sin un admin de verdad: crea `admins/semilla-temporal-…`, carga y
//       lo borra al final (falle o no).
//
// No es una function: index.ts no lo exporta, así que no se despliega.

import {randomUUID} from "node:crypto";
import {parseArgs} from "node:util";
import {initializeApp} from "firebase-admin/app";
import {Timestamp, getFirestore} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import {cargarProductosDePrueba, revisarProductosDePrueba} from "./cargar.js";
import {productosDePrueba} from "./productos-prueba.js";

const {values} = parseArgs({
  options: {
    simular: {type: "boolean", default: false},
    proyecto: {type: "string"},
    uid: {type: "string"},
    "admin-temporal": {type: "boolean", default: false},
  },
});

const problemas = revisarProductosDePrueba(productosDePrueba);
if (problemas.length > 0) {
  console.error(`La lista tiene ${problemas.length} problema(s):\n  ${problemas.join("\n  ")}`);
  process.exit(1);
}
console.log(`La lista está bien: ${productosDePrueba.length} productos cumplen el contrato.`);

if (values.simular) {
  for (const {entrada, stock} of productosDePrueba) {
    console.log(`  ${entrada.slug} (${entrada.tipo}): stock ${JSON.stringify(stock)}`);
  }
  console.log("Simulación: no se escribió nada.");
  process.exit(0);
}

if (!values.proyecto || (!values.uid && !values["admin-temporal"]) || (values.uid && values["admin-temporal"])) {
  console.error("Falta --proyecto, y --uid o --admin-temporal (uno de los dos), o --simular. Ver el comentario de arriba de este archivo.");
  process.exit(1);
}

/**
 * Un admin que existe sólo mientras dura la carga: se crea antes y se borra
 * después, falle o no. Para cargar sin que exista todavía ningún admin de
 * verdad (Agus, 2026-12-17). Si el proceso muere en el medio, el documento
 * queda: el id se imprime para borrarlo a mano.
 */
async function conAdminTemporal<T>(db: Firestore, trabajo: (uid: string) => Promise<T>): Promise<T> {
  const uid = `semilla-temporal-${randomUUID()}`;
  const ref = db.collection("admins").doc(uid);
  await ref.set({temporal: true, motivo: "carga de productos de prueba", creadoEn: Timestamp.now()});
  console.log(`Admin temporal creado: admins/${uid}`);
  try {
    return await trabajo(uid);
  } finally {
    await ref.delete();
    const sigue = (await ref.get()).exists;
    console.log(sigue ? `OJO: admins/${uid} NO se borró: borralo a mano.` : `Admin temporal borrado: admins/${uid}`);
  }
}

async function cargar(proyecto: string, uid: string | undefined): Promise<void> {
  const emulador = process.env.FIRESTORE_EMULATOR_HOST;
  console.log(emulador ? `Escribo en el EMULADOR (${emulador}), proyecto ${proyecto}.` : `Escribo en el proyecto REAL ${proyecto}.`);

  initializeApp({projectId: proyecto});
  const db = getFirestore();
  // Sin App Check: lo piden las functions de quien compra, no las de la gestión.
  const correr = (quien: string) => cargarProductosDePrueba(db, {uid: quien, appCheck: false}, productosDePrueba);
  const resultados = uid === undefined ? await conAdminTemporal(db, correr) : await correr(uid);

  for (const r of resultados) {
    console.log(`  ${r.accion.padEnd(7)} ${r.slug} -> productos/${r.productoId}, ajuste de stock ${JSON.stringify(r.ajustes)}`);
  }
  console.log(`Listo: ${resultados.length} productos.`);
}

// (functions/ es CommonJS al compilar: sin `await` suelto en el nivel de arriba.)
cargar(values.proyecto, values["admin-temporal"] ? undefined : values.uid).catch((error: unknown) => {
  console.error("Falló la carga:", error);
  process.exit(1);
});
