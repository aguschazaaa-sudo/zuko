// Tests de `cambiarEstado` contra el emulador de Firestore (tarea 7.2). Llaman al núcleo.
//
// Cada test lleva control positivo (algo tiene que pasar) y negativo (algo que no
// tiene que pasar, o un pedido parecido que no se toca). Los de concurrencia lanzan
// las llamadas a la vez y después miran el estado final en la base.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {HttpsError} from "firebase-functions/https";
import type {CambioDeEstado} from "../contratos/index.js";
import {ErrorDeDominio} from "../dominio/index.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  AHORA_MS,
  DIA_MS,
  MINUTO_MS,
  PLAZO_DE_PRUEBA_MIN,
  PRECIO,
  leerPedido,
  leerTransiciones,
  linea,
  milisDe,
  resolverTodas,
  sembrarAdmin,
  sembrarConfig,
  sembrarCupon,
  sembrarPedido,
  sembrarProducto,
  stockDe,
  usosDe,
} from "../test/vida-fixtures.js";
import {cambiarEstadoNucleo} from "./cambiarEstado.js";
import type {Contexto} from "./comun/llamada.js";

const PROYECTO = "demo-zuco-cambiarestado";
const db = dbEmulador(PROYECTO);
const admin1: Contexto = {uid: "admin-1", appCheck: false};
const admin2: Contexto = {uid: "admin-2", appCheck: false};
const TOTAL = 2 * PRECIO;

beforeEach(async () => {
  await limpiarEmulador(PROYECTO);
  await sembrarAdmin(db, "admin-1");
  await sembrarAdmin(db, "admin-2");
});
after(() => cerrarEmulador(PROYECTO));

const cambiar = (datos: CambioDeEstado, ctx: Contexto = admin1) => cambiarEstadoNucleo(db, ctx, datos, {ahoraMs: AHORA_MS});

/** Pasa sólo si se rechaza con ESE código del dominio (un rechazo por otra razón hace fallar el test). */
async function rechazaConCodigo(promesa: Promise<unknown>, codigo: string): Promise<void> {
  await assert.rejects(promesa, (error: unknown) => {
    assert.ok(error instanceof ErrorDeDominio, `tenía que ser un ErrorDeDominio y fue: ${String(error)}`);
    assert.equal(error.codigo, codigo);
    return true;
  });
}

/** Pasa sólo si se rechaza con un HttpsError de ESE código. */
async function rechazaHttps(promesa: Promise<unknown>, code: string): Promise<void> {
  await assert.rejects(promesa, (error: unknown) => {
    assert.ok(error instanceof HttpsError, `tenía que ser un HttpsError y fue: ${String(error)}`);
    assert.equal(error.code, code);
    return true;
  });
}

const lineasDe = (pedido: Record<string, unknown>) => pedido.lineas as Array<Record<string, unknown>>;

/** Un pedido pagado con la reserva activa y sin relojes: el estado normal después de pagar. */
const PAGADO = {estado: "pagado", reservaActiva: true, venceEn: null, reservaVenceEn: null};
/** Uno que se cayó: sin reserva y sin relojes. */
const VENCIDO_SIN_RESERVA = {estado: "vencido", reservaActiva: false, venceEn: null, reservaVenceEn: null};

