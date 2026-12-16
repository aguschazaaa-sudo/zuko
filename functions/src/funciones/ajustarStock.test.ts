// Tests de ajustarStock contra el emulador de Firestore (tarea 5.4; spec
// `catalogo-y-stock`, "El stock son las unidades ya impresas y sin dueño").
// Cada rechazo mira que el stock quedó como estaba, y lleva su control positivo.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  COMO_ADMIN,
  COMO_CUENTA_COMUN,
  PRODUCTO,
  VARIANTE,
  leerStock,
  rechazaLlamada,
  resolverTodas,
  sembrarAdmin,
  sembrarProducto,
} from "../test/fase5-fixtures.js";
import {ajustarStockNucleo} from "./ajustarStock.js";

const PROYECTO = "demo-zuco-ajustarstock";
const db = dbEmulador(PROYECTO);

function ajustar(delta: number, ctx = COMO_ADMIN, extra: Record<string, unknown> = {}) {
  return ajustarStockNucleo(db, ctx, {productoId: PRODUCTO, varianteId: VARIANTE, delta, ...extra});
}

beforeEach(async () => {
  await limpiarEmulador(PROYECTO);
  await sembrarAdmin(db);
});
after(() => cerrarEmulador(PROYECTO));

describe("ajustarStock: sumar y restar", () => {
  it("+3 sobre stock 1 deja 4", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 1});
    const respuesta = await ajustar(3);
    assert.deepEqual(respuesta, {stock: 4});
    assert.equal(await leerStock(db), 4);
  });

  it("−2 sobre stock 5 deja 3, y no toca el resto del producto", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    await ajustar(-2);
    assert.equal(await leerStock(db), 3);
    const producto = (await db.collection("productos").doc(PRODUCTO).get()).data();
    assert.equal(producto?.variantes[VARIANTE].precio, 1500000);
    assert.equal(producto?.nombre, "Zuko sentado");
  });

  it("−5 sobre stock 2 se rechaza y el stock sigue en 2", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    await rechazaLlamada(ajustar(-5), "failed-precondition", "stock_insuficiente");
    assert.equal(await leerStock(db), 2);

    await ajustar(-2); // control positivo: restar justo lo que hay se puede, y queda en 0
    assert.equal(await leerStock(db), 0);
  });

  it("un ajuste en cero, un producto o una variante que no existen se rechazan", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    await rechazaLlamada(ajustar(0), "invalid-argument");
    await rechazaLlamada(ajustar(1, COMO_ADMIN, {productoId: "no-existe"}), "not-found", "producto_inexistente");
    await rechazaLlamada(ajustar(1, COMO_ADMIN, {productoId: "__reservado__"}), "not-found", "producto_inexistente");
    await rechazaLlamada(ajustar(1, COMO_ADMIN, {varianteId: "no-existe"}), "not-found", "variante_inexistente");
    await rechazaLlamada(ajustar(1, COMO_ADMIN, {varianteId: "constructor"}), "not-found", "variante_inexistente");
    assert.equal(await leerStock(db), 2);
  });
});

describe("ajustarStock: sólo un admin", () => {
  it("un anónimo y una cuenta sin habilitar se rechazan sin tocar el stock; el admin puede", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    await rechazaLlamada(ajustar(5, {appCheck: true}), "unauthenticated");
    await rechazaLlamada(ajustar(5, COMO_CUENTA_COMUN), "permission-denied");
    assert.equal(await leerStock(db), 2);

    await ajustar(5); // control positivo
    assert.equal(await leerStock(db), 7);
  });
});

describe("ajustarStock: concurrencia", () => {
  it("cinco cargas de +1 a la vez suman 5: ninguna pisa a otra", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 0});
    const resultados = await resolverTodas([1, 2, 3, 4, 5].map(() => ajustar(1)));
    assert.equal(resultados.filter((r) => r.ok).length, 5);
    assert.equal(await leerStock(db), 5);
  });

  it("tres restas de −1 a la vez sobre stock 2: dos pasan, una se rechaza, y el stock queda en 0, nunca negativo", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    const resultados = await resolverTodas([ajustar(-1), ajustar(-1), ajustar(-1)]);
    assert.equal(resultados.filter((r) => r.ok).length, 2);
    for (const r of resultados) {
      if (!r.ok) await rechazaLlamada(Promise.reject(r.error), "failed-precondition", "stock_insuficiente");
    }
    assert.equal(await leerStock(db), 0);
  });
});
