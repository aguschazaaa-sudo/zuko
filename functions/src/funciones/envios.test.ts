// Tests del envío contra el emulador (ADR 021): `actualizarAndreani`, `cotizarEnvio` y
// el cotizador adentro de `crearPedido`. Andreani es SIEMPRE uno de mentira: el CI
// nunca le pega al sitio de verdad.

import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {ESCALONES_KG, conRecargoAlejado} from "../dominio/index.js";
import {AHORA, DIA, HORA} from "../dominio/ayudas-de-prueba.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  CON_APP_CHECK,
  PRECIO,
  PRODUCTO,
  SIN_APP_CHECK,
  VARIANTE,
  ahoraFijo,
  compra,
  contar,
  rechazaLlamada,
  sembrarConfig,
  sembrarProducto,
} from "../test/fase5-fixtures.js";
import {actualizarAndreaniNucleo} from "./actualizarAndreani.js";
import {esBloqueo, leerExistencia, leerPrecios, type Andreani, type SinRespuesta} from "./comun/andreani.js";
import {CotizadorAndreani} from "./comun/cotizador-andreani.js";
import {TRABAJO, dispararSiEsVieja} from "./comun/disparo.js";
import {actualizarSucursalesNucleo} from "./actualizarSucursales.js";
import {cotizarEnvioNucleo} from "./cotizarEnvio.js";
import {crearPedidoNucleo} from "./crearPedido.js";

const PROYECTO = "demo-zuco-envios";
const db = dbEmulador(PROYECTO);

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

// --- Un Andreani de mentira ------------------------------------------------------

const ALEJADO = "1005";
const INEXISTENTE = "1007";
const RARO = "1009";

/** Dos zonas: los códigos que empiezan con 1, y el resto. Los precios son inventados. */
class AndreaniFalso implements Andreani {
  /** Los destinos a los que se les pidió precio, en orden. */
  consultas: string[] = [];
  aumento = 1;
  /** Destinos cercanos al origen: pagan una tarifa más barata que todas las otras. */
  cercanos: string[] = [];
  /** Si devuelve algo, esa es la respuesta al pedido de precio número n (desde 1). */
  interrumpir: (n: number) => SinRespuesta | undefined = () => undefined;

  domicilio(cp: string, kg: number): number {
    const base = this.cercanos.includes(cp) ? 900_000 : cp.startsWith("1") ? 1_300_000 : 1_700_000;
    return Math.round((base + ESCALONES_KG.indexOf(kg as 1) * 100_000) * this.aumento);
  }

  async existeCp(cp: string) {
    return {tipo: "cp" as const, existe: cp !== INEXISTENTE};
  }

  // Como el de verdad: también le pone precio a un código que no existe.
  async pedirPrecio(_origen: string, cp: string, kg: number) {
    this.consultas.push(cp);
    const corte = this.interrumpir(this.consultas.length);
    if (corte !== undefined) return corte;
    const comun = this.domicilio(cp, kg);
    const domicilio = cp === ALEJADO ? conRecargoAlejado(comun) : cp === RARO ? comun + 777 : comun;
    return {tipo: "precio" as const, precio: {sucursal: comun - 300_000, domicilio}};
  }
}

const correr = (andreani: AndreaniFalso, ahoraMs = AHORA) =>
  actualizarAndreaniNucleo(db, {andreani, ahoraMs: () => ahoraMs});

const CONFIG = {
  correosActivos: ["andreani"],
  cpOrigen: "1425",
  cajas: [
    {
      nombre: "de prueba",
      afueraMm: {largo: 140, ancho: 140, alto: 140},
      adentroMm: {largo: 130, ancho: 130, alto: 130},
      pesoVacioGramos: 100,
      maximoPiezas: 2,
    },
  ],
};
const sembrarEnvios = (cambios: Record<string, unknown> = {}) =>
  db.collection("config").doc("envios").set({...CONFIG, ...cambios});