describe("Una sola tabla de transiciones", () => {
  it("una transición inventada (esperando_pago a enviado) se rechaza y el pedido no cambia", async () => {
    await sembrarPedido(db, "p1");

    await rechazaConCodigo(cambiar({accion: "marcar_enviado", pedidoId: "p1"}), "transicion_invalida");

    assert.equal((await leerPedido(db, "p1")).estado, "esperando_pago");
    assert.equal((await leerTransiciones(db, "p1")).length, 0);
  });

  it("una transición válida (pagado a en_produccion) cambia el pedido y queda en el historial con quién, cuándo y por qué", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    const respuesta = await cambiar({accion: "iniciar_produccion", pedidoId: "p1", motivo: "Arranca la tanda"});

    assert.deepEqual(respuesta, {estado: "en_produccion", requiereRevision: false});
    assert.equal((await leerPedido(db, "p1")).estado, "en_produccion");
    const historial = await leerTransiciones(db, "p1");
    assert.equal(historial.length, 1);
    assert.equal(historial[0]?.de, "pagado");
    assert.equal(historial[0]?.a, "en_produccion");
    assert.equal(historial[0]?.quien, "admin-1");
    assert.equal(milisDe(historial[0]?.cuando), AHORA_MS);
    assert.match(String(historial[0]?.motivo), /Arranca la tanda/);
  });

  it("un pedido que no existe da not-found", async () => {
    await rechazaHttps(cambiar({accion: "iniciar_produccion", pedidoId: "no-existe"}), "not-found");
  });
});

describe("Quién puede cambiar un estado", () => {
  it("una cuenta sin habilitar y una llamada sin sesión se rechazan, y el pedido no cambia; un admin sí puede", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    await rechazaHttps(cambiar({accion: "iniciar_produccion", pedidoId: "p1"}, {uid: "intruso", appCheck: true}), "permission-denied");
    await rechazaHttps(cambiar({accion: "iniciar_produccion", pedidoId: "p1"}, {appCheck: true}), "unauthenticated");
    assert.equal((await leerPedido(db, "p1")).estado, "pagado");
    assert.equal((await leerTransiciones(db, "p1")).length, 0);

    // Control positivo: la misma llamada, de un admin, anda.
    await cambiar({accion: "iniciar_produccion", pedidoId: "p1"});
    assert.equal((await leerPedido(db, "p1")).estado, "en_produccion");
  });

  // El núcleo recibe `unknown`: primero se pregunta quién es, después qué manda.
  const BASURA: unknown[] = [undefined, null, "cancelar", {accion: "no-existe", pedidoId: 7}, {pedidoId: "p1"}];

  it("con datos basura, quien no es admin recibe permission-denied y nada de la forma de la entrada (el esquema no se mira antes)", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    for (const basura of BASURA) {
      // Una cuenta sin habilitar, y una llamada sin sesión: ninguna se entera de qué esperaba el esquema.
      await assert.rejects(cambiarEstadoNucleo(db, {uid: "intruso", appCheck: true}, basura, {ahoraMs: AHORA_MS}), (error: unknown) => {
        assert.ok(error instanceof HttpsError, `tenía que ser un HttpsError y fue: ${String(error)}`);
        assert.equal(error.code, "permission-denied");
        assert.equal(error.details, undefined);
        return true;
      });
      await assert.rejects(cambiarEstadoNucleo(db, {appCheck: true}, basura, {ahoraMs: AHORA_MS}), (error: unknown) => {
        assert.ok(error instanceof HttpsError);
        assert.equal(error.code, "unauthenticated");
        return true;
      });
    }
    assert.equal((await leerPedido(db, "p1")).estado, "pagado");
  });

  it("con datos basura, un admin recibe invalid-argument con los problemas del esquema, y no se escribe nada", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    for (const basura of BASURA) {
      await assert.rejects(cambiarEstadoNucleo(db, admin1, basura, {ahoraMs: AHORA_MS}), (error: unknown) => {
        assert.ok(error instanceof HttpsError, `tenía que ser un HttpsError y fue: ${String(error)}`);
        assert.equal(error.code, "invalid-argument");
        const problemas = (error.details as {problemas?: unknown[]} | undefined)?.problemas;
        assert.ok(Array.isArray(problemas) && problemas.length > 0, "tenía que traer los problemas del esquema");
        return true;
      });
    }
    assert.equal((await leerPedido(db, "p1")).estado, "pagado");
    assert.equal((await leerTransiciones(db, "p1")).length, 0);

    // Control positivo: con datos válidos, el mismo admin sí cambia el pedido.
    await cambiar({accion: "iniciar_produccion", pedidoId: "p1"});
    assert.equal((await leerPedido(db, "p1")).estado, "en_produccion");
  });
});

