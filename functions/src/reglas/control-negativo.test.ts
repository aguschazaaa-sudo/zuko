// CONTROL NEGATIVO DEL JOB `functions` (tarea 2.2 de backend-de-pedidos).
//
// Por qué existe: un job de tests en verde no prueba que mida algo. Si el
// emulador no arrancara, o las reglas no se cargaran, o `emulators:exec` se
// tragara el código de salida, TODOS los tests de reglas podrían pasar igual.
// Este test afirma algo FALSO a propósito (que un anónimo puede leer un pedido)
// y el CI exige que FALLE: si pasara, el job no estaría midiendo nada.
//
// Se saltea salvo que CONTROL_NEGATIVO=1: en el `npm test` normal no hace nada,
// y sólo lo corre el paso "Control negativo" de .github/workflows/ci.yml, que
// además busca en el log el nombre del test y el marcador de abajo, para que un
// fallo por otra causa (no compiló, no arrancó el emulador) no cuente como
// control válido.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { hostEmulador } from "../test/emulador.js";

// El CI busca este texto en el log: tiene que salir SÓLO si el emulador cargó las
// reglas reales y las reglas rechazaron la lectura.
const MARCADOR = "CONTROL-NEGATIVO-ESPERADO";

describe("control negativo del job", () => {
  it(
    "control negativo: un anónimo lee un pedido (tiene que fallar)",
    { skip: process.env.CONTROL_NEGATIVO !== "1" && "sólo corre con CONTROL_NEGATIVO=1" },
    async () => {
      const [host, puerto] = hostEmulador().split(":");
      const entorno = await initializeTestEnvironment({
        projectId: "demo-zuco-control",
        firestore: {
          rules: readFileSync(resolve(__dirname, "../../../firestore.rules"), "utf8"),
          host,
          port: Number(puerto),
        },
      });
      try {
        await entorno.clearFirestore();
        await entorno.withSecurityRulesDisabled(async (contexto) => {
          await setDoc(doc(contexto.firestore(), "pedidos", "p1"), { numero: 1 });
        });
        try {
          // Falso a propósito: las reglas reales lo rechazan.
          await assertSucceeds(getDoc(doc(entorno.unauthenticatedContext().firestore(), "pedidos", "p1")));
        } catch (error) {
          throw new Error(
            `${MARCADOR}: la lectura del anónimo se rechazó, como tiene que pasar (${String(error)})`,
          );
        }
      } finally {
        await entorno.cleanup();
      }
    },
  );
});
