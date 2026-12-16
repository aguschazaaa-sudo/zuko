// Tests de `vencerPedidos` contra el emulador de Firestore (tarea 6.3). Llaman al núcleo.
// El que más importa: que dos corridas a la vez no sumen dos veces el mismo stock.
//
// Cada test lleva control positivo (algo tiene que pasar) y negativo (algo que no
// tiene que pasar, o un pedido que no es el del caso y no se toca).

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {pedido as esquemaPedido} from "../contratos/index.js";
import {ErrorDeDominio, resolverEfectoDeReserva} from "../dominio/index.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  AHORA_MS,
  DIA_MS,
  MINUTO_MS,
  VENCIDO,
  leerPedido,
  leerTransiciones,
  linea,
  milisDe,
  pedidoBase,
  resolverTodas,
  sembrarAdmin,
  sembrarCupon,
  sembrarPedido,
  sembrarProducto,
  stockDe,
  ts,
  usosDe,
} from "../test/vida-fixtures.js";
import {cambiarEstadoNucleo} from "./cambiarEstado.js";
import {escribirReserva, leerReserva} from "./comun/reserva.js";
import {vencerPedidosNucleo} from "./vencerPedidos.js";

const PROYECTO = "demo-zuco-vencer";
const db = dbEmulador(PROYECTO);
const admin = {uid: "admin-1", appCheck: false};

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

const corrida = () => vencerPedidosNucleo(db, {ahoraMs: AHORA_MS});

async function rechazaConCodigo(promesa: Promise<unknown>, codigo: string): Promise<void> {
  await assert.rejects(promesa, (error: unknown) => {
    assert.ok(error instanceof ErrorDeDominio, "tenía que ser un ErrorDeDominio");
    assert.equal(error.codigo, codigo);
    return true;
  });
}

/**
 * El pago de Mercado Pago es de otro cambio; esto simula su parte sobre la reserva:
 * una transacción que entra a `pagado` y vuelve a apartar con las MISMAS piezas
 * (`leerReserva`/`escribirReserva`) que va a usar el pago de verdad.
 */
async function pagoSimuladoDeMercadoPago(pedidoId: string): Promise<void> {
  const ref = db.collection("pedidos").doc(pedidoId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const pedido = esquemaPedido.pick({reservaActiva: true, lineas: true, descuentos: true}).parse(snap.data());
    const efecto = resolverEfectoDeReserva("apartar", pedido.reservaActiva);
    const lectura = await leerReserva(db, tx, pedido, efecto);
    const reserva = escribirReserva(tx, lectura, pedido, efecto);
    tx.update(ref, {
      estado: "pagado",
      reservaActiva: reserva.reservaActiva,
      lineas: reserva.lineas,
      venceEn: null,
      reservaVenceEn: null,
    });
  });
}

describe("La semilla de los tests", () => {
  it("el pedido sembrado cumple el contrato (si no, los demás tests probarían sobre datos que no existen)", () => {
    const resultado = esquemaPedido.safeParse(pedidoBase());
    assert.equal(resultado.success, true);
  });
});

describe("Liberar tiene un solo efecto", () => {
  it("dos corridas a la vez sueltan el pedido una sola vez: el stock sube una vez y el cupón también", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarCupon(db, "PRUEBA", {usosReservados: 1, usosMaximos: 5});
    await sembrarPedido(db, "p1", {
      ...VENCIDO,
      descuentos: [{tipo: "cupon", codigo: "PRUEBA", monto: 100000}],
    });

    const resumenes = await Promise.all([corrida(), corrida()]);

    // Control positivo: se liberó (3 + las 2 apartadas = 5). Control negativo: no 7.
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal(await usosDe(db, "PRUEBA"), 0);
    const pedido = await leerPedido(db, "p1");
    assert.equal(pedido.estado, "vencido");
    assert.equal(pedido.reservaActiva, false);
    assert.equal(pedido.venceEn, null);
    assert.equal(pedido.reservaVenceEn, null);
    // Una sola transición en el historial, y entre las dos corridas, un solo vencido.
    const historial = await leerTransiciones(db, "p1");
    assert.equal(historial.length, 1);
    assert.equal(historial[0]?.quien, "sistema");
    assert.equal(historial[0]?.de, "esperando_pago");
    assert.equal(historial[0]?.a, "vencido");
    assert.equal(resumenes[0].vencidos + resumenes[1].vencidos, 1);

    // Una tercera corrida, más tarde, tampoco suma.
    await corrida();
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal(await usosDe(db, "PRUEBA"), 0);
  });

  it("un pedido que no venció no se toca (control negativo de la corrida)", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "vigente", {
      venceEn: ts(AHORA_MS + MINUTO_MS),
      reservaVenceEn: ts(AHORA_MS + MINUTO_MS),
    });

    const resumen = await corrida();

    assert.equal(resumen.candidatos, 0);
    assert.equal(resumen.vencidos + resumen.soltadas, 0);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    const pedido = await leerPedido(db, "vigente");
    assert.equal(pedido.estado, "esperando_pago");
    assert.equal(pedido.reservaActiva, true);
    assert.equal((await leerTransiciones(db, "vigente")).length, 0);
  });
});