describe("Cancelar libera una sola vez", () => {
  it("cancelar un pedido pagado devuelve el stock una vez, y lo que se imprimió para él no vuelve solo", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    // 3 pedidas: 2 estaban impresas (apartadas) y 1 se iba a imprimir.
    await sembrarPedido(db, "p1", {...PAGADO, lineas: [linea("fig-a", "v1", 3, 2)]});

    const respuesta = await cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Se arrepintió"});

    assert.equal(respuesta.estado, "cancelado");
    // Control positivo: subió 2 (las apartadas), no 3.
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal((await leerPedido(db, "p1")).reservaActiva, false);

    // Cancelar de nuevo se rechaza y no suma otra vez.
    await rechazaConCodigo(cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Otra vez"}), "transicion_invalida");
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal((await leerTransiciones(db, "p1")).length, 1);
  });

  it("dos admins cancelan a la vez: un solo cambio y el stock sube una vez", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", PAGADO);

    const resultados = await resolverTodas([
      cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Uno"}, admin1),
      cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Otro"}, admin2),
    ]);

    assert.equal(resultados.filter((resultado) => resultado.ok).length, 1);
    const rechazada = resultados.find((resultado) => !resultado.ok);
    assert.ok(rechazada !== undefined && !rechazada.ok && rechazada.error instanceof ErrorDeDominio);
    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal((await leerTransiciones(db, "p1")).length, 1);
  });

  it("cancelar libera el uso del cupón, una vez", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarCupon(db, "PRUEBA", {usosReservados: 2, usosMaximos: 5});
    await sembrarPedido(db, "p1", {descuentos: [{tipo: "cupon", codigo: "PRUEBA", monto: 100000}]});

    await cambiar({accion: "cancelar", pedidoId: "p1", motivo: "No lo quiere"});
    assert.equal(await usosDe(db, "PRUEBA"), 1);

    await rechazaConCodigo(cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Otra vez"}), "transicion_invalida");
    assert.equal(await usosDe(db, "PRUEBA"), 1);
  });

  it("cancelar un pedido cuya reserva ya estaba soltada no suma stock (control negativo)", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 5}});
    await sembrarPedido(db, "mp", {medioPago: "mercadopago", reservaActiva: false, reservaVenceEn: null});

    await cambiar({accion: "cancelar", pedidoId: "mp", motivo: "Nunca pagó"});

    assert.equal(await stockDe(db, "fig-a", "v1"), 5);
    assert.equal((await leerPedido(db, "mp")).estado, "cancelado");
  });
});

