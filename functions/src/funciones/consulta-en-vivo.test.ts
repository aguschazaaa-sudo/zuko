// El programa que corre en Cloud Build (comun/consulta-en-vivo.ts), corrido de verdad con
// python3 contra un Andreani y un Georef de mentira, en esta misma máquina.

import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {mkdtempSync, readFileSync} from "node:fs";
import {createServer, type Server} from "node:http";
import type {AddressInfo} from "node:net";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, before, beforeEach, describe, it} from "node:test";
import {promisify} from "node:util";
import {CONSULTA_EN_VIVO} from "./comun/consulta-en-vivo.js";
import {datosDe, leerSalida, trabajoEnVivo, type Pregunta} from "./comun/en-vivo.js";

const correrArchivo = promisify(execFile);

const punto = (cambios: Record<string, unknown>) => ({
  tipo: "dealer", id: "hop-1", idSucursal: null, nombreFantasia: "Kiosco", descripcion: "PUNTO HOP",
  direccionSucursal: "Calle 1, Pueblo de Prueba, Salta", horarioDeAtencion: "9 a 17", entregaEnvios: true, distancia: 100,
  ...cambios,
});
const LOCALIDADES: Record<string, unknown[]> = {
  "4444": [
    {codigoPostal: "4444", localidad: "EL MOLINO", provincia: "SALTA"},
    {codigoPostal: "4444", localidad: "PUEBLO DE PRUEBA", provincia: "SALTA"},
    {codigoPostal: "44440", localidad: "OTRO", provincia: "SALTA"},
  ],
  "la cumbrecita": [
    {codigoPostal: "4000", localidad: "LA CUMBRECITA", provincia: "TUCUMAN"},
    {codigoPostal: "4455", localidad: "LA CUMBRECITA", provincia: "SALTA"},
  ],
};