/** Un producto con peso y medidas: entra en la caja y paga hasta 1 kg. */
async function sembrarFigura(): Promise<void> {
  await sembrarProducto(db, PRODUCTO, {stock: 5});
  await db.collection("productos").doc(PRODUCTO).update({
    [`variantes.${VARIANTE}.pesoGramos`]: 200,
    [`variantes.${VARIANTE}.medidasMm`]: {largo: 80, ancho: 60, alto: 120},
  });
}

const leer = async (ruta: string) => (await db.doc(ruta).get()).data();
const LINEAS = [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 1}];
const cotizar = (cp: string, lineas: unknown = LINEAS) => cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas, cp});

describe("leerExistencia", () => {
  it("sólo cuenta el código exacto, no los que se parecen", () => {
    const lista = [{codigoPostal: "7226", localidad: "KILOMETRO 146"}, {codigoPostal: "1425"}];
    assert.equal(leerExistencia(lista, "1425"), true);
    assert.equal(leerExistencia(lista, "1460"), false);
    assert.equal(leerExistencia([], "9999"), false);
    assert.equal(leerExistencia({message: "x"}, "1425"), undefined);
  });
});

describe("leerPrecios", () => {
  it("pasa a centavos, ignora la entrega en el día y acepta que falte la sucursal", () => {
    // Lo que contestó el 2026-12-30 (CABA a La Plata, 1 kg), con un "today" agregado.
    const real = [{type: "branch", price: 9242.14}, {type: "home", price: 12832.67}, {type: "today", price: 18718.57}];
    assert.deepEqual(leerPrecios(real), {sucursal: 924_214, domicilio: 1_283_267});
    assert.deepEqual(leerPrecios([{type: "home", price: 100}]), {sucursal: null, domicilio: 10_000});
  });
  it("lo que no tiene esa forma no se interpreta", () => {
    assert.equal(leerPrecios({error: "x"}), undefined);
    assert.equal(leerPrecios([{type: "home", price: "100"}]), undefined);
    assert.equal(leerPrecios([{type: "home", price: 0}]), undefined);
  });
});

describe("esBloqueo", () => {
  it("reconoce la página de su cortafuegos, que contesta 500 como una caída", () => {
    assert.equal(esBloqueo("<h1>The URL you requested has been blocked</h1><h2>Web Page Blocked!</h2>"), true);
    assert.equal(esBloqueo("<h1>Internal Server Error</h1>"), false);
    assert.equal(esBloqueo(""), false);
  });
});