describe("Entrar a pagado sin reserva vuelve a apartar", () => {
  it("pago tardío de algo que se repone: queda pagado con las unidades en aImprimir, sin revisión", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 0}}); // no limitada
    await sembrarProducto(db, "fig-b", {stock: {v1: 1}});
    await sembrarPedido(db, "sin-stock", VENCIDO_SIN_RESERVA);
    await sembrarPedido(db, "poco-stock", {...VENCIDO_SIN_RESERVA, lineas: [linea("fig-b", "v1", 2, 2)]});

    const respuesta = await cambiar({accion: "pago_tardio", pedidoId: "sin-stock", montoRecibido: TOTAL});

    assert.deepEqual(respuesta, {estado: "pagado", requiereRevision: false});
    const pedido = await leerPedido(db, "sin-stock");
    assert.equal(pedido.reservaActiva, true);
    assert.equal(lineasDe(pedido)[0]?.deStock, 0);
    assert.equal(lineasDe(pedido)[0]?.aImprimir, 2);
    assert.equal(await stockDe(db, "fig-a", "v1"), 0); // nunca negativo

    // Con 1 de 2 en stock: se toma 1 y se imprime 1.
    await cambiar({accion: "pago_tardio", pedidoId: "poco-stock", montoRecibido: TOTAL});
    const parcial = await leerPedido(db, "poco-stock");
    assert.equal(lineasDe(parcial)[0]?.deStock, 1);
    assert.equal(lineasDe(parcial)[0]?.aImprimir, 1);
    assert.equal(await stockDe(db, "fig-b", "v1"), 0);
  });

  it("dos pagos tardíos a la vez: un solo cambio y el stock baja una vez", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 5}});
    await sembrarPedido(db, "p1", VENCIDO_SIN_RESERVA);

    const resultados = await resolverTodas([
      cambiar({accion: "pago_tardio", pedidoId: "p1", montoRecibido: TOTAL}, admin1),
      cambiar({accion: "pago_tardio", pedidoId: "p1", montoRecibido: TOTAL}, admin2),
    ]);

    assert.equal(resultados.filter((resultado) => resultado.ok).length, 1);
    // Control positivo: bajó 2 (5 a 3). Control negativo: no bajó 4.
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    assert.equal((await leerTransiciones(db, "p1")).length, 1);
    assert.equal((await leerPedido(db, "p1")).reservaActiva, true);
  });

  it("pago tardío de una limitada agotada: pagado con requiereRevision, y el stock no se pasa a negativo", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 0}, limitada: true});
    await sembrarPedido(db, "p1", VENCIDO_SIN_RESERVA);

    const respuesta = await cambiar({accion: "pago_tardio", pedidoId: "p1", montoRecibido: TOTAL});

    assert.deepEqual(respuesta, {estado: "pagado", requiereRevision: true});
    const pedido = await leerPedido(db, "p1");
    assert.equal(pedido.requiereRevision, true);
    assert.match(String(pedido.motivoRevision), /limitada/i);
    assert.equal(await stockDe(db, "fig-a", "v1"), 0);
  });

  it("una limitada que todavía tiene stock al volver a apartar no frena el pedido (control negativo)", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 5}, limitada: true});
    await sembrarPedido(db, "p1", VENCIDO_SIN_RESERVA);

    const respuesta = await cambiar({accion: "pago_tardio", pedidoId: "p1", montoRecibido: TOTAL});

    assert.deepEqual(respuesta, {estado: "pagado", requiereRevision: false});
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
  });

  it("un pago que viene de un pedido cancelado queda siempre en revisión", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 5}});
    await sembrarPedido(db, "cancelado", {estado: "cancelado", reservaActiva: false, venceEn: null, reservaVenceEn: null});

    const respuesta = await cambiar({accion: "pago_tardio", pedidoId: "cancelado", montoRecibido: TOTAL});

    assert.deepEqual(respuesta, {estado: "pagado", requiereRevision: true});
    assert.match(String((await leerPedido(db, "cancelado")).motivoRevision), /cancelado/i);
    // Igual vuelve a apartar: la plata entró.
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
  });

  it("al volver a apartar con el cupón ya sin usos: se respeta, se cuenta y el pedido queda en revisión", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 5}});
    await sembrarCupon(db, "AGOTADO", {usosReservados: 1, usosMaximos: 1});
    await sembrarCupon(db, "CON-USOS", {usosReservados: 0, usosMaximos: 1});
    await sembrarPedido(db, "agotado", {
      ...VENCIDO_SIN_RESERVA,
      descuentos: [{tipo: "cupon", codigo: "AGOTADO", monto: 100000}],
    });
    await sembrarPedido(db, "con-usos", {
      ...VENCIDO_SIN_RESERVA,
      descuentos: [{tipo: "cupon", codigo: "CON-USOS", monto: 100000}],
    });

    const sinUsos = await cambiar({accion: "pago_tardio", pedidoId: "agotado", montoRecibido: TOTAL});
    const conUsos = await cambiar({accion: "pago_tardio", pedidoId: "con-usos", montoRecibido: TOTAL});

    assert.equal(sinUsos.requiereRevision, true);
    assert.equal(await usosDe(db, "AGOTADO"), 2);
    assert.equal(conUsos.requiereRevision, false); // control negativo
    assert.equal(await usosDe(db, "CON-USOS"), 1);
  });
});