describe("la consulta en vivo", () => {
  let servidor: Server;
  let puntos: unknown;
  let caido: string;
  let pedidos: string[];
  /** Lo que ocupó la última salida, en bytes. */
  let largo = 0;

  before(async () => {
    servidor = createServer((pedido, respuesta) => {
      let cuerpo = "";
      pedido.on("data", (parte) => (cuerpo += String(parte)));
      pedido.on("end", () => {
        const url = new URL(pedido.url ?? "", "http://x");
        const contestar = (dato: unknown, codigo = 200) => {
          respuesta.writeHead(codigo).end(typeof dato === "string" ? dato : JSON.stringify(dato));
        };
        pedidos.push(url.pathname + url.search);
        if (caido !== "" && url.pathname.includes(caido)) return contestar("<h1>Internal Server Error</h1>", 500);
        if (url.pathname.endsWith("/locations")) return contestar(LOCALIDADES[url.searchParams.get("search") ?? ""] ?? []);
        if (url.pathname.endsWith("/byCoordenadas")) return typeof puntos === "string" ? contestar(puntos, 500) : contestar(puntos);
        if (url.pathname.endsWith("/prices")) {
          const {codigoPostalDestino: cp} = JSON.parse(cuerpo) as {codigoPostalDestino: string};
          return contestar([{type: "branch", price: Number(cp)}, {type: "home", price: Number(cp) + 0.5}]);
        }
        // Georef: contesta un nombre PARECIDO para "El Molino", como el de verdad.
        const {localidades} = JSON.parse(cuerpo) as {localidades: {nombre: string}[]};
        contestar({
          resultados: localidades.map(({nombre}) => ({
            localidades: [
              nombre === "PUEBLO DE PRUEBA"
                ? {nombre: "Pueblo de Prueba", centroide: {lat: -24.5, lon: -65.5}}
                : {nombre: "Segundo Molino", centroide: {lat: -26, lon: -66}},
            ],
          })),
        });
      });
    });
    await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  });
  after(() => servidor.close());
  beforeEach(() => {
    puntos = [];
    caido = "";
    pedidos = [];
  });

  const correr = async (cambios: Partial<Pregunta> = {}) => {
    const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    const pregunta: Pregunta = {origen: "1425", cp: "4444", escalonKg: 2, propias: {"77": "4466"}, respaldo: [-30, -60], ...cambios};
    const salida = mkdtempSync(join(tmpdir(), "consulta-"));
    await correrArchivo("python3", ["-c", CONSULTA_EN_VIVO], {
      env: {...process.env, BUILDER_OUTPUT: salida, PREGUNTA: JSON.stringify(datosDe(pregunta, {andreani: base, georef: base}))},
    });
    const crudo = readFileSync(join(salida, "output"));
    largo = crudo.length;
    return leerSalida(crudo.toString("utf8"));
  };
  const bien = async (cambios?: Partial<Pregunta>) => {
    const leida = await correr(cambios);
    assert.ok(leida !== undefined && leida !== "bloqueado");
    return leida;
  };

  it("cada punto, del más cercano al más lejano, con el precio de SU código postal", async () => {
    puntos = [
      punto({id: "lejos", distancia: 26_000}),
      punto({id: "no-entrega", distancia: 1, entregaEnvios: false}),
      punto({id: "otro-pueblo", distancia: 3000, direccionSucursal: "Calle 2, La Cumbrecita, Salta"}),
      punto({tipo: "Sucursal", idSucursal: 77, descripcion: "PROPIA", distancia: 9000}),
      punto({id: "mismo-pueblo", distancia: 200}),
    ];
    const {existe, domicilio, puntos: leidos} = await bien();
    assert.equal(existe, true);
    assert.equal(domicilio, 444_450);
    assert.deepEqual(leidos?.map(({punto: p, cp, costo}) => [p.tipo, p.id, p.nombre, cp, costo]), [
      ["hop", "mismo-pueblo", "Kiosco", "4444", 444_400],
      // En Salta, no en Tucumán, que sale primero en la búsqueda.
      ["hop", "otro-pueblo", "Kiosco", "4455", 445_500],
      ["sucursal", "77", "PROPIA", "4466", 446_600],
    ]);
  });

  it("busca alrededor de la localidad que el mapa conoce de verdad, no de una parecida", async () => {
    await bien();
    assert.ok(pedidos.includes("/sucursales/byCoordenadas?lat=-24.5&lng=-65.5"));
  });

  it("si el mapa no contesta, usa la ubicación guardada", async () => {
    caido = "localidades";
    await bien();
    assert.ok(pedidos.includes("/sucursales/byCoordenadas?lat=-30&lng=-60"));
  });

  it("no hay ninguno cerca (vacío) no es lo mismo que no se pudo averiguar (null)", async () => {
    assert.deepEqual((await bien()).puntos, []);
    caido = "byCoordenadas";
    const {puntos: leidos, domicilio} = await bien();
    assert.equal(leidos, null);
    assert.equal(domicilio, 444_450);
  });

  it("un código que Andreani no conoce no existe, y no se busca nada más", async () => {
    assert.deepEqual(await bien({cp: "9999"}), {existe: false, domicilio: null, puntos: []});
    assert.equal(pedidos.some((p) => p.includes("byCoordenadas")), false);
  });

  it("la página del cortafuegos es un bloqueo; una caída, no", async () => {
    puntos = "<h1>Web Page Blocked!</h1>";
    assert.equal(await correr(), "bloqueado");
  });

  it("con seis puntos de textos largos, la salida entra en los 4 KB de Cloud Build", async () => {
    puntos = Array.from({length: 9}, (_, i) =>
      punto({id: `7a590262-43cd-4151-80a4-b8d3f58fc5d${i}`, nombreFantasia: "ñ".repeat(300), direccionSucursal: "é".repeat(300), horarioDeAtencion: "á".repeat(300)}),
    );
    const {puntos: leidos} = await bien();
    assert.equal(leidos?.length, 6);
    assert.ok(largo < 4096, `son ${largo} bytes`);
  });

  it("no lleva ningún signo pesos: Cloud Build lo tomaría por una variable suya", () => {
    const pregunta: Pregunta = {origen: "1425", cp: "4444", escalonKg: 2, propias: {}, respaldo: null};
    const [{args, env}] = trabajoEnVivo(pregunta).steps;
    assert.equal(args.join("").includes("$"), false);
    assert.equal(env?.join("").includes("$"), false);
    assert.throws(() => trabajoEnVivo({...pregunta, cp: "5000; rm -rf /"}));
  });
});