describe("La pre-reserva de Mercado Pago", () => {
  it("vence: el stock vuelve, reservaActiva queda en false y el pedido sigue en esperando_pago", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarProducto(db, "fig-b", {stock: {v1: 7}});
    await sembrarPedido(db, "mp-vencida", {
      medioPago: "mercadopago",
      reservaVenceEn: ts(AHORA_MS - MINUTO_MS),
      venceEn: ts(AHORA_MS + DIA_MS),
    });
    // Control negativo: otra pre-reserva que todavía no venció.
    await sembrarPedido(db, "mp-vigente", {
      medioPago: "mercadopago",
      lineas: [linea("fig-b", "v1", 1, 1)],
      reservaVenceEn: ts(AHORA_MS + 5 * MINUTO_MS),
      venceEn: ts(AHORA_MS + DIA_MS),
    });

    const resumen = await corrida();

    assert.equal(resumen.soltadas, 1);
    assert.equal(resumen.vencidos, 0);
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    const pedido = await leerPedido(db, "mp-vencida");
    assert.equal(pedido.estado, "esperando_pago");
    assert.equal(pedido.reservaActiva, false);
    assert.equal(pedido.reservaVenceEn, null);
    // El pedido sigue cayéndose a su hora: `venceEn` no se tocó.
    assert.equal(milisDe(pedido.venceEn), AHORA_MS + DIA_MS);
    const historial = await leerTransiciones(db, "mp-vencida");
    assert.equal(historial.length, 1);
    assert.equal(historial[0]?.de, "esperando_pago");
    assert.equal(historial[0]?.a, "esperando_pago");

    // La que no venció, intacta.
    assert.equal(await stockDe(db, "fig-b", "v1"), 7);
    assert.equal((await leerPedido(db, "mp-vigente")).reservaActiva, true);

    // Y una segunda corrida no la suelta otra vez.
    await corrida();
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
  });
});