describe("Confirmar una transferencia compara el monto", () => {
  it("un monto menor al total: pasa a pagado y queda frenado para revisar; un monto igual, no", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "menor", {estado: "comprobante_recibido", venceEn: null, reservaVenceEn: null});
    await sembrarPedido(db, "justo", {estado: "comprobante_recibido", venceEn: null, reservaVenceEn: null});

    const menor = await cambiar({accion: "confirmar_transferencia", pedidoId: "menor", montoRecibido: TOTAL - 1});
    const justo = await cambiar({accion: "confirmar_transferencia", pedidoId: "justo", montoRecibido: TOTAL});

    assert.deepEqual(menor, {estado: "pagado", requiereRevision: true});
    assert.deepEqual(justo, {estado: "pagado", requiereRevision: false});
    const pedido = await leerPedido(db, "menor");
    assert.equal(pedido.montoRecibido, TOTAL - 1);
    assert.match(String(pedido.motivoRevision), /monto/i);
    assert.equal((await leerPedido(db, "justo")).montoRecibido, TOTAL);
  });

  it("dos admins confirman a la vez: un solo cambio de estado y una sola reserva", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", {estado: "comprobante_recibido", venceEn: null, reservaVenceEn: null});

    const resultados = await resolverTodas([
      cambiar({accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: TOTAL}, admin1),
      cambiar({accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: TOTAL}, admin2),
    ]);

    assert.equal(resultados.filter((resultado) => resultado.ok).length, 1);
    const rechazada = resultados.find((resultado) => !resultado.ok);
    assert.ok(rechazada !== undefined && !rechazada.ok && rechazada.error instanceof ErrorDeDominio);
    assert.equal((await leerTransiciones(db, "p1")).length, 1);
    // La reserva ya estaba activa: confirmar no aparta de nuevo. El stock sigue en 3.
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    const pedido = await leerPedido(db, "p1");
    assert.equal(pedido.estado, "pagado");
    assert.equal(pedido.reservaActiva, true);
    assert.equal(pedido.requiereRevision, false);
  });

  it("un pedido de Mercado Pago no se confirma como transferencia (el medio de pago se verifica)", async () => {
    await sembrarPedido(db, "mp", {medioPago: "mercadopago"});
    await sembrarPedido(db, "tr");

    await rechazaConCodigo(
      cambiar({accion: "confirmar_transferencia", pedidoId: "mp", montoRecibido: TOTAL}),
      "transicion_invalida",
    );
    assert.equal((await leerPedido(db, "mp")).estado, "esperando_pago");
    // Control positivo: el mismo pedido por transferencia, sí.
    await cambiar({accion: "confirmar_transferencia", pedidoId: "tr", montoRecibido: TOTAL});
    assert.equal((await leerPedido(db, "tr")).estado, "pagado");
  });
});

describe("Rechazar un comprobante", () => {
  it("vuelve a esperando_pago con los relojes de la fecha original, y la reserva sigue apartada", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", {estado: "comprobante_recibido", venceEn: null, reservaVenceEn: null});

    const respuesta = await cambiar({accion: "rechazar_comprobante", pedidoId: "p1", motivo: "Ilegible"});

    assert.equal(respuesta.estado, "esperando_pago");
    const pedido = await leerPedido(db, "p1");
    // creadoEn (hace 2 días) + los minutos de plazo de la config de prueba.
    const esperado = AHORA_MS - 2 * DIA_MS + PLAZO_DE_PRUEBA_MIN * MINUTO_MS;
    assert.equal(milisDe(pedido.venceEn), esperado);
    assert.equal(milisDe(pedido.reservaVenceEn), esperado);
    assert.equal(pedido.reservaActiva, true);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
  });

  it("sin plazos cargados se niega y el pedido no cambia (falla cerrado)", async () => {
    await sembrarPedido(db, "p1", {estado: "comprobante_recibido", venceEn: null, reservaVenceEn: null});

    await rechazaConCodigo(
      cambiar({accion: "rechazar_comprobante", pedidoId: "p1", motivo: "Ilegible"}),
      "plazos_no_cargados",
    );

    assert.equal((await leerPedido(db, "p1")).estado, "comprobante_recibido");
    assert.equal((await leerTransiciones(db, "p1")).length, 0);
  });
});

