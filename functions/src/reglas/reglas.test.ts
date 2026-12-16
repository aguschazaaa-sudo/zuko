// Tests de firestore.rules contra el emulador (spec acceso-y-reglas, tareas 3.3).
// Corren en CI dentro de `firebase emulators:exec` (ver el job `functions`).
//
// Cada rechazo lleva su CONTROL POSITIVO: el que tiene que poder, puede. Así un
// rules mal escrito que cierra TODO no pasa por "reglas que andan". Y
// `assertFails` sólo acepta un PERMISSION_DENIED, no cualquier otro error.
//
// Los datos se siembran con `withSecurityRulesDisabled`: el cliente no puede
// crear nada de esto, que es justo lo que se prueba.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { hostEmulador } from "../test/emulador.js";

const PROYECTO = "demo-zuco-reglas";

// La ruta sale del archivo compilado (functions/lib/reglas/ -> la raíz del repo),
// no de process.cwd(): así anda igual corrido desde functions/ o desde la raíz.
// Un archivo compilado a CommonJS (functions/ no es "type: module") tiene __dirname.
const RUTA_REGLAS = resolve(__dirname, "../../../firestore.rules");

const ADMIN = "admin-1";
const CUENTA = "cuenta-sin-habilitar";

let entorno: RulesTestEnvironment;

before(async () => {
  const [host, puerto] = hostEmulador().split(":");
  entorno = await initializeTestEnvironment({
    projectId: PROYECTO,
    firestore: { rules: readFileSync(RUTA_REGLAS, "utf8"), host, port: Number(puerto) },
  });
});

after(async () => {
  await entorno.cleanup();
});

beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore();
    await setDoc(doc(db, "admins", ADMIN), { creadoAMano: true });
    await setDoc(doc(db, "pedidos", "p1"), { numero: 1, estado: "pendiente_de_pago" });
    await setDoc(doc(db, "cupones", "c1"), { codigo: "PRUEBA" });
    await setDoc(doc(db, "config", "tienda"), { arrepentimientoDias: 10 });
    await setDoc(doc(db, "contadores", "pedidos"), { ultimo: 1 });
    await setDoc(doc(db, "idempotencia", "clave-1"), { pedidoId: "p1" });
    await setDoc(doc(db, "productos", "figura-1"), { tipo: "figura", nombre: "Zúko", activo: true });
    await setDoc(doc(db, "productos", "figura-1", "privado", "versiones"), { secretas: {} });
  });
});

// Los tres que miran: sin cuenta, con cuenta sin habilitar, y admin.
const anonimo = () => entorno.unauthenticatedContext().firestore();
const cuenta = () => entorno.authenticatedContext(CUENTA).firestore();
const admin = () => entorno.authenticatedContext(ADMIN).firestore();

// Lo que hay en la base, sin pasar por las reglas: para ver que un rechazo no
// dejó rastro (un rechazo que igual escribió no es un rechazo).
async function leerSinReglas(ruta: string, id: string) {
  let datos: unknown;
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    const foto = await getDoc(doc(contexto.firestore(), ruta, id));
    datos = foto.exists() ? foto.data() : undefined;
  });
  return datos;
}

// Cada `assertFails` va envuelto en `assert.ok(...)`: SonarQube (S2699) no reconoce
// `assertFails` como aserción, y `assertFails` devuelve el error de permiso, que tiene que existir.
describe("catálogo: se lee en público, nadie lo escribe", () => {
  it("un visitante sin cuenta lee un producto (control positivo)", async () => {
    const foto = await assertSucceeds(getDoc(doc(anonimo(), "productos", "figura-1")));
    assert.equal(foto.data()?.nombre, "Zúko");
  });

  it("un visitante lista el catálogo con tope de resultados (control positivo)", async () => {
    const lista = await assertSucceeds(getDocs(query(collection(anonimo(), "productos"), limit(10))));
    assert.equal(lista.size, 1);
  });

  it("una lista por encima del tope se rechaza (control negativo de la lista)", async () => {
    assert.ok(await assertFails(getDocs(query(collection(anonimo(), "productos"), limit(101)))));
  });

  it("nadie escribe un producto, tampoco un admin", async () => {
    for (const [quien, db] of [
      ["anónimo", anonimo()],
      ["cuenta sin habilitar", cuenta()],
      ["admin", admin()],
    ] as const) {
      assert.ok(await assertFails(setDoc(doc(db, "productos", "nuevo"), { tipo: "figura", nombre: quien })));
      assert.ok(await assertFails(updateDoc(doc(db, "productos", "figura-1"), { nombre: quien })));
      assert.ok(await assertFails(deleteDoc(doc(db, "productos", "figura-1"))));
    }
    assert.equal(await leerSinReglas("productos", "nuevo"), undefined);
    assert.equal((await leerSinReglas("productos", "figura-1") as { nombre: string }).nombre, "Zúko");
  });
});

describe("lo privado del producto: sólo un admin", () => {
  it("un visitante no lee `privado`", async () => {
    assert.ok(await assertFails(getDoc(doc(anonimo(), "productos", "figura-1", "privado", "versiones"))));
  });

  it("una cuenta sin habilitar no lee `privado`", async () => {
    assert.ok(await assertFails(getDoc(doc(cuenta(), "productos", "figura-1", "privado", "versiones"))));
  });

  it("un admin sí lee `privado` (control positivo)", async () => {
    const foto = await assertSucceeds(
      getDoc(doc(admin(), "productos", "figura-1", "privado", "versiones")),
    );
    assert.equal(foto.exists(), true);
  });

  it("ni un admin escribe `privado` desde el cliente", async () => {
    assert.ok(
      await assertFails(
        setDoc(doc(admin(), "productos", "figura-1", "privado", "versiones"), { secretas: { x: 1 } }),
      ),
    );
  });
});

