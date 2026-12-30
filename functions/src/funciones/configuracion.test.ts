// Tests de configuración (spec `vida-del-pedido`, tareas 6 y 7; spec `acceso-y-reglas`): lo que
// no es la lógica de una function sino cómo se la declara. Si esto está mal, la lógica anda
// perfecto en los tests y en producción no corre, o corre abierta. NO usan el emulador.
//
//  1. Los índices de `firestore.indexes.json`: el emulador no los exige, así que sin este test
//     una consulta de `vencerPedidos` sin índice sólo falla en producción (y nada vence nunca).
//  2. Qué functions exigen App Check. `firebase-functions` v7 NO expone `enforceAppCheck` en
//     `__endpoint` (queda en una clausura del manejador), así que no se puede leer la opción:
//     se llama a cada function como lo haría el servidor HTTP, sin token de App Check, y se mira
//     si la frena el framework (401 con el mensaje "Unauthenticated") o si llega a su propio código.
//  3. Que `vencerPedidos` está programada cada 30 minutos y en la región.
//
// Se importa cada archivo de function por separado (no `index.ts`).

import assert from "node:assert/strict";
import {EventEmitter} from "node:events";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {before, describe, it} from "node:test";
import {deleteApp, getApps, initializeApp} from "firebase-admin/app";
import {onCall} from "firebase-functions/https";
import {REGION} from "./comun/llamada.js";
import {actualizarAndreani} from "./actualizarAndreani.js";
import {ajustarStock} from "./ajustarStock.js";
import {cambiarEstado} from "./cambiarEstado.js";
import {cotizarEnvio} from "./cotizarEnvio.js";
import {crearPedido} from "./crearPedido.js";
import {guardarProducto} from "./guardarProducto.js";
import {solicitarArrepentimiento} from "./solicitarArrepentimiento.js";
import {vencerPedidos} from "./vencerPedidos.js";
import {verSeguimiento} from "./verSeguimiento.js";

// --- Los índices ---------------------------------------------------------------

// La ruta sale del archivo compilado (functions/lib/funciones/ -> la raíz del repo), no de
// process.cwd(): así anda igual corrido desde functions/ o desde la raíz (como reglas.test.ts).
const RUTA_INDICES = resolve(__dirname, "../../../firestore.indexes.json");

interface CampoDeIndice {
  fieldPath: string;
  order: string;
}
interface IndiceCompuesto {
  collectionGroup: string;
  queryScope: string;
  fields: CampoDeIndice[];
}
interface OverrideDeCampo {
  collectionGroup: string;
  fieldPath: string;
  ttl?: boolean;
}
interface ArchivoDeIndices {
  indexes: IndiceCompuesto[];
  fieldOverrides: OverrideDeCampo[];
}

const archivo = JSON.parse(readFileSync(RUTA_INDICES, "utf8")) as ArchivoDeIndices;

/** ¿Hay un índice compuesto de esa colección con EXACTAMENTE esos campos, en ese orden y dirección? */
function hayIndice(coleccion: string, campos: ReadonlyArray<readonly [string, string]>): boolean {
  return archivo.indexes.some(
    (indice) =>
      indice.collectionGroup === coleccion &&
      indice.queryScope === "COLLECTION" &&
      indice.fields.length === campos.length &&
      indice.fields.every((campo, posicion) => campo.fieldPath === campos[posicion]?.[0] && campo.order === campos[posicion]?.[1]),
  );
}

const hayTtl = (coleccion: string, campo: string): boolean =>
  archivo.fieldOverrides.some((o) => o.collectionGroup === coleccion && o.fieldPath === campo && o.ttl === true);

