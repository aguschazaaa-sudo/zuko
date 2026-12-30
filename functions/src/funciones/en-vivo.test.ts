// La cotización en vivo (comun/en-vivo.ts, ADR 021) contra el emulador. Cloud Build y
// Andreani son SIEMPRE de mentira: el CI no lanza ningún trabajo.

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {AHORA, DIA} from "../dominio/ayudas-de-prueba.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import type {EstadoDeTrabajo} from "./comun/cloud-build.js";
import {leerSalida, preguntarEnVivo, trabajoEnVivo, type Pregunta} from "./comun/en-vivo.js";

const PROYECTO = "demo-zuco-en-vivo";
const db = dbEmulador(PROYECTO);

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

const PREGUNTA: Pregunta = {origen: "1425", cp: "5000", sucursales: ["5022", "5000"], escalonKg: 2};
const PRECIO_5000 = 'P 5000 200 0 [{"type":"branch","price":12114.81},{"type":"home","price":14702.06}]';
const EXISTE = 'E 200 0 [{"codigoPostal":"5000","localidad":"CORDOBA"}]';

describe("trabajoEnVivo", () => {
  it("pregunta si el código existe y un precio por destino, sin repetir", () => {
    const script = trabajoEnVivo(PREGUNTA).steps[0].args[1];
    assert.equal(script.split("/prices").length - 1, 2);
    assert.equal(script.split("/locations?search=5000").length - 1, 1);
    assert.ok(script.includes('"peso":"2000"'));
  });

  it("escapa todos los $: sin eso, Cloud Build los toma por variables suyas", () => {
    const script = trabajoEnVivo(PREGUNTA).steps[0].args[1];
    assert.ok(script.includes("$$BUILDER_OUTPUT/output"));
    assert.equal(/(^|[^$])\$(?!\$)/.test(script.replaceAll("$$", "")), false);
  });

  it("algo que no son cuatro números no entra al script", () => {
    assert.throws(() => trabajoEnVivo({...PREGUNTA, cp: "5000; rm -rf /"}));
    assert.throws(() => trabajoEnVivo({...PREGUNTA, sucursales: ["$(id)"]}));
  });
});

describe("leerSalida", () => {
  it("lee los precios en centavos, y si el código existe", () => {
    const leida = leerSalida(`${EXISTE}\n${PRECIO_5000}\nP 5022 500 0 <html>caído</html>\n`, "5000");
    assert.ok(leida !== "bloqueado");
    assert.equal(leida.existe, true);
    assert.deepEqual([...leida.precios], [["5000", {sucursal: 1_211_481, domicilio: 1_470_206}]]);
  });

  it("un código que Andreani no conoce no existe; una lista cortada no lo niega", () => {
    const existe = (cuerpo: string) => {
      const leida = leerSalida(`E 200 0 ${cuerpo}`, "9999");
      return leida === "bloqueado" ? leida : leida.existe;
    };
    assert.equal(existe("[]"), false);
    assert.equal(existe('[{"codigoPostal":"1425"}]'), false);
    assert.equal(existe('[{"codigoPostal":"9999"},{"codigoPos'), true);
    assert.equal(existe('[{"codigoPostal":"1425"},{"codigoPos'), undefined);
  });

  it("distingue el cortafuegos de una caída", () => {
    assert.equal(leerSalida("P 5000 500 2 <!DOCTYPE HTML>", "5000"), "bloqueado");
    assert.equal(leerSalida("P 5000 429 0 ", "5000"), "bloqueado");
    assert.notEqual(leerSalida("P 5000 502 0 <!DOCTYPE html>", "5000"), "bloqueado");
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
  const listo = (salida: string): EstadoDeTrabajo => ({
    status: "SUCCESS",
    results: {buildStepOutputs: [Buffer.from(salida).toString("base64")]},
  });

  it("espera a que termine y devuelve los precios", async () => {
    const {respuesta} = await correr([{status: "QUEUED"}, {status: "WORKING"}, listo(`${EXISTE}\n${PRECIO_5000}`)]);
    assert.equal(respuesta?.precios.get("5000")?.domicilio, 1_470_206);
  });

  it("si no termina a tiempo, o no se puede lanzar, no hay respuesta y nada se rompe", async () => {
    assert.equal((await correr([{status: "WORKING"}])).respuesta, undefined);
    const sinPermiso = async (): Promise<string> => {
      throw new Error("HTTP 403");
    };
    assert.equal((await correr([], sinPermiso)).respuesta, undefined);
  });

  it("si Andreani nos bloquea, por un día no vuelve a preguntar", async () => {
    await db.doc("envios/barrido").set({siguiente: 1400});
    assert.equal((await correr([listo("P 5000 500 1 <html>")])).respuesta, undefined);
    const barrido = (await db.doc("envios/barrido").get()).data();
    assert.equal(barrido?.pausadoHasta.toMillis(), AHORA + 1000 + DIA);
    assert.equal(barrido?.siguiente, 1400);
    assert.equal((await correr([listo(PRECIO_5000)])).lanzados, 0);
    // Control: vencida la pausa, pregunta de nuevo.
    await db.doc("envios/barrido").update({pausadoHasta: Timestamp.fromMillis(AHORA - 1)});
    assert.equal((await correr([listo(PRECIO_5000)])).lanzados, 1);
  });
});