describe("actualizarAndreani", () => {
  it("a pedido, vuelve a medir los precios aunque la tabla sea de recién", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const subio = new AndreaniFalso();
    subio.aumento = 1.1;
    const pedida = await actualizarAndreaniNucleo(db, {andreani: subio, ahoraMs: () => AHORA + HORA, forzarPrecios: true});
    assert.equal(pedida.preciosNuevos, true);
    assert.equal((await leer("envios/andreani"))?.tarifas.A["1"].domicilio, 1_430_000);
  });

  it("sin config/envios, o con Andreani apagado, no pregunta nada", async () => {
    const andreani = new AndreaniFalso();
    assert.equal((await correr(andreani)).estado, "apagado");
    await sembrarEnvios({correosActivos: []});
    assert.equal((await correr(andreani)).estado, "apagado");
    assert.equal(andreani.consultas.length, 0);
    assert.equal(await contar(db, "envios"), 0);
  });

  it("arma la tabla y averigua el primer lote: común, alejado, inexistente y raro", async () => {
    await sembrarEnvios();
    const resumen = await correr(new AndreaniFalso());
    assert.deepEqual(resumen, {estado: "bien", preciosNuevos: true, cpsAveriguados: 400});

    const tabla = await leer("envios/andreani");
    assert.deepEqual(Object.keys(tabla?.tarifas).sort(), ["A", "B"]);
    assert.equal(tabla?.tarifas.A["1"].domicilio, 1_300_000);
    assert.equal((await leer("envios/andreani/cps/1000"))?.zonaDomicilio, "A");
    assert.equal((await leer(`envios/andreani/cps/${ALEJADO}`))?.alejado, true);
    assert.equal(await leer(`envios/andreani/cps/${INEXISTENTE}`), undefined);
    assert.equal(await leer(`envios/andreani/cps/${RARO}`), undefined);
    const barrido = await leer("envios/barrido");
    assert.deepEqual(barrido?.sinExplicar, [RARO]);
    assert.equal(barrido?.siguiente, 1400);
  });

  it("la corrida siguiente retoma donde quedó, sin volver a medir los precios", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const segundo = new AndreaniFalso();
    const resumen = await correr(segundo, AHORA + HORA);
    assert.equal(resumen.preciosNuevos, false);
    assert.equal(segundo.consultas[0], "1400");
    assert.equal(segundo.consultas.length, 400);
  });

  it("terminada la lista, no pregunta más hasta los tres meses", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    await db.doc("envios/barrido").update({siguiente: 9430});
    assert.equal((await correr(new AndreaniFalso(), AHORA + HORA)).cpsAveriguados, 2);
    const quieto = new AndreaniFalso();
    await correr(quieto, AHORA + 2 * HORA);
    assert.equal(quieto.consultas.length, 0);
    assert.equal((await correr(new AndreaniFalso(), AHORA + 100 * DIA)).cpsAveriguados, 400);
  });

  it("un corte a mitad del lote guarda lo averiguado y no se saltea ninguno", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const caido = new AndreaniFalso();
    caido.interrumpir = (n) => (n > 5 ? {tipo: "fallo", detalle: "HTTP 500"} : undefined);
    assert.equal((await correr(caido, AHORA + HORA)).estado, "fallo");
    assert.equal((await leer("envios/barrido"))?.siguiente, 1405);
    assert.notEqual(await leer("envios/andreani/cps/1404"), undefined);
  });

  it("si Andreani nos frena, para enseguida y no pregunta por un día", async () => {
    await sembrarEnvios();
    const freno = new AndreaniFalso();
    freno.interrumpir = () => ({tipo: "bloqueado", estado: 429});
    assert.equal((await correr(freno)).estado, "fallo");
    assert.equal(freno.consultas.length, 1);

    const despues = new AndreaniFalso();
    assert.equal((await correr(despues, AHORA + 23 * HORA)).estado, "pausado");
    assert.equal(despues.consultas.length, 0);
    // Control positivo: pasado el día, vuelve solo.
    assert.equal((await correr(despues, AHORA + 25 * HORA)).estado, "bien");
  });

  it("una tabla incompleta deja la anterior como estaba", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const antes = await leer("envios/andreani");
    const caido = new AndreaniFalso();
    caido.interrumpir = (n) => (n > 30 ? {tipo: "fallo", detalle: "TimeoutError"} : undefined);
    assert.equal((await correr(caido, AHORA + DIA)).estado, "fallo");
    assert.deepEqual(await leer("envios/andreani"), antes);
  });

  it("un aumento del 10 % entra solo; uno del 40 % espera a que alguien lo acepte", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const diez = new AndreaniFalso();
    diez.aumento = 1.1;
    assert.equal((await correr(diez, AHORA + DIA)).preciosNuevos, true);
    assert.equal((await leer("envios/andreani"))?.tarifas.A["1"].domicilio, 1_430_000);

    const cuarenta = new AndreaniFalso();
    cuarenta.aumento = 1.54;
    assert.equal((await correr(cuarenta, AHORA + 2 * DIA)).estado, "fallo");
    assert.equal((await leer("envios/andreani"))?.tarifas.A["1"].domicilio, 1_430_000);
    // A sucursal el salto es de algo más del 50 %: al falso se le restan $3.000 fijos.
    await sembrarEnvios({saltoMaximoPorcentaje: 60});
    assert.equal((await correr(cuarenta, AHORA + 2 * DIA)).preciosNuevos, true);
  });

  it("si la tarifa cambia entre la tabla y el lote, no da por raros a todos", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const cambiado = new AndreaniFalso();
    cambiado.aumento = 1.1;
    assert.equal((await correr(cambiado, AHORA + 5 * HORA)).estado, "fallo");
    assert.equal(cambiado.consultas.length, 10);
    const barrido = await leer("envios/barrido");
    assert.equal(barrido?.siguiente, 1400);
    assert.deepEqual(barrido?.sinExplicar, [RARO]);
  });

  it("la tarifa de los cercanos entra en la tabla aunque ninguna ciudad de control la pague", async () => {
    // 2400 no está en CONTROLES: si no se midiera el origen, 1003 quedaría sin explicar.
    await sembrarEnvios({cpOrigen: "2400"});
    const andreani = new AndreaniFalso();
    andreani.cercanos = ["2400", "1003"];
    assert.equal((await correr(andreani)).estado, "bien");
    assert.equal(Object.keys((await leer("envios/andreani"))?.tarifas).length, 3);
    assert.equal((await leer("envios/andreani/cps/1003"))?.zonaDomicilio, "A");
    assert.equal((await leer("envios/andreani/cps/1000"))?.zonaDomicilio, "B");
    assert.deepEqual((await leer("envios/barrido"))?.sinExplicar, [RARO]);
  });

  it("cambiar el origen empieza las zonas de nuevo", async () => {
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const mapa = (await leer("envios/andreani"))?.mapa;
    await sembrarEnvios({cpOrigen: "5000"});
    await correr(new AndreaniFalso(), AHORA + HORA);
    assert.notEqual((await leer("envios/andreani"))?.mapa, mapa);
    assert.equal((await leer("envios/barrido"))?.siguiente, 1400);
  });
});

