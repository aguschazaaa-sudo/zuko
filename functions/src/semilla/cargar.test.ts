// Tests de la carga de productos de prueba contra el emulador de Firestore.
// Lo que importa: que deja los productos con la forma del contrato y el stock de
// la lista, que se puede correr dos veces sin duplicar nada, y que sin admin no
// escribe. Cada rechazo lleva su control positivo.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {producto as esquemaProducto, versionesPrivadas} from "../contratos/index.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {COMO_ADMIN, COMO_CUENTA_COMUN, rechazaLlamada, sembrarAdmin} from "../test/fase5-fixtures.js";
import {cargarProductosDePrueba, revisarProductosDePrueba} from "./cargar.js";
import {VARIANTE_UNICA, productosDePrueba} from "./productos-prueba.js";

const PROYECTO = "demo-zuco-semilla";
const db = dbEmulador(PROYECTO);

beforeEach(async () => {
  await limpiarEmulador(PROYECTO);
  await sembrarAdmin(db);
});
after(() => cerrarEmulador(PROYECTO));

async function todos() {
  const snap = await db.collection("productos").get();
  return snap.docs.map((d) => ({id: d.id, ...esquemaProducto.parse(d.data())}));
}

describe("la lista de prueba", () => {
  it("cumple el contrato y no repite slugs", () => {
    assert.deepEqual(revisarProductosDePrueba(productosDePrueba), []);
  });

  it("y la revisión sí ve una lista rota (control negativo)", () => {
    const rota = structuredClone(productosDePrueba[1]);
    rota.stock = {otra: 2};
    assert.deepEqual(revisarProductosDePrueba([rota]), ["dragon: el stock nombra la variante otra, que no existe"]);
  });
});

describe("cargarProductosDePrueba", () => {
  it("deja cada producto con la forma del contrato y el stock de la lista", async () => {
    const resultados = await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba);
    assert.ok(resultados.every((r) => r.accion === "creado"));

    const guardados = await todos();
    assert.equal(guardados.length, productosDePrueba.length);
    for (const {entrada, stock} of productosDePrueba) {
      const guardado = guardados.find((g) => g.slug === entrada.slug);
      assert.ok(guardado, `falta ${entrada.slug}`);
      assert.equal(guardado.variantes[VARIANTE_UNICA]?.stock, stock[VARIANTE_UNICA], entrada.slug);
      assert.equal(guardado.variantes[VARIANTE_UNICA]?.precio, entrada.variantes[VARIANTE_UNICA]?.precio, entrada.slug);
    }
  });

  it("la secreta de la caja no queda en el documento público, sí en el privado", async () => {
    await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba);
    const caja = (await todos()).find((g) => g.tipo === "caja");
    assert.ok(caja && caja.tipo === "caja");
    const secreta = caja.versiones.find((v) => v.secreta);
    assert.deepEqual(secreta, {id: "secreta", chance: 8.32, secreta: true});

    const privado = await db.collection("productos").doc(caja.id).collection("privado").doc("versiones").get();
    assert.equal(versionesPrivadas.parse(privado.data()).secretas.secreta?.nombre, "Zúko secreto");
  });

  it("correrla dos veces no duplica productos ni suma stock", async () => {
    const primera = await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba);
    const segunda = await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba);

    assert.ok(segunda.every((r) => r.accion === "editado"));
    assert.deepEqual(segunda.map((r) => r.productoId), primera.map((r) => r.productoId));
    assert.ok(segunda.every((r) => Object.values(r.ajustes).every((d) => d === 0)));
    assert.equal((await todos()).length, productosDePrueba.length);
  });

  it("si alguien cambió el stock en el medio, lo vuelve al de la lista", async () => {
    const [primera] = await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba.slice(0, 1));
    assert.ok(primera);
    await db.collection("productos").doc(primera.productoId).update({[`variantes.${VARIANTE_UNICA}.stock`]: 3});

    const [segunda] = await cargarProductosDePrueba(db, COMO_ADMIN, productosDePrueba.slice(0, 1));
    assert.equal(segunda?.ajustes[VARIANTE_UNICA], 12 - 3);
    assert.equal((await todos())[0]?.variantes[VARIANTE_UNICA]?.stock, 12);
  });

  it("sin admin no escribe nada", async () => {
    await rechazaLlamada(cargarProductosDePrueba(db, COMO_CUENTA_COMUN, productosDePrueba), "permission-denied");
    assert.equal((await todos()).length, 0);
  });
});
