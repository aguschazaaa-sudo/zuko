// Tests del plazo de arrepentimiento (tarea 4.6). 10 días es el valor del fixture,
// no un dato del negocio: el dominio lo recibe de `config/tienda`.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AHORA, DIA } from "./ayudas-de-prueba.js";
import {
  evaluarArrepentimiento,
  limiteDeArrepentimientoMs,
  plazoDeArrepentimientoAbierto,
} from "./arrepentimiento.js";

const ENTREGADO = AHORA;
const DIAS = 10;

describe("evaluarArrepentimiento", () => {
  it("Dentro del plazo después de la entrega: 10 días de plazo, lo pide 4 días después", () => {
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: ENTREGADO + 4 * DIA, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "marcar",
    );
  });

  it("Fuera del plazo: lo pide 15 días después, y el plazo venció", () => {
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: ENTREGADO + 15 * DIA, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "plazo_vencido",
    );
  });

  it("El borde exacto, de los dos lados: a los 10 días justos se puede, un milisegundo después no", () => {
    const limite = ENTREGADO + DIAS * DIA;
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: limite, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "marcar",
    );
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: limite + 1, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "plazo_vencido",
    );
    // Y un milisegundo antes del borde, también (control positivo).
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: limite - 1, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "marcar",
    );
  });

  it("Antes de la entrega el plazo está abierto, sin importar cuánto pasó desde que se creó el pedido", () => {
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: AHORA + 400 * DIA, entregadoEnMs: undefined, arrepentimientoDias: DIAS }),
      "marcar",
    );
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: AHORA, entregadoEnMs: null, arrepentimientoDias: DIAS }),
      "marcar",
    );
  });

  it("Sin `arrepentimientoDias` cargado, se acepta igual: ante la duda, se deja pedir", () => {
    // Un pedido entregado hace mucho, y aun así se deja pedir.
    const entrada = { ahoraMs: ENTREGADO + 400 * DIA, entregadoEnMs: ENTREGADO };
    assert.equal(evaluarArrepentimiento(entrada), "marcar");
    assert.equal(evaluarArrepentimiento({ ...entrada, arrepentimientoDias: null }), "marcar");
    // Control negativo: con los días cargados, el mismo pedido está fuera de plazo.
    assert.equal(evaluarArrepentimiento({ ...entrada, arrepentimientoDias: DIAS }), "plazo_vencido");
  });

  it("Un `arrepentimientoDias` roto (negativo, con coma) se trata como no cargado: se deja pedir", () => {
    const entrada = { ahoraMs: ENTREGADO + 400 * DIA, entregadoEnMs: ENTREGADO };
    assert.equal(evaluarArrepentimiento({ ...entrada, arrepentimientoDias: -3 }), "marcar");
    assert.equal(evaluarArrepentimiento({ ...entrada, arrepentimientoDias: 2.5 }), "marcar");
    assert.equal(evaluarArrepentimiento({ ...entrada, arrepentimientoDias: NaN }), "marcar");
  });

  it("Con cero días de plazo, se puede pedir hasta el instante de la entrega y ni un milisegundo más", () => {
    assert.equal(evaluarArrepentimiento({ ahoraMs: ENTREGADO, entregadoEnMs: ENTREGADO, arrepentimientoDias: 0 }), "marcar");
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: ENTREGADO + 1, entregadoEnMs: ENTREGADO, arrepentimientoDias: 0 }),
      "plazo_vencido",
    );
  });

  it("Apretarlo dos veces: la segunda dice que ya estaba, aunque el plazo haya vencido entre las dos", () => {
    const yaPedido = { entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS, solicitadoEnMs: ENTREGADO + DIA };
    assert.equal(evaluarArrepentimiento({ ...yaPedido, ahoraMs: ENTREGADO + 2 * DIA }), "ya_solicitado");
    assert.equal(evaluarArrepentimiento({ ...yaPedido, ahoraMs: ENTREGADO + 30 * DIA }), "ya_solicitado");
  });

  it("Un pedido que nunca se entregó (vencido o cancelado) deja pedir igual: la spec ata el plazo a la entrega, no al estado", () => {
    assert.equal(evaluarArrepentimiento({ ahoraMs: AHORA, arrepentimientoDias: DIAS }), "marcar");
  });

  it("Un reloj un poco atrasado (ahora antes de la entrega) no cierra el plazo", () => {
    assert.equal(
      evaluarArrepentimiento({ ahoraMs: ENTREGADO - 5 * DIA, entregadoEnMs: ENTREGADO, arrepentimientoDias: DIAS }),
      "marcar",
    );
  });
});

describe("limiteDeArrepentimientoMs y plazoDeArrepentimientoAbierto", () => {
  it("El límite es la entrega más los días; sin entrega o sin días no hay límite", () => {
    assert.equal(limiteDeArrepentimientoMs(ENTREGADO, DIAS), ENTREGADO + DIAS * DIA);
    assert.equal(limiteDeArrepentimientoMs(undefined, DIAS), undefined);
    assert.equal(limiteDeArrepentimientoMs(ENTREGADO, undefined), undefined);
  });

  it("El plazo está abierto hasta el límite inclusive", () => {
    const limite = ENTREGADO + DIAS * DIA;
    assert.equal(plazoDeArrepentimientoAbierto(limite, ENTREGADO, DIAS), true);
    assert.equal(plazoDeArrepentimientoAbierto(limite + 1, ENTREGADO, DIAS), false);
  });
});
