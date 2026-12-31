// Esperar la cotización en vivo (comun/en-vivo.ts, ADR 021), contra el emulador. Cloud Build
// es SIEMPRE de mentira. El programa que corre allá tiene su test: consulta-en-vivo.test.ts.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {AHORA, DIA} from "../dominio/ayudas-de-prueba.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import type {EstadoDeTrabajo} from "./comun/cloud-build.js";
import {leerSalida, preguntarEnVivo, type Pregunta} from "./comun/en-vivo.js";

const PROYECTO = "demo-zuco-en-vivo";
const db = dbEmulador(PROYECTO);

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

const PREGUNTA: Pregunta = {origen: "1425", cp: "5000", escalonKg: 2, propias: {}, respaldo: null};
const PUNTO = {tipo: "hop", id: "a1", nombre: "Kiosco", direccion: "Calle 1", horario: "9 a 17"};
const salida = (cambios: Record<string, unknown> = {}) =>
  JSON.stringify({bloqueado: false, existe: true, casa: [{type: "home", price: 14702.06}], puntos: [], ...cambios});

describe("leerSalida", () => {
  it("lee los precios en centavos; un punto mal cargado se saltea sin tirar el resto", () => {
    const branch = [{type: "branch", price: 12114.81}];
    const puntos = [{...PUNTO, cp: "5000", precio: branch}, {...PUNTO, nombre: "", cp: "5000", precio: branch}, {...PUNTO, id: "a2", cp: "5000", precio: []}];
    assert.deepEqual(leerSalida(salida({puntos})), {
      existe: true,
      domicilio: 1_470_206,
      puntos: [{punto: PUNTO, cp: "5000", costo: 1_211_481}, {punto: {...PUNTO, id: "a2"}, cp: "5000", costo: null}],
    });
  });

  it("un bloqueo, y una salida que no se entiende", () => {
    assert.equal(leerSalida(salida({bloqueado: true})), "bloqueado");
    assert.equal(leerSalida(""), undefined);
    assert.equal(leerSalida(salida().slice(0, 40)), undefined);
    assert.equal(leerSalida("{}"), undefined);
  });
});

describe("preguntarEnVivo", () => {
  /** Un Cloud Build de mentira: cada mirada avanza un segundo. */
  const correr = async (estados: EstadoDeTrabajo[], lanzar = async () => "id-1") => {
    let ahora = AHORA;
    let miradas = 0;
    let lanzados = 0;
    const respuesta = await preguntarEnVivo(db, PREGUNTA, {
      lanzar: async () => {
        lanzados++;
        return lanzar();
      },
      ver: async () => estados[Math.min(miradas++, estados.length - 1)],
      ahoraMs: () => ahora,
      dormir: async () => {
        ahora += 1000;
      },
    });
    return {respuesta, lanzados};
  };
  const listo = (texto: string): EstadoDeTrabajo => ({
    status: "SUCCESS",
    results: {buildStepOutputs: [Buffer.from(texto).toString("base64")]},
  });

  it("espera a que termine y devuelve los precios", async () => {
    const {respuesta} = await correr([{status: "QUEUED"}, {status: "WORKING"}, listo(salida())]);
    assert.equal(respuesta?.domicilio, 1_470_206);
  });

  it("si no termina a tiempo, falla o no se puede lanzar, no hay respuesta y nada se rompe", async () => {
    assert.equal((await correr([{status: "WORKING"}])).respuesta, undefined);
    assert.equal((await correr([{status: "FAILURE"}])).respuesta, undefined);
    const sinPermiso = async (): Promise<string> => {
      throw new Error("HTTP 403");
    };
    assert.equal((await correr([], sinPermiso)).respuesta, undefined);
  });

  it("si Andreani nos bloquea, por un día no vuelve a preguntar", async () => {
    await db.doc("envios/barrido").set({siguiente: 1400});
    assert.equal((await correr([listo(salida({bloqueado: true}))])).respuesta, undefined);
    const barrido = (await db.doc("envios/barrido").get()).data();
    assert.equal(barrido?.pausadoHasta.toMillis(), AHORA + 1000 + DIA);
    assert.equal(barrido?.siguiente, 1400);
    assert.equal((await correr([listo(salida())])).lanzados, 0);
    // Control: vencida la pausa, pregunta de nuevo.
    await db.doc("envios/barrido").update({pausadoHasta: Timestamp.fromMillis(AHORA - 1)});
    assert.equal((await correr([listo(salida())])).lanzados, 1);
  });
});