describe("cotizarEnvio", () => {
  beforeEach(async () => {
    await sembrarFigura();
    await sembrarEnvios();
    await correr(new AndreaniFalso());
  });

  it("devuelve el precio a domicilio, también con el código postal largo", async () => {
    const esperado = [{modo: "domicilio", correo: "andreani", costo: 1_300_000}];
    assert.deepEqual((await cotizar("1000")).opciones, esperado);
    assert.deepEqual((await cotizar("c1000abc")).opciones, esperado);
  });

  it("un destino alejado paga el recargo, y el margen cargado se suma", async () => {
    assert.equal((await cotizar(ALEJADO)).opciones[0].costo, conRecargoAlejado(1_300_000));
    await sembrarEnvios({margenPorcentaje: 10});
    assert.equal((await cotizar("1000")).opciones[0].costo, 1_430_000);
  });

  it("sin precio hay un motivo, no un número: inexistente, raro, sin averiguar y mal escrito", async () => {
    for (const cp of [INEXISTENTE, RARO, "9410", "hola"]) {
      const respuesta = await cotizar(cp);
      assert.deepEqual(respuesta.opciones, [], cp);
      assert.ok(respuesta.motivo, cp);
    }
  });

  it("una figura sin peso, o que no entra en la caja, no se cotiza", async () => {
    assert.deepEqual((await cotizar("1000", [{...LINEAS[0], cantidad: 3}])).opciones, []);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    assert.deepEqual((await cotizar("1000")).opciones, []);
  });

  it("sin cajas cargadas estima el paquete: una figura paga 1 kg, dos pagan 2", async () => {
    await db.collection("config").doc("envios").set({correosActivos: ["andreani"], cpOrigen: "1425"});
    assert.equal((await cotizar("1000")).opciones[0].costo, 1_300_000);
    assert.equal((await cotizar("1000", [{...LINEAS[0], cantidad: 2}])).opciones[0].costo, 1_400_000);
    // Más de 30 kg de volumen: no hay precio, se ofrece a convenir.
    assert.deepEqual((await cotizar("1000", [{...LINEAS[0], cantidad: 50}])).opciones, []);
  });

  it("con otro origen cargado, la tabla vieja no se usa", async () => {
    await sembrarEnvios({cpOrigen: "5000"});
    assert.deepEqual((await cotizar("1000")).opciones, []);
  });

  it("sin App Check, con un producto inventado o con un costo de más, se rechaza", async () => {
    await rechazaLlamada(cotizarEnvioNucleo(db, SIN_APP_CHECK, {lineas: LINEAS, cp: "1000"}), "failed-precondition");
    await rechazaLlamada(cotizar("1000", [{...LINEAS[0], productoId: "no-existe"}]), "not-found");
    await rechazaLlamada(cotizar("1000", [{...LINEAS[0], costo: 1}]), "invalid-argument");
  });
});