describe("Un pedido frenado no avanza", () => {
  it("con requiereRevision no pasa a producción ni a listo; después de limpiarlo con motivo, sí", async () => {
    await sembrarPedido(db, "frenado", {...PAGADO, requiereRevision: true, motivoRevision: "El monto no coincide con el total"});
    await sembrarPedido(db, "libre", PAGADO);

    await rechazaConCodigo(cambiar({accion: "iniciar_produccion", pedidoId: "frenado"}), "requiere_revision");
    await rechazaConCodigo(cambiar({accion: "marcar_listo", pedidoId: "frenado"}), "requiere_revision");
    assert.equal((await leerPedido(db, "frenado")).estado, "pagado");
    // Control negativo: el que no está frenado pasa directo.
    await cambiar({accion: "iniciar_produccion", pedidoId: "libre"});
    assert.equal((await leerPedido(db, "libre")).estado, "en_produccion");

    const limpio = await cambiar({accion: "limpiar_revision", pedidoId: "frenado", motivo: "Hablé con quien compró"});
    assert.deepEqual(limpio, {estado: "pagado", requiereRevision: false});
    const pedido = await leerPedido(db, "frenado");
    assert.equal(pedido.requiereRevision, false);
    assert.equal(pedido.motivoRevision, undefined);
    // El evento queda en el historial con el estado repetido en `de` y `a`.
    const historial = await leerTransiciones(db, "frenado");
    assert.equal(historial.length, 1);
    assert.equal(historial[0]?.de, "pagado");
    assert.equal(historial[0]?.a, "pagado");
    assert.match(String(historial[0]?.motivo), /Hablé con quien compró/);

    await cambiar({accion: "iniciar_produccion", pedidoId: "frenado"});
    assert.equal((await leerPedido(db, "frenado")).estado, "en_produccion");
  });

  it("limpiar la revisión de un pedido que no está frenado se rechaza", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    await rechazaConCodigo(cambiar({accion: "limpiar_revision", pedidoId: "p1", motivo: "Por las dudas"}), "transicion_invalida");

    assert.equal((await leerTransiciones(db, "p1")).length, 0);
  });
});

describe("La entrega queda fechada", () => {
  it("al pasar de enviado a entregado el pedido guarda entregadoEn; al enviarlo, todavía no", async () => {
    await sembrarPedido(db, "listo", {...PAGADO, estado: "listo"});

    await cambiar({accion: "marcar_enviado", pedidoId: "listo", seguimiento: "CODIGO-1", costoReal: 350000});
    const enviado = await leerPedido(db, "listo");
    assert.equal(enviado.estado, "enviado");
    assert.equal(enviado.entregadoEn, undefined); // control negativo
    const despacho = (enviado.envio as {despacho?: {seguimiento?: unknown; costoReal?: unknown; fecha?: unknown}}).despacho;
    assert.equal(despacho?.seguimiento, "CODIGO-1");
    assert.equal(despacho?.costoReal, 350000);
    assert.equal(milisDe(despacho?.fecha), AHORA_MS);

    await cambiar({accion: "marcar_entregado", pedidoId: "listo"});
    const entregado = await leerPedido(db, "listo");
    assert.equal(entregado.estado, "entregado");
    assert.equal(milisDe(entregado.entregadoEn), AHORA_MS); // control positivo
  });
});