describe("pedidos, cupones y config: sólo los lee un admin", () => {
  it("un anónimo no lee un pedido", async () => {
    assert.ok(await assertFails(getDoc(doc(anonimo(), "pedidos", "p1"))));
  });

  it("una cuenta sin `admins/{uid}` tampoco lee un pedido", async () => {
    assert.ok(await assertFails(getDoc(doc(cuenta(), "pedidos", "p1"))));
  });

  it("un admin lee un pedido (control positivo)", async () => {
    const foto = await assertSucceeds(getDoc(doc(admin(), "pedidos", "p1")));
    assert.equal(foto.data()?.numero, 1);
  });

  it("un admin lee la lista de pedidos; una cuenta sin habilitar no", async () => {
    await assertSucceeds(getDocs(collection(admin(), "pedidos")));
    assert.ok(await assertFails(getDocs(collection(cuenta(), "pedidos"))));
  });

  it("cupones y config: el admin lee, los demás no", async () => {
    await assertSucceeds(getDoc(doc(admin(), "cupones", "c1")));
    await assertSucceeds(getDoc(doc(admin(), "config", "tienda")));
    for (const db of [anonimo(), cuenta()]) {
      assert.ok(await assertFails(getDoc(doc(db, "cupones", "c1"))));
      assert.ok(await assertFails(getDoc(doc(db, "config", "tienda"))));
    }
  });
});

describe("nadie escribe pedidos, cupones, config, contadores ni idempotencia", () => {
  it("nadie crea un pedido directo en la base, tampoco un admin", async () => {
    for (const db of [anonimo(), cuenta(), admin()]) {
      assert.ok(await assertFails(addDoc(collection(db, "pedidos"), { numero: 99, estado: "pagado" })));
      assert.ok(await assertFails(setDoc(doc(db, "pedidos", "pirata"), { numero: 99, estado: "pagado" })));
      assert.ok(await assertFails(updateDoc(doc(db, "pedidos", "p1"), { estado: "pagado" })));
      assert.ok(await assertFails(deleteDoc(doc(db, "pedidos", "p1"))));
    }
    assert.equal(await leerSinReglas("pedidos", "pirata"), undefined);
    assert.equal((await leerSinReglas("pedidos", "p1") as { estado: string }).estado, "pendiente_de_pago");
  });

  it("el admin no escribe cupones ni config desde el cliente", async () => {
    assert.ok(await assertFails(setDoc(doc(admin(), "cupones", "c2"), { codigo: "REGALO" })));
    assert.ok(await assertFails(updateDoc(doc(admin(), "config", "tienda"), { arrepentimientoDias: 0 })));
  });

  it("contadores e idempotencia: ni lectura ni escritura, ni de un admin", async () => {
    for (const coleccion of ["contadores", "idempotencia"]) {
      const id = coleccion === "contadores" ? "pedidos" : "clave-1";
      assert.ok(await assertFails(getDoc(doc(admin(), coleccion, id))));
      assert.ok(await assertFails(setDoc(doc(admin(), coleccion, id), { pisado: true })));
    }
  });
});

describe("`admins/`: se habilita sólo a mano", () => {
  it("nadie crea su propio `admins/{uid}` y sigue sin acceso", async () => {
    assert.ok(await assertFails(setDoc(doc(cuenta(), "admins", CUENTA), { creadoAMano: false })));
    assert.equal(await leerSinReglas("admins", CUENTA), undefined);
    // Control: la cuenta sigue afuera, y el admin de verdad (sembrado a mano) entra.
    assert.ok(await assertFails(getDoc(doc(cuenta(), "pedidos", "p1"))));
    await assertSucceeds(getDoc(doc(admin(), "pedidos", "p1")));
  });

  it("ni un admin crea otro admin ni lee `admins/` desde el cliente", async () => {
    assert.ok(await assertFails(setDoc(doc(admin(), "admins", "otro"), { creadoAMano: false })));
    assert.ok(await assertFails(getDoc(doc(admin(), "admins", ADMIN))));
    assert.ok(await assertFails(deleteDoc(doc(admin(), "admins", ADMIN))));
    assert.equal(await leerSinReglas("admins", "otro"), undefined);
  });

  it("un anónimo tampoco toca `admins/`", async () => {
    assert.ok(await assertFails(getDoc(doc(anonimo(), "admins", ADMIN))));
    assert.ok(await assertFails(setDoc(doc(anonimo(), "admins", "x"), { creadoAMano: false })));
  });
});

describe("lo que no se nombra, cerrado", () => {
  it("una colección que las reglas no conocen no se lee ni se escribe, ni siendo admin", async () => {
    await entorno.withSecurityRulesDisabled(async (contexto) => {
      await setDoc(doc(contexto.firestore(), "inventada", "x"), { a: 1 });
    });
    assert.ok(await assertFails(getDoc(doc(admin(), "inventada", "x"))));
    assert.ok(await assertFails(setDoc(doc(admin(), "inventada", "y"), { a: 2 })));
  });
});
