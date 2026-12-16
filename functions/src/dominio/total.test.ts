// Tests del total (tarea 4.1). Todos los números son de prueba, no datos del negocio.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rechazaCon } from "./ayudas-de-prueba.js";
import { calcularTotal, montoDelDescuento, porcentajeDe } from "./total.js";

const sinDescuentos = {};
const diezPorCientoEnTransferencia = {
  descuentoMedioPago: { transferencia: { tipo: "porcentaje" as const, porcentaje: 10 } },
};

describe("calcularTotal", () => {
  it("Un total conocido (spec pedidos)", () => {
    const desglose = calcularTotal(
      {
        subtotal: 3000000,
        costoEnvio: 800000,
        medioPago: "transferencia",
        cupon: { codigo: "PRUEBA", descuento: { tipo: "monto", monto: 300000 } },
      },
      diezPorCientoEnTransferencia,
    );
    assert.equal(desglose.total, 3230000);
    // El 10 % se saca de lo que queda después del cupón (270.000), no del subtotal (300.000).
    assert.deepEqual(desglose.descuentos, [
      { tipo: "cupon", codigo: "PRUEBA", monto: 300000 },
      { tipo: "medio_pago", monto: 270000 },
    ]);
    assert.equal(desglose.descuentoTotal, 570000);
    // Control negativo: si el medio de pago descontara sobre el subtotal, daría 3.200.000.
    assert.notEqual(desglose.total, 3200000);
  });

  it("Los descuentos van uno atrás del otro, no sumados", () => {
    const desglose = calcularTotal(
      {
        subtotal: 1000,
        costoEnvio: 0,
        medioPago: "transferencia",
        cupon: { codigo: "MITAD", descuento: { tipo: "porcentaje", porcentaje: 50 } },
      },
      diezPorCientoEnTransferencia,
    );
    // 1000 − 500 = 500; 10 % de 500 = 50; 450. Sumados (60 %) darían 400.
    assert.equal(desglose.total, 450);
  });

  it("Sin descuentos cargados, no se descuenta nada (control positivo: el mismo caso, con descuento, baja)", () => {
    const sin = calcularTotal({ subtotal: 5000, costoEnvio: 700, medioPago: "transferencia" }, sinDescuentos);
    assert.equal(sin.total, 5700);
    assert.deepEqual(sin.descuentos, []);
    assert.equal(sin.descuentoTotal, 0);

    const con = calcularTotal(
      { subtotal: 5000, costoEnvio: 700, medioPago: "transferencia" },
      diezPorCientoEnTransferencia,
    );
    assert.equal(con.total, 5200);
  });

  it("El descuento de un medio de pago no se aplica al otro", () => {
    const desglose = calcularTotal(
      { subtotal: 5000, costoEnvio: 0, medioPago: "mercadopago" },
      diezPorCientoEnTransferencia,
    );
    assert.equal(desglose.total, 5000);
    assert.deepEqual(desglose.descuentos, []);
  });

  it("Los descuentos no alcanzan al envío (un cupón del 100 % deja el envío)", () => {
    const desglose = calcularTotal(
      {
        subtotal: 5000,
        costoEnvio: 800,
        medioPago: "transferencia",
        cupon: { codigo: "TODO", descuento: { tipo: "porcentaje", porcentaje: 100 } },
      },
      sinDescuentos,
    );
    assert.equal(desglose.total, 800);
  });

  it("Un cupón de monto fijo más grande que la compra no deja el total negativo", () => {
    const desglose = calcularTotal(
      {
        subtotal: 100,
        costoEnvio: 0,
        medioPago: "transferencia",
        cupon: { codigo: "GRANDE", descuento: { tipo: "monto", monto: 500 } },
      },
      sinDescuentos,
    );
    assert.equal(desglose.total, 0);
    assert.equal(desglose.descuentos[0]?.monto, 100);
  });

  it("Rechaza un subtotal o un envío que no son enteros de centavos", () => {
    rechazaCon("monto_invalido", () => calcularTotal({ subtotal: 10.5, costoEnvio: 0, medioPago: "transferencia" }, sinDescuentos));
    rechazaCon("monto_invalido", () => calcularTotal({ subtotal: -1, costoEnvio: 0, medioPago: "transferencia" }, sinDescuentos));
    rechazaCon("monto_invalido", () => calcularTotal({ subtotal: 100, costoEnvio: 0.5, medioPago: "transferencia" }, sinDescuentos));
    rechazaCon("monto_invalido", () => calcularTotal({ subtotal: NaN, costoEnvio: 0, medioPago: "transferencia" }, sinDescuentos));
    // Control positivo: lo mismo, con enteros, pasa.
    assert.equal(calcularTotal({ subtotal: 100, costoEnvio: 0, medioPago: "transferencia" }, sinDescuentos).total, 100);
  });

  it("Es determinista: la misma entrada da el mismo desglose", () => {
    const entrada = { subtotal: 123457, costoEnvio: 999, medioPago: "transferencia" as const };
    assert.deepEqual(
      calcularTotal(entrada, diezPorCientoEnTransferencia),
      calcularTotal(entrada, diezPorCientoEnTransferencia),
    );
  });
});

describe("porcentajeDe (redondeo)", () => {
  it("Redondea al centavo más cercano; el medio centavo justo va hacia arriba (a favor de quien compra)", () => {
    assert.equal(porcentajeDe(14, 10), 1); // 1,4 → 1
    assert.equal(porcentajeDe(16, 10), 2); // 1,6 → 2
    assert.equal(porcentajeDe(15, 10), 2); // 1,5 → 2 (el empate sube)
    assert.equal(porcentajeDe(25, 10), 3); // 2,5 → 3
    // Control negativo: el empate NO baja (con Math.floor daría 1 y 2).
    assert.notEqual(porcentajeDe(15, 10), 1);
  });

  it("Un porcentaje con decimales se calcula con enteros", () => {
    assert.equal(porcentajeDe(10000, 7.5), 750);
    assert.equal(porcentajeDe(10000, 33.33), 3333); // 33.33 * 100 en coma flotante da 3333.0000000000005
    assert.equal(porcentajeDe(3, 33.33), 1); // 0,9999 → 1
  });

  it("Los extremos: 100 % es la base entera, y una base de cero no descuenta", () => {
    assert.equal(porcentajeDe(123457, 100), 123457);
    assert.equal(porcentajeDe(0, 50), 0);
  });

  it("No se sale de los enteros con una base enorme", () => {
    const base = Number.MAX_SAFE_INTEGER;
    assert.equal(porcentajeDe(base, 100), base);
    const mitad = porcentajeDe(base, 50);
    assert.ok(Number.isSafeInteger(mitad));
    assert.ok(Math.abs(mitad - base / 2) <= 1);
  });

  it("Rechaza un porcentaje fuera de rango o una base que no es entera", () => {
    rechazaCon("monto_invalido", () => porcentajeDe(100, 0));
    rechazaCon("monto_invalido", () => porcentajeDe(100, 100.01));
    rechazaCon("monto_invalido", () => porcentajeDe(100, NaN));
    rechazaCon("monto_invalido", () => porcentajeDe(100.5, 10));
  });
});

describe("montoDelDescuento", () => {
  it("Un monto fijo se corta en la base", () => {
    assert.equal(montoDelDescuento(1000, { tipo: "monto", monto: 300 }), 300);
    assert.equal(montoDelDescuento(1000, { tipo: "monto", monto: 5000 }), 1000);
  });

  it("Un monto fijo con coma se rechaza", () => {
    rechazaCon("monto_invalido", () => montoDelDescuento(1000, { tipo: "monto", monto: 10.5 }));
  });
});
