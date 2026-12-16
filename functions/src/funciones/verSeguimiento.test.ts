// Tests de `verSeguimiento` contra el emulador de Firestore (tarea 8.3). Llaman al núcleo.
// El que más importa: que la respuesta NUNCA traiga datos de quien compró.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/https";
import {respuestaSeguimiento} from "../contratos/index.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  AHORA_MS,
  DATOS_PERSONALES,
  DIA_MS,
  pedidoSembrado,
  sembrarPedido,
  tokenConUnCaracterCambiado,
} from "../test/seguimiento-fixtures.js";
import {hashDeToken} from "./comun/token.js";
import {verSeguimientoNucleo} from "./verSeguimiento.js";

const PROYECTO = "demo-zuco-seguimiento";
const db = dbEmulador(PROYECTO);
const sinLogin = {appCheck: true};

const iso = (milisegundos: number) => new Date(milisegundos).toISOString();

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

/** Pasa si la promesa se rechaza con un HttpsError `internal` (y no con otra cosa). */
async function rechazaComoInterno(promesa: Promise<unknown>): Promise<void> {
  await assert.rejects(promesa, (error: unknown) => {
    assert.ok(error instanceof HttpsError, "tenía que ser un HttpsError");
    assert.equal(error.code, "internal");
    assert.equal(error.message, "Algo salió mal.");
    return true;
  });
}

describe("verSeguimiento: lo que se ve", () => {
  it("un token válido devuelve número, estado, líneas y fechas", async () => {
    const {token} = await sembrarPedido(db);

    const respuesta = await verSeguimientoNucleo(db, sinLogin, {token});

    assert.deepStrictEqual(respuesta, {
      encontrado: true,
      pedido: {
        numero: "Z-0042",
        estado: "pagado",
        lineas: [
          {nombre: "Castor sentado", tipo: "figura", cantidad: 3, deStock: 1, aImprimir: 2},
          {nombre: "Caja sorpresa", tipo: "caja", cantidad: 1, deStock: 1, aImprimir: 0},
        ],
        fechas: {creadoEn: iso(AHORA_MS - 3 * DIA_MS)},
        fechaPrometida: iso(AHORA_MS + 20 * DIA_MS),
      },
    });
    // Lo que devuelve cumple el contrato estricto, y no hay `undefined` escondido.
    assert.equal(respuestaSeguimiento.safeParse(respuesta).success, true);
  });

  it("la respuesta no trae NADA de quien compró (con control positivo: el pedido sí lo tiene)", async () => {
    const {id, token, hash} = await sembrarPedido(db);

    // Control positivo: todo eso EXISTE en el documento. Sin esto, el test pasaría igual con un pedido vacío.
    const guardado = JSON.stringify((await db.collection("pedidos").doc(id).get()).data());
    for (const secreto of Object.values(DATOS_PERSONALES)) {
      assert.ok(guardado.includes(secreto), `el pedido sembrado tendría que tener "${secreto}"`);
    }
    assert.ok(guardado.includes(hash), "el pedido sembrado tendría que tener el hash");

    const texto = JSON.stringify(await verSeguimientoNucleo(db, sinLogin, {token}));

    // Control positivo de la respuesta: lo que SÍ tiene que estar está.
    assert.ok(texto.includes("Z-0042"), "tendría que traer el número");
    assert.ok(texto.includes("pagado"), "tendría que traer el estado");
    assert.ok(texto.includes("Castor sentado"), "tendría que traer las líneas");

    // Control negativo: nombre, mail, WhatsApp, DNI, dirección, el hash y lo interno.
    for (const secreto of Object.values(DATOS_PERSONALES)) {
      assert.ok(!texto.includes(secreto), `la respuesta filtró "${secreto}"`);
    }
    for (const prohibido of [hash, "seguimientoHash", "comprador", "email", "direccion", "precioUnitario", "productoId", "varianteId", "total"]) {
      assert.ok(!texto.includes(prohibido), `la respuesta trae "${prohibido}"`);
    }
    // Ni el token que llegó: la respuesta no lo devuelve.
    assert.ok(!texto.includes(token));
  });

  it("un campo nuevo en el pedido no sale solo (lista blanca, no spread)", async () => {
    const {token} = await sembrarPedido(db, {campoNuevoDelFuturo: "no-me-muestres", comprador: {
      nombre: "X", apellido: "Y", email: "otro@example.com", whatsapp: "123", telefonoNuevo: "999888777",
    }});

    const texto = JSON.stringify(await verSeguimientoNucleo(db, sinLogin, {token}));

    assert.ok(texto.includes("Z-0042")); // control positivo: encontró el pedido
    assert.ok(!texto.includes("no-me-muestres"));
    assert.ok(!texto.includes("999888777"));
    assert.ok(!texto.includes("otro@example.com"));
  });

  it("trae las fechas de entrega y de arrepentimiento y el código del correo cuando el pedido los tiene", async () => {
    const entregado = AHORA_MS - 2 * DIA_MS;
    const arrepentido = AHORA_MS - 1 * DIA_MS;
    const {token} = await sembrarPedido(db, {
      estado: "entregado",
      entregadoEn: Timestamp.fromMillis(entregado),
      arrepentimiento: {solicitadoEn: Timestamp.fromMillis(arrepentido)},
      envio: {
        ...(pedidoSembrado().envio as Record<string, unknown>),
        despacho: {seguimiento: "CA123456789AR", fecha: Timestamp.fromMillis(entregado - DIA_MS)},
      },
    });

    const respuesta = await verSeguimientoNucleo(db, sinLogin, {token});

    assert.equal(respuesta.encontrado, true);
    if (!respuesta.encontrado) return;
    assert.equal(respuesta.pedido.estado, "entregado");
    assert.equal(respuesta.pedido.fechas.entregadoEn, iso(entregado));
    assert.equal(respuesta.pedido.fechas.arrepentimientoSolicitadoEn, iso(arrepentido));
    assert.equal(respuesta.pedido.codigoCorreo, "CA123456789AR");
    // Del despacho sale el código, no el costo real ni la fecha interna.
    assert.ok(!JSON.stringify(respuesta).includes("costoReal"));
  });

  it("sin despacho no hay código del correo, y sin preventa no hay fecha prometida (control negativo)", async () => {
    const {token} = await sembrarPedido(db);
    const sinFecha = pedidoSembrado({seguimientoHash: hashDeToken("otro-token-sin-fecha")});
    delete sinFecha.fechaPrometida;
    await db.collection("pedidos").doc("pedido-sin-fecha").set(sinFecha);

    const conTodo = await verSeguimientoNucleo(db, sinLogin, {token});
    const sinPrometida = await verSeguimientoNucleo(db, sinLogin, {token: "otro-token-sin-fecha"});

    assert.equal(conTodo.encontrado, true);
    assert.ok(conTodo.encontrado && !("codigoCorreo" in conTodo.pedido));
    assert.ok(conTodo.encontrado && "fechaPrometida" in conTodo.pedido); // control positivo
    assert.ok(sinPrometida.encontrado && !("fechaPrometida" in sinPrometida.pedido));
  });

  it("cada token trae SU pedido, no el de otro", async () => {
    const uno = await sembrarPedido(db, {numero: "Z-0001"}, "pedido-uno");
    const dos = await sembrarPedido(db, {numero: "Z-0002"}, "pedido-dos");

    const respuestaUno = await verSeguimientoNucleo(db, sinLogin, {token: uno.token});
    const respuestaDos = await verSeguimientoNucleo(db, sinLogin, {token: dos.token});

    assert.ok(respuestaUno.encontrado && respuestaUno.pedido.numero === "Z-0001");
    assert.ok(respuestaDos.encontrado && respuestaDos.pedido.numero === "Z-0002");
  });
});

