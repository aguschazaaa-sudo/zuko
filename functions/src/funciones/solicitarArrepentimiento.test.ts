// Tests de `solicitarArrepentimiento` contra el emulador de Firestore (tarea 8.3). Llaman al núcleo.
// Lo que más importa: PIDE, no cancela. Marcar no cambia el estado ni toca el stock, y pedirlo
// dos veces (o dos a la vez) deja una sola marca y una sola entrada en el historial.
//
// `arrepentimientoDias` vale 10 en estos tests porque es el dato de ejemplo del diseño; el dominio
// no lo trae hardcodeado (TODO(dato): lo carga Agus en `config/tienda`).

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/https";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {AHORA_MS, DIA_MS, pedidoSembrado, sembrarPedido, tokenConUnCaracterCambiado} from "../test/seguimiento-fixtures.js";
import {hashDeToken} from "./comun/token.js";
import {solicitarArrepentimientoNucleo} from "./solicitarArrepentimiento.js";

const PROYECTO = "demo-zuco-arrepentimiento";
const db = dbEmulador(PROYECTO);
const sinLogin = {appCheck: true};

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

async function cargarConfig(arrepentimientoDias?: number): Promise<void> {
  await db.collection("config").doc("tienda").set({
    plazos: {},
    preventa: {activa: false, fechaEntrega: null},
    ...(arrepentimientoDias === undefined ? {} : {arrepentimientoDias}),
  });
}

async function leerPedido(id = "pedido-1"): Promise<Record<string, unknown>> {
  const documento = await db.collection("pedidos").doc(id).get();
  assert.ok(documento.exists, `el pedido ${id} tendría que existir`);
  return documento.data() as Record<string, unknown>;
}

async function historial(id = "pedido-1"): Promise<Array<Record<string, unknown>>> {
  const consulta = await db.collection("pedidos").doc(id).collection("transiciones").get();
  return consulta.docs.map((documento) => documento.data());
}

/** El pedido tal como lo ve JSON: sirve para comparar "antes" y "después" campo por campo. */
function foto(datos: Record<string, unknown>): string {
  return JSON.stringify(datos);
}

function solicitadoEnMs(datos: Record<string, unknown>): number | undefined {
  const arrepentimiento = datos.arrepentimiento as {solicitadoEn?: Timestamp} | undefined;
  return arrepentimiento?.solicitadoEn?.toMillis();
}

describe("solicitarArrepentimiento: marcar", () => {
  it("un pedido pagado queda marcado, SIGUE pagado y deja una entrada en el historial", async () => {
    const {token} = await sembrarPedido(db);
    await cargarConfig(10);
    const antes = await leerPedido();
    // Control positivo del "antes": no había nada.
    assert.equal(antes.arrepentimiento, undefined);
    assert.equal(antes.requiereRevision, false);
    assert.deepStrictEqual(await historial(), []);

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    assert.deepStrictEqual(respuesta, {resultado: "solicitado"});
    const despues = await leerPedido();
    assert.equal(solicitadoEnMs(despues), AHORA_MS);
    assert.equal(despues.estado, "pagado", "marcar no cambia el estado");
    assert.equal(despues.requiereRevision, true);
    assert.equal(typeof despues.motivoRevision, "string");
    assert.match(despues.motivoRevision as string, /arrepentimiento/i);

    const eventos = await historial();
    assert.equal(eventos.length, 1);
    const evento = eventos[0] as Record<string, unknown>;
    assert.equal(evento.de, "pagado");
    assert.equal(evento.a, "pagado", "un evento sin cambio de estado lleva el mismo estado en de y a");
    assert.equal(evento.quien, "comprador");
    assert.equal((evento.cuando as Timestamp).toMillis(), AHORA_MS);
  });

  it("no cambia el estado, el stock, la reserva ni la plata: sólo cambian los cuatro campos del arrepentimiento", async () => {
    // Un pedido con reserva activa: si marcar liberara algo, se vería acá.
    const {token} = await sembrarPedido(db, {
      reservaActiva: true,
      venceEn: Timestamp.fromMillis(AHORA_MS + DIA_MS),
      reservaVenceEn: Timestamp.fromMillis(AHORA_MS + DIA_MS),
      estado: "esperando_pago",
    });
    await db.collection("productos").doc("fig-castor").set({
      nombre: "Castor sentado",
      variantes: {"v-verde": {stock: 7, precio: 1234500, activa: true}},
    });
    await db.collection("cupones").doc("PROMO").set({activo: true, usosReservados: 1});
    await cargarConfig(10);
    const pedidoAntes = await leerPedido();
    const productoAntes = (await db.collection("productos").doc("fig-castor").get()).data();
    const cuponAntes = (await db.collection("cupones").doc("PROMO").get()).data();

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});
    assert.equal(respuesta.resultado, "solicitado"); // control positivo: sí marcó

    const pedidoDespues = await leerPedido();
    const cambiaron = Object.keys({...pedidoAntes, ...pedidoDespues}).filter(
      (campo) => JSON.stringify(pedidoAntes[campo]) !== JSON.stringify(pedidoDespues[campo]),
    );
    assert.deepStrictEqual(cambiaron.sort(), ["actualizadoEn", "arrepentimiento", "motivoRevision", "requiereRevision"]);
    assert.equal(pedidoDespues.estado, "esperando_pago");
    assert.equal(pedidoDespues.reservaActiva, true);
    // El stock y el cupón, intactos.
    assert.deepStrictEqual((await db.collection("productos").doc("fig-castor").get()).data(), productoAntes);
    assert.deepStrictEqual((await db.collection("cupones").doc("PROMO").get()).data(), cuponAntes);
  });

  it("si el pedido ya estaba frenado por otra razón, esa razón no se pierde", async () => {
    const {token} = await sembrarPedido(db, {requiereRevision: true, motivoRevision: "El monto no coincide con el total"});
    await cargarConfig(10);

    await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    const motivo = (await leerPedido()).motivoRevision as string;
    assert.match(motivo, /arrepentimiento/i);
    assert.match(motivo, /El monto no coincide con el total/);
    assert.ok(motivo.length <= 200);
  });

  it("una caja sorpresa se marca igual", async () => {
    const lineaCaja = {
      productoId: "caja-sorpresa", varianteId: "v-unica", tipo: "caja", nombre: "Caja sorpresa",
      precioUnitario: 987600, cantidad: 1, deStock: 1, aImprimir: 0,
    };
    const {token} = await sembrarPedido(db, {lineas: [lineaCaja]});
    await cargarConfig(10);

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    assert.deepStrictEqual(respuesta, {resultado: "solicitado"});
    assert.equal(solicitadoEnMs(await leerPedido()), AHORA_MS);
    assert.equal((await historial()).length, 1);
  });
});