describe("Pagan mientras se suelta la reserva", () => {
  it("un admin confirma la transferencia en el mismo momento en que corre vencerPedidos: el stock queda bien y nunca negativo", async () => {
    await sembrarAdmin(db, "admin-1");
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", VENCIDO);

    const resultados = await resolverTodas<unknown>([
      cambiarEstadoNucleo(
        db,
        admin,
        {accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: 3000000},
        {ahoraMs: AHORA_MS},
      ),
      corrida(),
    ]);
    const confirmacion = resultados[0];
    // La corrida de vencimientos no falla nunca por esta carrera.
    assert.equal(resultados[1]?.ok, true);

    const pedido = await leerPedido(db, "p1");
    const stock = await stockDe(db, "fig-a", "v1");
    assert.ok(stock >= 0, "el stock nunca es negativo");
    if (pedido.estado === "pagado") {
      // Ganó el pago: la reserva sigue apartada, no se liberó ni se apartó dos veces.
      assert.equal(confirmacion?.ok, true);
      assert.equal(stock, 3);
      assert.equal(pedido.reservaActiva, true);
    } else {
      // Ganó el vencimiento: se liberó una vez y el pago llegó tarde, así que se rechazó.
      assert.equal(pedido.estado, "vencido");
      assert.equal(confirmacion?.ok, false);
      assert.equal(stock, 5);
      assert.equal(pedido.reservaActiva, false);
    }
    // Entre las dos, una sola transición registrada.
    assert.equal((await leerTransiciones(db, "p1")).length, 1);
  });

  it("si el pago entra primero, vencerPedidos ya no libera nada (orden uno)", async () => {
    await sembrarAdmin(db, "admin-1");
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", VENCIDO);

    await cambiarEstadoNucleo(
      db,
      admin,
      {accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: 3000000},
      {ahoraMs: AHORA_MS},
    );
    const resumen = await corrida();

    assert.equal(resumen.vencidos + resumen.soltadas, 0);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    assert.equal((await leerPedido(db, "p1")).estado, "pagado");
  });

  it("si vencerPedidos entra primero, el pago se rechaza y el stock volvió una sola vez (orden dos)", async () => {
    await sembrarAdmin(db, "admin-1");
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", VENCIDO);

    await corrida();
    await rechazaConCodigo(
      cambiarEstadoNucleo(
        db,
        admin,
        {accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: 3000000},
        {ahoraMs: AHORA_MS},
      ),
      "transicion_invalida",
    );

    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal((await leerPedido(db, "p1")).estado, "vencido");
  });

  it("el pago de Mercado Pago entra mientras se suelta la pre-reserva: el stock termina como al principio", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "mp", {
      medioPago: "mercadopago",
      reservaVenceEn: ts(AHORA_MS - MINUTO_MS),
      venceEn: ts(AHORA_MS + DIA_MS),
    });

    await Promise.all([corrida(), pagoSimuladoDeMercadoPago("mp")]);

    // Gane quien gane (soltar y volver a apartar, o apartar y no soltar), la reserva
    // es una sola: el pedido pagado tiene sus 2 unidades y el stock vuelve a 3.
    const pedido = await leerPedido(db, "mp");
    assert.equal(pedido.estado, "pagado");
    assert.equal(pedido.reservaActiva, true);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
  });

  it("Mercado Pago, en orden: soltar primero (stock 5) y pagar después (stock 3 otra vez)", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "mp", {
      medioPago: "mercadopago",
      reservaVenceEn: ts(AHORA_MS - MINUTO_MS),
      venceEn: ts(AHORA_MS + DIA_MS),
    });

    await corrida();
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);

    await pagoSimuladoDeMercadoPago("mp");
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    const pedido = await leerPedido(db, "mp");
    assert.equal(pedido.reservaActiva, true);
    const lineas = pedido.lineas as Array<Record<string, unknown>>;
    assert.equal(lineas[0]?.deStock, 2);
    assert.equal(lineas[0]?.aImprimir, 0);
  });
});

describe("Un pedido con comprobante no vence", () => {
  it("comprobante_recibido con las 72 horas pasadas sigue igual, con su stock apartado", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarProducto(db, "fig-b", {stock: {v1: 3}});
    // Hasta con los relojes (mal) puestos en el pasado y la reserva activa: el estado manda.
    await sembrarPedido(db, "con-comprobante", {estado: "comprobante_recibido", ...VENCIDO});
    // Control positivo: un esperando_pago igual de vencido, en la misma corrida, sí se procesa.
    await sembrarPedido(db, "sin-comprobante", {lineas: [linea("fig-b", "v1", 2, 2)], ...VENCIDO});

    const resumen = await corrida();

    assert.equal(resumen.vencidos, 1);
    const firme = await leerPedido(db, "con-comprobante");
    assert.equal(firme.estado, "comprobante_recibido");
    assert.equal(firme.reservaActiva, true);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    assert.equal((await leerTransiciones(db, "con-comprobante")).length, 0);

    assert.equal((await leerPedido(db, "sin-comprobante")).estado, "vencido");
    assert.equal(await stockDe(db, "fig-b", "v1"), 5);
  });
});

