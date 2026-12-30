// La base real cuando firebase-functions ya armó su propia app (base.ts). Sin emulador:
// abrir la base no se conecta a nada.

import assert from "node:assert/strict";
import {afterEach, describe, it} from "node:test";
import {deleteApp, getApps, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {firestoreDeProduccion} from "./base.js";

/** La que inicia firebase-functions para verificar App Check y la sesión (lib/common/app.js). */
const APP_DEL_FRAMEWORK = "__FIREBASE_FUNCTIONS_SDK__";

describe("firestoreDeProduccion", () => {
  afterEach(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  it("anda aunque el framework ya haya iniciado su app", () => {
    initializeApp({projectId: "demo-zuco-base"}, APP_DEL_FRAMEWORK);
    // Control negativo: con sólo esa app, la base por defecto no existe.
    assert.throws(() => getFirestore(), /default Firebase app does not exist/);

    assert.ok(firestoreDeProduccion());
    assert.equal(getApps().length, 2);
  });

  it("llamada dos veces, inicia una sola app", () => {
    firestoreDeProduccion();
    firestoreDeProduccion();
    assert.equal(getApps().length, 1);
  });
});