describe("solicitarArrepentimiento: una sola vez", () => {
  it("pedirlo dos veces deja una marca, la misma fecha y una entrada en el historial", async () => {
    const {token} = await sembrarPedido(db);
    await cargarConfig(10);

    const primera = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});
    const marcaDeLaPrimera = solicitadoEnMs(await leerPedido());
    const segunda = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS + 3 * DIA_MS});

    assert.equal(primera.resultado, "solicitado"); // control positivo: la primera sí marca
    assert.equal(segunda.resultado, "ya_solicitado");
    assert.equal(solicitadoEnMs(await leerPedido()), marcaDeLaPrimera, "la fecha no se reescribe");
    assert.equal(marcaDeLaPrimera, AHORA_MS);
    assert.equal((await historial()).length, 1);
  });

  it("dos llamadas a la vez: una sola marca y una sola entrada en el historial", async () => {
    const {token} = await sembrarPedido(db);
    await cargarConfig(10);

    const resultados = await Promise.allSettled(
      [0, 1, 2].map((n) => solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS + n * 1000})),
    );

    const respuestas = resultados.map((r) => {
      assert.equal(r.status, "fulfilled", `una llamada falló: ${r.status === "rejected" ? String(r.reason) : ""}`);
      return r.status === "fulfilled" ? r.value.resultado : "";
    });
    assert.equal(respuestas.filter((r) => r === "solicitado").length, 1, "exactamente una marca");
    assert.equal(respuestas.filter((r) => r === "ya_solicitado").length, 2, "las demás ven la marca");
    const marca = solicitadoEnMs(await leerPedido());
    assert.ok(marca !== undefined && marca >= AHORA_MS && marca <= AHORA_MS + 2000);
    assert.equal((await historial()).length, 1);
  });
});

