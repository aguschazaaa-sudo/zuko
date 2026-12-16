import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Cupon } from "../contratos/index.js";
import { AHORA, DIA, instanteDe } from "./ayudas-de-prueba.js";
import { evaluarCupon } from "./cupones.js";

const cuponBase = (campos: Partial<Cupon> = {}): Cupon => ({
  descuento: { tipo: "monto", monto: 100000 },
  activo: true,
  usosReservados: 0,
  ...campos,
});

describe("evaluarCupon", () => {
  it("Un cupón activo, sin fechas ni tope, vale (control positivo)", () => {
    assert.deepEqual(evaluarCupon(cuponBase(), AHORA), { vale: true });
  });

  it("Inexistente y apagado no valen", () => {
    assert.deepEqual(evaluarCupon(undefined, AHORA), { vale: false, motivo: "inexistente" });
    assert.deepEqual(evaluarCupon(cuponBase({ activo: false }), AHORA), { vale: false, motivo: "apagado" });
  });

  it("Las fechas son inclusivas: a la hora justa del desde y del hasta todavía vale", () => {
    const cupon = cuponBase({ desde: instanteDe(AHORA), hasta: instanteDe(AHORA + DIA) });
    assert.deepEqual(evaluarCupon(cupon, AHORA), { vale: true });
    assert.deepEqual(evaluarCupon(cupon, AHORA + DIA), { vale: true });
    // Un milisegundo antes del desde y uno después del hasta, no.
    assert.deepEqual(evaluarCupon(cupon, AHORA - 1), { vale: false, motivo: "todavia_no" });
    assert.deepEqual(evaluarCupon(cupon, AHORA + DIA + 1), { vale: false, motivo: "vencido" });
  });

  it("Con tope de usos, vale mientras quede un uso sin reservar", () => {
    assert.deepEqual(evaluarCupon(cuponBase({ usosMaximos: 1, usosReservados: 0 }), AHORA), { vale: true });
    assert.deepEqual(evaluarCupon(cuponBase({ usosMaximos: 1, usosReservados: 1 }), AHORA), {
      vale: false,
      motivo: "sin_usos",
    });
    // Un cupón sin `usosMaximos` no se agota nunca, por más usos que lleve.
    assert.deepEqual(evaluarCupon(cuponBase({ usosReservados: 5000 }), AHORA), { vale: true });
  });
});