describe("Los índices que piden las consultas de vencerPedidos", () => {
  it("existe pedidos(estado ASC, venceEn ASC): la consulta de pedidos para vencer", () => {
    assert.equal(
      hayIndice("pedidos", [
        ["estado", "ASCENDING"],
        ["venceEn", "ASCENDING"],
      ]),
      true,
    );
  });

  it("existe pedidos(reservaActiva ASC, reservaVenceEn ASC): la consulta de reservas para soltar", () => {
    assert.equal(
      hayIndice("pedidos", [
        ["reservaActiva", "ASCENDING"],
        ["reservaVenceEn", "ASCENDING"],
      ]),
      true,
    );
  });

  it("control negativo: un índice inventado, con los campos al revés, en otra dirección o de otra colección, no aparece", () => {
    // El helper no dice que sí a todo: distingue el orden, la dirección y la colección.
    assert.equal(
      hayIndice("pedidos", [
        ["venceEn", "ASCENDING"],
        ["estado", "ASCENDING"],
      ]),
      false,
    );
    assert.equal(
      hayIndice("pedidos", [
        ["estado", "ASCENDING"],
        ["venceEn", "DESCENDING"],
      ]),
      false,
    );
    assert.equal(
      hayIndice("productos", [
        ["estado", "ASCENDING"],
        ["venceEn", "ASCENDING"],
      ]),
      false,
    );
    assert.equal(hayIndice("pedidos", [["estado", "ASCENDING"]]), false);
    assert.equal(
      hayIndice("pedidos", [
        ["estado", "ASCENDING"],
        ["creadoEn", "ASCENDING"],
      ]),
      false,
    );
  });
});

describe("El vencimiento automático de la idempotencia", () => {
  it("idempotencia.expiraEn tiene la política de TTL prendida", () => {
    assert.equal(hayTtl("idempotencia", "expiraEn"), true);
  });

  it("control negativo: no hay TTL en otro campo ni en otra colección", () => {
    assert.equal(hayTtl("idempotencia", "creadoEn"), false);
    assert.equal(hayTtl("pedidos", "expiraEn"), false);
  });
});

// --- App Check -----------------------------------------------------------------

/** Lo que de la respuesta HTTP importa acá. */
interface RespuestaHttp {
  codigo: number;
  cuerpo: {error?: {message?: string; status?: string}; result?: unknown} | undefined;
}

/** Una respuesta mínima: lo justo que usan el middleware de CORS y el manejador de callables. */
class RespuestaFalsa extends EventEmitter {
  codigo = 200;
  cuerpo: unknown;
  private readonly cabeceras = new Map<string, unknown>();

  getHeader(nombre: string): unknown {
    return this.cabeceras.get(nombre.toLowerCase());
  }
  setHeader(nombre: string, valor: unknown): this {
    this.cabeceras.set(nombre.toLowerCase(), valor);
    return this;
  }
  status(codigo: number): this {
    this.codigo = codigo;
    return this;
  }
  send(cuerpo: unknown): this {
    this.cuerpo = cuerpo;
    this.emit("finish");
    return this;
  }
  write(): boolean {
    return true;
  }
  end(): void {
    this.emit("finish");
  }
}

/**
 * Llama a una function `onCall` como la llamaría el servidor: un POST de JSON, SIN token de
 * App Check ni de sesión. Si la function exige App Check, la frena el framework antes de su código.
 */
async function llamarSinTokens(funcion: unknown): Promise<RespuestaHttp> {
  const cabeceras: Record<string, string> = {"content-type": "application/json"};
  const req = {
    method: "POST",
    headers: cabeceras,
    body: {data: {}},
    header: (nombre: string): string | undefined => cabeceras[nombre.toLowerCase()],
  };
  const res = new RespuestaFalsa();
  await (funcion as (req: unknown, res: unknown) => Promise<unknown>)(req, res);
  return {codigo: res.codigo, cuerpo: res.cuerpo as RespuestaHttp["cuerpo"]};
}

/** El mensaje con que el framework frena una llamada sin App Check (el de `firebase-functions`, no uno nuestro). */
const MENSAJE_DEL_FRAMEWORK = "Unauthenticated";

/** ¿La frenó el framework por falta de App Check, sin llegar al código de la function? */
function laFrenoElFramework(respuesta: RespuestaHttp): boolean {
  return respuesta.codigo === 401 && respuesta.cuerpo?.error?.message === MENSAJE_DEL_FRAMEWORK;
}

const EXIGEN: ReadonlyArray<readonly [string, unknown]> = [
  ["crearPedido", crearPedido],
  ["cotizarEnvio", cotizarEnvio],
  ["verSeguimiento", verSeguimiento],
  ["solicitarArrepentimiento", solicitarArrepentimiento],
];
// Las de la gestión no lo piden: las protege `admins/{uid}` en cada llamada.
const NO_EXIGEN: ReadonlyArray<readonly [string, unknown]> = [
  ["cambiarEstado", cambiarEstado],
  ["guardarProducto", guardarProducto],
  ["ajustarStock", ajustarStock],
];