describe("verSeguimiento: no se puede averiguar si un pedido existe", () => {
  it("un token inventado y uno con un carácter cambiado dan la misma respuesta", async () => {
    const {token} = await sembrarPedido(db);
    const alterado = tokenConUnCaracterCambiado(token);
    assert.notEqual(alterado, token, "el test tiene que alterar de verdad el token");
    assert.equal(alterado.length, token.length);

    // Control positivo: el token bueno SÍ encuentra el pedido; si no, el test no probaría nada.
    const bueno = await verSeguimientoNucleo(db, sinLogin, {token});
    assert.equal(bueno.encontrado, true);

    const conAlterado = await verSeguimientoNucleo(db, sinLogin, {token: alterado});
    const inventado = await verSeguimientoNucleo(db, sinLogin, {token: "este-token-no-existe-en-ningun-lado-0123456789"});

    assert.deepStrictEqual(conAlterado, inventado);
    assert.deepStrictEqual(conAlterado, {encontrado: false});
    assert.equal(JSON.stringify(conAlterado), JSON.stringify(inventado));
  });

  it("un token inexistente no tira un error que lo distinga: responde, no rechaza", async () => {
    await sembrarPedido(db);
    const respuesta = await verSeguimientoNucleo(db, sinLogin, {token: "nada"});
    assert.deepStrictEqual(respuesta, {encontrado: false});
  });

  it("con la base vacía también da { encontrado: false } (igual que con pedidos)", async () => {
    const vacia = await verSeguimientoNucleo(db, sinLogin, {token: "cualquiera"});
    await sembrarPedido(db);
    const conPedidos = await verSeguimientoNucleo(db, sinLogin, {token: "cualquiera"});
    assert.deepStrictEqual(vacia, conPedidos);
  });
});

describe("verSeguimiento: lo que sale mal es un error interno, no una fuga", () => {
  it("dos pedidos con el mismo hash: error interno, no devuelve ninguno", async () => {
    const {token, hash} = await sembrarPedido(db, {}, "pedido-a");
    await db.collection("pedidos").doc("pedido-b").set(pedidoSembrado({numero: "Z-9999", seguimientoHash: hash}));

    await rechazaComoInterno(verSeguimientoNucleo(db, sinLogin, {token}));
  });

  it("un pedido que no cumple el contrato de respuesta: error interno, no se devuelve a medias", async () => {
    const {token} = await sembrarPedido(db);
    // Control positivo: antes de romperlo, el pedido se ve.
    assert.equal((await verSeguimientoNucleo(db, sinLogin, {token})).encontrado, true);

    await db.collection("pedidos").doc("pedido-1").update({estado: "estado-que-no-existe"});

    await rechazaComoInterno(verSeguimientoNucleo(db, sinLogin, {token}));
  });

  it("una línea con un tipo inválido también es un error interno", async () => {
    const {token} = await sembrarPedido(db);
    const lineas = (pedidoSembrado().lineas as Array<Record<string, unknown>>).map((linea) => ({...linea, tipo: "otra-cosa"}));
    await db.collection("pedidos").doc("pedido-1").update({lineas});

    await rechazaComoInterno(verSeguimientoNucleo(db, sinLogin, {token}));
  });
});