describe("Un paquete devuelto no suma stock solo", () => {
  it("enviado a devuelto no toca el stock; devuelto a cancelado cierra la reserva sin sumar", async () => {
    await sembrarProducto(db, "fig-a", {stock: {v1: 3}});
    await sembrarPedido(db, "p1", {...PAGADO, estado: "enviado"});

    const devuelto = await cambiar({accion: "marcar_devuelto", pedidoId: "p1", motivo: "Nadie lo retiró"});
    assert.equal(devuelto.estado, "devuelto");
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
    assert.equal((await leerPedido(db, "p1")).reservaActiva, true);

    const cancelado = await cambiar({accion: "cancelar", pedidoId: "p1", motivo: "Volvió y no se reenvía"});
    assert.equal(cancelado.estado, "cancelado");
    // Control positivo: la reserva se cerró. Control negativo: el stock NO subió.
    assert.equal((await leerPedido(db, "p1")).reservaActiva, false);
    assert.equal(await stockDe(db, "fig-a", "v1"), 3);
  });

  it("un devuelto se puede volver a enviar con otro código de seguimiento", async () => {
    await sembrarPedido(db, "p1", {...PAGADO, estado: "devuelto"});

    await cambiar({accion: "marcar_enviado", pedidoId: "p1", seguimiento: "OTRO-CODIGO"});

    const pedido = await leerPedido(db, "p1");
    assert.equal(pedido.estado, "enviado");
    assert.equal((pedido.envio as {despacho?: {seguimiento?: unknown}}).despacho?.seguimiento, "OTRO-CODIGO");
  });
});

describe("La devolución de la plata la registra un admin", () => {
  it("guarda el monto, el medio y la fecha, y deja el evento en el historial sin cambiar el estado", async () => {
    await sembrarPedido(db, "p1", PAGADO);

    const respuesta = await cambiar({
      accion: "registrar_devolucion_dinero",
      pedidoId: "p1",
      monto: 1500000,
      medio: "transferencia",
      fecha: "2027-01-14T15:00:00Z",
    });

    assert.equal(respuesta.estado, "pagado");
    const pedido = await leerPedido(db, "p1");
    const devolucion = pedido.devolucion as {monto?: unknown; medio?: unknown; fecha?: unknown};
    assert.equal(devolucion.monto, 1500000);
    assert.equal(devolucion.medio, "transferencia");
    assert.equal(milisDe(devolucion.fecha), Date.UTC(2027, 0, 14, 15, 0, 0));
    const historial = await leerTransiciones(db, "p1");
    assert.equal(historial.length, 1);
    assert.equal(historial[0]?.de, "pagado");
    assert.equal(historial[0]?.a, "pagado");
  });

  it("un segundo registro, una devolución mayor que lo cobrado o un pedido sin cobrar se rechazan", async () => {
    await sembrarPedido(db, "cobrado", PAGADO);
    await sembrarPedido(db, "sin-cobrar"); // esperando_pago
    const registro = {accion: "registrar_devolucion_dinero", medio: "transferencia", fecha: "2027-01-14T15:00:00Z"} as const;

    await rechazaConCodigo(cambiar({...registro, pedidoId: "cobrado", monto: TOTAL + 1}), "monto_invalido");
    await cambiar({...registro, pedidoId: "cobrado", monto: 1000});
    await rechazaConCodigo(cambiar({...registro, pedidoId: "cobrado", monto: 1000}), "transicion_invalida");
    await rechazaConCodigo(cambiar({...registro, pedidoId: "sin-cobrar", monto: 1000}), "transicion_invalida");

    assert.equal(((await leerPedido(db, "cobrado")).devolucion as {monto?: unknown}).monto, 1000);
    assert.equal((await leerPedido(db, "sin-cobrar")).devolucion, undefined);
  });
});