const HOP = {tipo: "hop" as const, id: "7a59-hop", nombre: "Kiosco de prueba", direccion: "Calle 9", horario: "9 a 21"};

/** Cerca del 1000: una en su misma zona, otra en la B, que cuesta distinto, y una sin precio. */
const sembrarSucursales = () =>
  db.doc("envios/sucursales").set({
    medidoEn: Timestamp.fromMillis(AHORA),
    lista: [
      {id: "10", nombre: "Lejana", direccion: "Calle 2", horario: "9 a 17", cp: "2000", lat: -34.1, lng: -58},
      {id: "20", nombre: "Cercana", direccion: "Calle 1", horario: "9 a 17", cp: "1001", lat: -34.01, lng: -58},
      {id: "30", nombre: "Sin precio", direccion: "Calle 3", horario: "9 a 17", cp: "9410", lat: -34.02, lng: -58},
    ],
    ubicaciones: {"1000": "-34,-58"},
  });
/** El lote de prueba llega al 1399: la zona del 2000 se carga a mano. */
const sembrarZonaDel2000 = async () =>
  db.doc("envios/andreani/cps/2000").set({
    ...(await leer("envios/andreani/cps/1000")),
    zonaSucursal: "B",
    zonaDomicilio: "B",
  });

describe("retirar en una sucursal", () => {
  beforeEach(async () => {
    await sembrarFigura();
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    await sembrarZonaDel2000();
  });

  it("ofrece las cercanas en orden, cada una con el precio de SU código postal", async () => {
    await sembrarSucursales();
    const {opciones} = await cotizar("1000");
    assert.deepEqual(
      opciones.map((o) => [o.modo, o.costo, o.modo === "sucursal" ? o.puntoRetiro.id : ""]),
      [["domicilio", 1_300_000, ""], ["sucursal", 1_000_000, "20"], ["sucursal", 1_400_000, "10"]],
    );
  });

  it("sin la lista bajada, o en un código que nadie atiende, queda sólo a domicilio", async () => {
    assert.deepEqual((await cotizar("1000")).opciones.map((o) => o.modo), ["domicilio"]);
    await sembrarSucursales();
    assert.deepEqual((await cotizar("1002")).opciones.map((o) => o.modo), ["domicilio"]);
  });

  it("en vivo manda el precio de ahora; lo que Andreani no contesta sale de la tabla", async () => {
    await sembrarSucursales();
    await sembrarEnvios({margenPorcentaje: 10});
    const preguntas: unknown[] = [];
    const {opciones} = await cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: "1000"}, {
      preguntar: async (pregunta) => {
        preguntas.push(pregunta);
        return {
          existe: true,
          domicilio: 2_000_000,
          puntos: [
            {punto: HOP, cp: "1001", costo: 1_100_000},
            {punto: {...HOP, tipo: "sucursal", id: "10", nombre: "Otro nombre"}, cp: "2000", costo: null},
            {punto: {...HOP, tipo: "sucursal", id: "999"}, cp: "1001", costo: 1},
          ],
        };
      },
    });
    assert.deepEqual(preguntas, [
      {origen: "1425", cp: "1000", escalonKg: 1, propias: {"10": "2000", "20": "1001", "30": "9410"}, respaldo: [-34, -58]},
    ]);
    // La sucursal 999 no está en la lista guardada: el pedido no la reconocería, no se ofrece.
    assert.deepEqual(
      opciones.map((o) => [o.costo, o.modo === "sucursal" ? o.puntoRetiro.nombre : ""]),
      [[2_200_000, ""], [1_210_000, "Kiosco de prueba"], [1_540_000, "Lejana"]],
    );
  });

  it("si Andreani dice que cerca no hay ninguno, no se ofrece el que lo atiende de lejos", async () => {
    await sembrarSucursales();
    const con = async (puntos: [] | null) =>
      (await cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: "1000"}, {
        preguntar: async () => ({existe: true, domicilio: 1, puntos}),
      })).opciones.map((o) => o.modo);
    assert.deepEqual(await con([]), ["domicilio"]);
    // Control: si no lo pudo averiguar, van las guardadas.
    assert.deepEqual(await con(null), ["domicilio", "sucursal", "sucursal"]);
  });

  it("en vivo cotiza un código que la tabla no averiguó, y rechaza el que Andreani no conoce", async () => {
    const con = (existe: boolean) =>
      cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: "5555"}, {
        preguntar: async () => ({existe, domicilio: 1_500_000, puntos: []}),
      });
    assert.deepEqual((await cotizar("5555")).opciones, []);
    assert.deepEqual((await con(true)).opciones, [{modo: "domicilio", correo: "andreani", costo: 1_500_000}]);
    assert.deepEqual((await con(false)).opciones, []);
  });

  it("una lista rota no pisa la guardada", async () => {
    await sembrarSucursales();
    const roto = await actualizarSucursalesNucleo(db, {pedir: async () => ({tipo: "lista", cuerpo: []}), ahoraMs: AHORA});
    assert.equal(roto.estado, "fallo");
    assert.equal((await leer("envios/sucursales"))?.lista.length, 3);
  });
});