// Tiene que ir ANTES del bloque de App Check, que sí inicia una app para sus llamadas.
describe("Importar las functions no conecta a nada", () => {
  it("después de importar las siete (sin llamar a ninguna) no hay ninguna app de Firebase iniciada", () => {
    // Las siete están importadas arriba. La inicialización es perezosa: ocurre dentro de cada llamada.
    assert.equal(getApps().length, 0);
    // Control negativo: el chequeo mira de verdad. Iniciar una app lo hace subir.
    const app = initializeApp({projectId: "demo-zuco-configuracion"}, "sonda-de-configuracion");
    assert.equal(getApps().length, 1);
    return deleteApp(app);
  });
});

describe("App Check en las functions", () => {
  before(() => {
    // Las functions de admin (las del control) llegan a pedir una base antes de rechazar la
    // llamada sin sesión: con la app ya iniciada, ninguna busca credenciales ni se conecta.
    if (getApps().length === 0) {
      initializeApp({projectId: "demo-zuco-configuracion"});
    }
  });

  it("control del arnés: una onCall con enforceAppCheck sin token la frena el framework, y una sin la opción llega a su código", async () => {
    const exigente = onCall({region: REGION, enforceAppCheck: true}, async () => "llegó");
    const abierta = onCall({region: REGION}, async () => "llegó");

    assert.equal(laFrenoElFramework(await llamarSinTokens(exigente)), true);

    const respuesta = await llamarSinTokens(abierta);
    assert.equal(laFrenoElFramework(respuesta), false);
    assert.equal(respuesta.codigo, 200);
    assert.equal(respuesta.cuerpo?.result, "llegó");
  });

  for (const [nombre, funcion] of EXIGEN) {
    it(`${nombre} exige App Check: sin token la frena el framework y su código no corre`, {timeout: 15000}, async () => {
      assert.equal(laFrenoElFramework(await llamarSinTokens(funcion)), true);
    });
  }

  // Control: sin App Check ni sesión no las frena el framework: llegan a su código, que las
  // rechaza por no tener sesión (`unauthenticated`, con SU mensaje). Si alguien les suma
  // `enforceAppCheck` antes de que la gestión tenga App Check, este test avisa.
  for (const [nombre, funcion] of NO_EXIGEN) {
    it(`${nombre} NO exige App Check: la llamada llega a su código, que la rechaza por no haber sesión`, {timeout: 15000}, async () => {
      const respuesta = await llamarSinTokens(funcion);
      assert.equal(laFrenoElFramework(respuesta), false);
      assert.equal(respuesta.codigo, 401);
      assert.equal(respuesta.cuerpo?.error?.status, "UNAUTHENTICATED");
    });
  }
});

// --- La programación -----------------------------------------------------------

interface PuntoFinal {
  region?: string[];
  callableTrigger?: unknown;
  scheduleTrigger?: {schedule?: unknown};
}
const puntoFinalDe = (funcion: unknown): PuntoFinal => (funcion as {__endpoint: PuntoFinal}).__endpoint;

describe("vencerPedidos está programada", () => {
  it("corre cada 30 minutos, en la región de REGION", () => {
    const punto = puntoFinalDe(vencerPedidos);
    assert.equal(punto.scheduleTrigger?.schedule, "every 30 minutes");
    assert.deepEqual(punto.region, [REGION]);
  });

  it("control negativo: una function que no es programada no tiene programación, y una de otra frecuencia no pasa por ésta", () => {
    assert.equal(puntoFinalDe(crearPedido).scheduleTrigger, undefined);
    assert.notEqual(puntoFinalDe(vencerPedidos).scheduleTrigger?.schedule, "every 1 minutes");
    // La de antes (cada 5 minutos, hasta el 2026-12-16) tampoco.
    assert.notEqual(puntoFinalDe(vencerPedidos).scheduleTrigger?.schedule, "every 5 minutes");
  });
});

describe("actualizarAndreani está programada", () => {
  it("corre cada hora, en la región de REGION", () => {
    const punto = puntoFinalDe(actualizarAndreani);
    assert.equal(punto.scheduleTrigger?.schedule, "every 60 minutes");
    assert.deepEqual(punto.region, [REGION]);
  });
});

describe("Todas las functions de pedidos están en la misma región", () => {
  for (const [nombre, funcion] of [...EXIGEN, ...NO_EXIGEN]) {
    it(`${nombre} es callable y está en ${REGION}`, () => {
      const punto = puntoFinalDe(funcion);
      assert.notEqual(punto.callableTrigger, undefined);
      assert.deepEqual(punto.region, [REGION]);
    });
  }
});