describe("solicitarArrepentimiento: el plazo", () => {
  it("dentro del plazo (4 de 10 días desde la entrega): queda marcado", async () => {
    const {token} = await sembrarPedido(db, {estado: "entregado", entregadoEn: Timestamp.fromMillis(AHORA_MS - 4 * DIA_MS)});
    await cargarConfig(10);

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    assert.deepStrictEqual(respuesta, {resultado: "solicitado"});
    assert.equal(solicitadoEnMs(await leerPedido()), AHORA_MS);
    assert.equal((await leerPedido()).estado, "entregado");
  });

  it("fuera del plazo (15 de 10 días): rechaza y no escribe NADA", async () => {
    const {token} = await sembrarPedido(db, {estado: "entregado", entregadoEn: Timestamp.fromMillis(AHORA_MS - 15 * DIA_MS)});
    await cargarConfig(10);
    const antes = foto(await leerPedido());

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    assert.deepStrictEqual(respuesta, {resultado: "plazo_vencido"});
    assert.equal(foto(await leerPedido()), antes, "el pedido no cambió ni en `actualizadoEn`");
    assert.deepStrictEqual(await historial(), []);
  });

  it("el borde: a los 10 días justos todavía se puede; un milisegundo después, no", async () => {
    const entregado = AHORA_MS - 10 * DIA_MS;
    const enElLimite = await sembrarPedido(db, {estado: "entregado", entregadoEn: Timestamp.fromMillis(entregado)}, "en-el-limite");
    const pasado = await sembrarPedido(db, {estado: "entregado", entregadoEn: Timestamp.fromMillis(entregado)}, "pasado");
    await cargarConfig(10);

    const dentro = await solicitarArrepentimientoNucleo(db, sinLogin, {token: enElLimite.token}, {ahoraMs: AHORA_MS});
    const fuera = await solicitarArrepentimientoNucleo(db, sinLogin, {token: pasado.token}, {ahoraMs: AHORA_MS + 1});

    assert.equal(dentro.resultado, "solicitado");
    assert.equal(fuera.resultado, "plazo_vencido");
    assert.equal(solicitadoEnMs(await leerPedido("en-el-limite")), AHORA_MS);
    assert.equal(solicitadoEnMs(await leerPedido("pasado")), undefined);
  });

  it("mientras el pedido no se entregó, el plazo sigue abierto, sin importar cuánto pasó desde que se creó", async () => {
    const {token} = await sembrarPedido(db, {creadoEn: Timestamp.fromMillis(AHORA_MS - 400 * DIA_MS)});
    await cargarConfig(10);

    const respuesta = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});

    assert.equal(respuesta.resultado, "solicitado");
  });

  it("sin `arrepentimientoDias` en config/tienda se deja pedir (ante la duda, se acepta)", async () => {
    const entregadoHaceMucho = Timestamp.fromMillis(AHORA_MS - 400 * DIA_MS);
    const sinConfig = await sembrarPedido(db, {estado: "entregado", entregadoEn: entregadoHaceMucho}, "sin-config");
    const sinDias = await sembrarPedido(db, {estado: "entregado", entregadoEn: entregadoHaceMucho}, "sin-dias");

    // Ni siquiera existe el documento de configuración.
    const a = await solicitarArrepentimientoNucleo(db, sinLogin, {token: sinConfig.token}, {ahoraMs: AHORA_MS});
    // Existe, pero sin el campo.
    await cargarConfig(undefined);
    const b = await solicitarArrepentimientoNucleo(db, sinLogin, {token: sinDias.token}, {ahoraMs: AHORA_MS});

    assert.equal(a.resultado, "solicitado");
    assert.equal(b.resultado, "solicitado");

    // Control negativo: el MISMO pedido viejo, con el dato cargado, sí vence. Si no, este test no probaría nada.
    const viejo = await sembrarPedido(db, {estado: "entregado", entregadoEn: entregadoHaceMucho}, "viejo");
    await cargarConfig(10);
    const c = await solicitarArrepentimientoNucleo(db, sinLogin, {token: viejo.token}, {ahoraMs: AHORA_MS});
    assert.equal(c.resultado, "plazo_vencido");
  });
});

describe("solicitarArrepentimiento: el token", () => {
  it("un token inventado y uno con un carácter cambiado dan lo mismo, y no escriben nada", async () => {
    const {token} = await sembrarPedido(db);
    await cargarConfig(10);
    const alterado = tokenConUnCaracterCambiado(token);
    assert.notEqual(alterado, token);
    const antes = foto(await leerPedido());

    const conAlterado = await solicitarArrepentimientoNucleo(db, sinLogin, {token: alterado}, {ahoraMs: AHORA_MS});
    const inventado = await solicitarArrepentimientoNucleo(db, sinLogin, {token: "token-inventado-0123456789"}, {ahoraMs: AHORA_MS});

    assert.deepStrictEqual(conAlterado, inventado);
    assert.deepStrictEqual(conAlterado, {resultado: "no_encontrado"});
    assert.equal(foto(await leerPedido()), antes);
    assert.deepStrictEqual(await historial(), []);

    // Control positivo: el token bueno sí marca ese mismo pedido.
    const bueno = await solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS});
    assert.equal(bueno.resultado, "solicitado");
  });

  it("marca el pedido de ese token y no el de otro", async () => {
    const uno = await sembrarPedido(db, {numero: "Z-0001"}, "pedido-uno");
    await sembrarPedido(db, {numero: "Z-0002"}, "pedido-dos");
    await cargarConfig(10);

    await solicitarArrepentimientoNucleo(db, sinLogin, {token: uno.token}, {ahoraMs: AHORA_MS});

    assert.equal(solicitadoEnMs(await leerPedido("pedido-uno")), AHORA_MS);
    assert.equal(solicitadoEnMs(await leerPedido("pedido-dos")), undefined);
    assert.equal((await historial("pedido-dos")).length, 0);
  });

  it("dos pedidos con el mismo hash: error interno y no se marca ninguno", async () => {
    const {token, hash} = await sembrarPedido(db, {}, "pedido-a");
    await db.collection("pedidos").doc("pedido-b").set(pedidoSembrado({numero: "Z-9999", seguimientoHash: hash}));
    await cargarConfig(10);
    assert.equal(hashDeToken(token), hash); // control: el token sí lleva a ese hash

    await assert.rejects(solicitarArrepentimientoNucleo(db, sinLogin, {token}, {ahoraMs: AHORA_MS}), (error: unknown) => {
      assert.ok(error instanceof HttpsError);
      assert.equal(error.code, "internal");
      return true;
    });
    assert.equal(solicitadoEnMs(await leerPedido("pedido-a")), undefined);
    assert.equal(solicitadoEnMs(await leerPedido("pedido-b")), undefined);
  });
});