describe("la cotización dispara la actualización", () => {
  const disparar = async (edadMs: number, ahoraMs = AHORA, falla = false) => {
    let veces = 0;
    const lanzar = async () => {
      veces++;
      if (falla) throw new Error("sin red");
    };
    const lanzo = await dispararSiEsVieja(db, ahoraMs - edadMs, {ahoraMs, lanzar});
    return {lanzo, veces};
  };

  it("con la tabla de hoy no lanza nada; con una de más de un día, sí", async () => {
    assert.deepEqual(await disparar(DIA - HORA), {lanzo: false, veces: 0});
    assert.equal(await contar(db, "envios"), 0);
    assert.deepEqual(await disparar(DIA + HORA), {lanzo: true, veces: 1});
  });

  it("una sola por día, aunque coticen varios a la vez", async () => {
    const juntos = await Promise.all([1, 2, 3, 4, 5].map(() => disparar(2 * DIA)));
    assert.equal(juntos.filter((d) => d.lanzo).length, 1);
    assert.equal((await disparar(2 * DIA, AHORA + HORA)).lanzo, false);
    assert.equal((await disparar(3 * DIA, AHORA + DIA)).lanzo, true);
  });

  it("si no se puede lanzar, la cotización sigue", async () => {
    assert.deepEqual(await disparar(2 * DIA, AHORA, true), {lanzo: false, veces: 1});
  });

  it("recibe la edad de la tabla, y sólo si hubo precio", async () => {
    await sembrarFigura();
    await sembrarEnvios();
    await correr(new AndreaniFalso());
    const edades: number[] = [];
    const anotar = async (medidoEnMs: number) => edades.push(medidoEnMs);
    await cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: "1000"}, {alCotizar: anotar});
    await cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: INEXISTENTE}, {alCotizar: anotar});
    assert.deepEqual(edades, [AHORA]);
  });

  it("corre un archivo que existe, del paquete de una function que existe", () => {
    assert.ok(TRABAJO.steps[0].args[1].endsWith("node lib/envios/cli.js"));
    assert.ok(existsSync(resolve(__dirname, "../envios/cli.js")));
    const [funcion] = TRABAJO.source.storageSource.object.split("/");
    assert.ok(existsSync(resolve(__dirname, `${funcion}.js`)));
  });
});

