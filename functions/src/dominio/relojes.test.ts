// Tests de los relojes (tarea 4.4). Los plazos son de prueba: no son datos del negocio.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Plazos, Preventa } from "../contratos/index.js";
import { AHORA, HORA, MINUTO, instanteDe, rechazaCon } from "./ayudas-de-prueba.js";
import {
  calcularFechaPrometida,
  calcularRelojes,
  debeSoltarReserva,
  debeVencerPedido,
  type RelojesDelPedido,
} from "./relojes.js";

// 4320 minutos son 72 horas: el dato de prueba de la transferencia (en producción sale de config/tienda).
const plazosDePrueba: Plazos = {
  transferencia: { reservaMinutos: 4320, pedidoMinutos: 4320 },
  mercadopago: { reservaMinutos: 15, pedidoMinutos: 1440 },
};

describe("calcularRelojes", () => {
  it("Un pedido por transferencia: los dos relojes quedan 72 horas después", () => {
    const relojes = calcularRelojes("transferencia", plazosDePrueba, AHORA);
    assert.equal(relojes.reservaVenceEnMs, AHORA + 72 * HORA);
    assert.equal(relojes.venceEnMs, AHORA + 72 * HORA);
  });

  it("Un pedido por Mercado Pago con 15 minutos de pre-reserva: la reserva vence antes que el pedido", () => {
    const relojes = calcularRelojes("mercadopago", plazosDePrueba, AHORA);
    assert.equal(relojes.reservaVenceEnMs, AHORA + 15 * MINUTO);
    assert.ok(relojes.venceEnMs > relojes.reservaVenceEnMs);
    assert.equal(relojes.venceEnMs, AHORA + 1440 * MINUTO);
  });

  it("Mercado Pago sin plazos cargados se rechaza (control positivo: transferencia, con los mismos plazos, pasa)", () => {
    const soloTransferencia: Plazos = { transferencia: plazosDePrueba.transferencia };
    rechazaCon("plazos_no_cargados", () => calcularRelojes("mercadopago", soloTransferencia, AHORA));
    assert.equal(calcularRelojes("transferencia", soloTransferencia, AHORA).venceEnMs, AHORA + 72 * HORA);
  });

  it("Sin config de plazos, ningún medio se acepta", () => {
    rechazaCon("plazos_no_cargados", () => calcularRelojes("transferencia", undefined, AHORA));
    rechazaCon("plazos_no_cargados", () => calcularRelojes("mercadopago", {}, AHORA));
  });

  it("Plazos que no cierran se rechazan: la reserva no puede durar más que el pedido, ni haber minutos con coma", () => {
    const reservaLarga: Plazos = { transferencia: { reservaMinutos: 100, pedidoMinutos: 50 } };
    rechazaCon("plazos_invalidos", () => calcularRelojes("transferencia", reservaLarga, AHORA));
    const conComa: Plazos = { transferencia: { reservaMinutos: 1.5, pedidoMinutos: 50 } };
    rechazaCon("plazos_invalidos", () => calcularRelojes("transferencia", conComa, AHORA));
    const enCero: Plazos = { transferencia: { reservaMinutos: 0, pedidoMinutos: 50 } };
    rechazaCon("plazos_invalidos", () => calcularRelojes("transferencia", enCero, AHORA));
  });

  it("Al rechazar un comprobante, los relojes vuelven con la fecha original: desde la creación del pedido", () => {
    const creadoEn = AHORA - 80 * HORA; // el comprobante estuvo tanto tiempo en la bandeja que ya pasaron 72 horas
    const relojes = calcularRelojes("transferencia", plazosDePrueba, creadoEn);
    assert.equal(relojes.venceEnMs, creadoEn + 72 * HORA);
    // Ya pasó: vencerPedidos lo toma en su próxima corrida.
    assert.ok(relojes.venceEnMs < AHORA);
  });

  it("Es determinista: no lee el reloj", () => {
    assert.deepEqual(
      calcularRelojes("transferencia", plazosDePrueba, AHORA),
      calcularRelojes("transferencia", plazosDePrueba, AHORA),
    );
  });
});