describe("Liberar hacia una variante apagada", () => {
  it("la variante se saltea, se registra, y el pedido igual pasa a vencido", async () => {
    // fig-a: v1 apagada, v2 prendida. fig-off: el producto entero apagado. fig-gone: no existe.
    await sembrarProducto(db, "fig-a", {stock: {v1: 3, v2: 4}, apagadas: ["v1"]});
    await sembrarProducto(db, "fig-off", {stock: {v1: 6}, activo: false});
    await sembrarPedido(db, "con-apagada", {
      ...VENCIDO,
      lineas: [linea("fig-a", "v1", 2, 2), linea("fig-a", "v2", 1, 1)],
    });
    await sembrarPedido(db, "producto-apagado", {...VENCIDO, lineas: [linea("fig-off", "v1", 1, 1)]});
    await sembrarPedido(db, "producto-borrado", {...VENCIDO, lineas: [linea("fig-gone", "v1", 1, 1)]});

    const resumen = await corrida();

    // Los tres pasaron a vencido y la corrida no registró ningún error.
    assert.equal(resumen.errores, 0);
    assert.equal(resumen.vencidos, 3);
    for (const id of ["con-apagada", "producto-apagado", "producto-borrado"]) {
      const pedido = await leerPedido(db, id);
      assert.equal(pedido.estado, "vencido", id);
      assert.equal(pedido.reservaActiva, false, id);
    }
    // Control positivo: la variante prendida del mismo pedido recibió sus unidades.
    assert.equal(await stockDe(db, "fig-a", "v2"), 5);
    // Control negativo: las apagadas no recibieron nada.
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    assert.equal(await stockDe(db, "fig-off", "v1"), 6);
    // Quedó registrado en el historial.
    const historial = await leerTransiciones(db, "con-apagada");
    assert.equal(historial.length, 1);
    assert.match(String(historial[0]?.motivo), /Stock no devuelto/);
  });
});

describe("Un error en un pedido no frena a los demás", () => {
  it("un pedido roto se cuenta como error, se aparta para revisar y el resto se procesa igual", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "roto", {...VENCIDO, lineas: "esto no es una lista de líneas"});
    await sembrarPedido(db, "sano", VENCIDO);

    const resumen = await corrida();

    assert.equal(resumen.errores, 1);
    assert.equal(resumen.enRevision, 1);
    assert.equal(resumen.vencidos, 1);
    assert.equal((await leerPedido(db, "sano")).estado, "vencido");
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    // El roto no se vence (no se sabe qué stock devolver) ni se le toca el stock: queda
    // frenado para que una persona lo mire, y sin relojes para no volver a salir en la consulta.
    const roto = await leerPedido(db, "roto");
    assert.equal(roto.estado, "esperando_pago");
    assert.equal(roto.requiereRevision, true);
    assert.match(String(roto.motivoRevision), /No se pudo leer el pedido/);
    assert.equal(roto.venceEn, null);
    assert.equal(roto.reservaVenceEn, null);
    assert.equal((await leerTransiciones(db, "roto")).length, 0);

    // Y la corrida siguiente ya no lo trae: no vuelve a ser un error en cada corrida.
    const siguiente = await corrida();
    assert.equal(siguiente.candidatos, 0);
    assert.equal(siguiente.errores, 0);
  });

  it("200 pedidos rotos con el reloj más viejo no tapan para siempre a uno sano: la corrida siguiente lo procesa", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    // Más rotos que lo que cabe en una consulta (el lote es de 200), todos más viejos que el sano.
    const lote = db.batch();
    for (let i = 0; i < 200; i += 1) {
      const reloj = ts(AHORA_MS - 2 * DIA_MS + i * 1000);
      lote.set(
        db.collection("pedidos").doc(`roto-${String(i).padStart(3, "0")}`),
        pedidoBase({venceEn: reloj, reservaVenceEn: reloj, lineas: "esto no es una lista de líneas"}),
      );
    }
    await lote.commit();
    await sembrarPedido(db, "sano", VENCIDO);

    // Primera corrida: los 200 más viejos son los rotos. Se apartan, y el sano queda afuera del lote.
    const primera = await corrida();
    assert.equal(primera.enRevision, 200);
    assert.equal(primera.vencidos, 0);
    assert.equal((await leerPedido(db, "sano")).estado, "esperando_pago");

    // Segunda corrida: los rotos ya no están en la consulta, y el sano se procesa.
    // (Con el código anterior los 200 rotos volvían a salir primero, para siempre.)
    const segunda = await corrida();
    assert.equal(segunda.errores, 0);
    assert.equal(segunda.vencidos, 1);
    assert.equal((await leerPedido(db, "sano")).estado, "vencido");
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    // Control negativo: ningún roto se vencía ni quedó sin apartar.
    const ultimo = await leerPedido(db, "roto-199");
    assert.equal(ultimo.estado, "esperando_pago");
    assert.equal(ultimo.requiereRevision, true);
  });
});