describe("crearPedido con Andreani", () => {
  const DNI = "30111222";
  const pedir = (envio: Record<string, unknown>) => {
    const base = compra() as {comprador: Record<string, unknown>};
    return crearPedidoNucleo(db, CON_APP_CHECK, {...base, envio, comprador: {...base.comprador, dni: DNI}}, {
      cotizador: new CotizadorAndreani(() => db),
      ahoraMs: ahoraFijo,
    });
  };
  const direccion = (cp: string) => ({
    calle: "Calle de Prueba", numero: "123", localidad: "Ciudad de Prueba", provincia: "Provincia de Prueba", cp,
  });

  beforeEach(async () => {
    await sembrarConfig(db);
    await sembrarFigura();
    await sembrarEnvios();
    await correr(new AndreaniFalso());
  });

  it("cobra lo mismo que mostró cotizarEnvio, y guarda con qué se calculó", async () => {
    const mostrado = (await cotizar("1000")).opciones[0].costo;
    const respuesta = await pedir({modo: "domicilio", correo: "andreani", direccion: direccion("1000")});
    assert.equal(respuesta.total, PRECIO + mostrado);
    const pedido = await leer(`pedidos/${respuesta.pedidoId}`);
    assert.equal(pedido?.costoEnvio, mostrado);
    assert.deepEqual(pedido?.envio.cotizacion, {
      fuente: "andreani",
      version: new Date(AHORA).toISOString(),
      zona: "A",
      alejado: false,
      caja: "de prueba",
      escalonKg: 1,
      valorDeclarado: 3_000_000,
    });
  });

  it("a sucursal cobra lo que mostró, y guarda la dirección de la lista, no la del navegador", async () => {
    await sembrarZonaDel2000();
    await sembrarSucursales();
    const mostrada = (await cotizar("1000")).opciones[2];
    assert.ok(mostrada.modo === "sucursal");
    const trucho = {...mostrada.puntoRetiro, direccion: "Otra calle 999"};
    const respuesta = await pedir({modo: "sucursal", correo: "andreani", puntoRetiro: trucho});
    assert.equal(respuesta.total, PRECIO + mostrada.costo);
    const pedido = await leer(`pedidos/${respuesta.pedidoId}`);
    assert.deepEqual(pedido?.envio.puntoRetiro, mostrada.puntoRetiro);
    assert.equal(pedido?.envio.cotizacion.zona, "B");
  });

  it("a un HOP: cobra el precio de su código, guarda sus datos, y sólo si se ofreció hace menos de una semana", async () => {
    const elegir = (id: string) =>
      pedir({modo: "sucursal", correo: "andreani", puntoRetiro: {...HOP, id, direccion: "Otra calle 999"}});
    // Nadie se lo ofreció todavía.
    await rechazaLlamada(elegir(HOP.id), "failed-precondition", "envio_no_cotizable");

    await cotizarEnvioNucleo(db, CON_APP_CHECK, {lineas: LINEAS, cp: "1000"}, {
      preguntar: async () => ({existe: true, domicilio: 1, puntos: [{punto: HOP, cp: "1001", costo: 5}]}),
    });
    const respuesta = await elegir(HOP.id);
    // Se cobra con la tabla (1.000.000), no con lo que se mostró en vivo.
    assert.equal(respuesta.total, PRECIO + 1_000_000);
    assert.deepEqual((await leer(`pedidos/${respuesta.pedidoId}`))?.envio.puntoRetiro, HOP);

    await rechazaLlamada(elegir("a/b"), "failed-precondition", "envio_no_cotizable");
    await db.doc(`envios/hop/puntos/${HOP.id}`).update({ofrecidoEn: Timestamp.fromMillis(Date.now() - 8 * DIA)});
    await rechazaLlamada(elegir(HOP.id), "failed-precondition", "envio_no_cotizable");
  });

  it("un código sin precio, o una sucursal inventada, no crea el pedido ni toca el stock", async () => {
    await sembrarSucursales();
    await rechazaLlamada(
      pedir({modo: "domicilio", correo: "andreani", direccion: direccion(INEXISTENTE)}),
      "failed-precondition",
      "envio_no_cotizable",
    );
    const puntoRetiro = {tipo: "sucursal", id: "x", nombre: "x", direccion: "x", horario: "x"};
    await rechazaLlamada(
      pedir({modo: "sucursal", correo: "andreani", puntoRetiro}),
      "failed-precondition",
      "envio_no_cotizable",
    );
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal((await leer(`productos/${PRODUCTO}`))?.variantes[VARIANTE].stock, 5);
  });
});
