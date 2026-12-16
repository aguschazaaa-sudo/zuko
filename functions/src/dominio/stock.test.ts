import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rechazaCon } from "./ayudas-de-prueba.js";
import { aplicarDeltaStock } from "./stock.js";

describe("aplicarDeltaStock", () => {
  it("Cargar unidades recién impresas: +3 sobre 1 queda en 4", () => {
    assert.equal(aplicarDeltaStock(1, 3), 4);
  });

  it("Restar más de lo que hay se rechaza (−5 sobre 2), y restar justo hasta cero pasa", () => {
    rechazaCon("stock_insuficiente", () => aplicarDeltaStock(2, -5));
    // Control positivo: restar lo que hay deja en cero, no es un error.
    assert.equal(aplicarDeltaStock(2, -2), 0);
    assert.equal(aplicarDeltaStock(2, -1), 1);
  });

  it("Un ajuste de cero o con coma se rechaza", () => {
    rechazaCon("cantidad_invalida", () => aplicarDeltaStock(2, 0));
    rechazaCon("cantidad_invalida", () => aplicarDeltaStock(2, 1.5));
    rechazaCon("cantidad_invalida", () => aplicarDeltaStock(2, NaN));
  });

  it("Un stock actual corrupto se rechaza en vez de seguir sumando sobre él", () => {
    rechazaCon("monto_invalido", () => aplicarDeltaStock(-1, 3));
    rechazaCon("monto_invalido", () => aplicarDeltaStock(2.5, 3));
  });
});