describe("calcularFechaPrometida", () => {
  const FECHA = Date.UTC(2027, 1, 10); // 2027-02-10
  const prendida: Preventa = { activa: true, fechaEntrega: instanteDe(FECHA) };
  const apagada: Preventa = { activa: false, fechaEntrega: null };
  const sinImprimir = [{ aImprimir: 0 }, { aImprimir: 0 }];
  const conImprimir = [{ aImprimir: 0 }, { aImprimir: 1 }];

  it("Comprar durante la preventa una unidad sin stock: el pedido guarda la fecha", () => {
    assert.equal(calcularFechaPrometida(prendida, conImprimir), FECHA);
  });

  it("Comprar algo impreso durante la preventa: sin fecha", () => {
    assert.equal(calcularFechaPrometida(prendida, sinImprimir), undefined);
  });

  it("Comprar algo sin stock con la preventa apagada: sin fecha", () => {
    assert.equal(calcularFechaPrometida(apagada, conImprimir), undefined);
    assert.equal(calcularFechaPrometida(undefined, conImprimir), undefined);
  });

  it("Una preventa prendida sin fecha no promete nada", () => {
    // El contrato ya no deja guardarla así; el dominio igual no inventa una fecha.
    assert.equal(calcularFechaPrometida({ activa: true, fechaEntrega: null }, conImprimir), undefined);
  });
});

describe("qué le toca a vencerPedidos", () => {
  const pedido = (campos: Partial<RelojesDelPedido>): RelojesDelPedido => ({
    estado: "esperando_pago",
    reservaActiva: true,
    reservaVenceEnMs: AHORA,
    venceEnMs: AHORA,
    ...campos,
  });

  it("Vence la pre-reserva de Mercado Pago: se suelta la reserva, el pedido no vence", () => {
    const mp = pedido({ reservaVenceEnMs: AHORA - 1, venceEnMs: AHORA + 23 * HORA });
    assert.equal(debeSoltarReserva(mp, AHORA), true);
    assert.equal(debeVencerPedido(mp, AHORA), false);
  });

  it("El borde: a la hora justa ya venció, un milisegundo antes no", () => {
    const vencePorReloj = pedido({ reservaVenceEnMs: AHORA, venceEnMs: AHORA });
    assert.equal(debeSoltarReserva(vencePorReloj, AHORA), true);
    assert.equal(debeVencerPedido(vencePorReloj, AHORA), true);
    assert.equal(debeSoltarReserva(vencePorReloj, AHORA - 1), false);
    assert.equal(debeVencerPedido(vencePorReloj, AHORA - 1), false);
  });

  it("Una reserva ya soltada no se suelta otra vez", () => {
    assert.equal(debeSoltarReserva(pedido({ reservaActiva: false }), AHORA + HORA), false);
    // Pero el pedido sigue pudiendo caerse por su otro reloj.
    assert.equal(debeVencerPedido(pedido({ reservaActiva: false }), AHORA + HORA), true);
  });

  it("Un pedido con comprobante no vence ni suelta nada, pasen las horas que pasen (control negativo)", () => {
    // Un comprobante recibido tiene los relojes vacíos; y aunque tuviera uno viejo, el estado lo protege.
    const conComprobante = pedido({ estado: "comprobante_recibido", reservaVenceEnMs: null, venceEnMs: null });
    assert.equal(debeSoltarReserva(conComprobante, AHORA + 1000 * HORA), false);
    assert.equal(debeVencerPedido(conComprobante, AHORA + 1000 * HORA), false);
    const conRelojViejo = pedido({ estado: "comprobante_recibido", reservaVenceEnMs: 1, venceEnMs: 1 });
    assert.equal(debeSoltarReserva(conRelojViejo, AHORA), false);
    assert.equal(debeVencerPedido(conRelojViejo, AHORA), false);
  });

  it("Un pedido pagado o cancelado, con un reloj viejo, tampoco se toca", () => {
    for (const estado of ["pagado", "cancelado", "vencido", "en_produccion"] as const) {
      const p = pedido({ estado, reservaVenceEnMs: 1, venceEnMs: 1 });
      assert.equal(debeSoltarReserva(p, AHORA), false, estado);
      assert.equal(debeVencerPedido(p, AHORA), false, estado);
    }
  });

  it("Sin relojes (null) no hay nada que vencer", () => {
    const firme = pedido({ reservaVenceEnMs: null, venceEnMs: null });
    assert.equal(debeSoltarReserva(firme, AHORA + 1000 * HORA), false);
    assert.equal(debeVencerPedido(firme, AHORA + 1000 * HORA), false);
  });
});
