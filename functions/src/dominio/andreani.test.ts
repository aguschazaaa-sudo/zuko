// Tests de cómo cobra Andreani (ADR 021). Los precios hasta 1 kg son los que se
// midieron el 2026-12-12; los de los otros pesos son inventados, y sólo respetan que
// un peso mayor no sale menos.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CajaEnvio, TablaAndreani, TarifaZona, ZonaDeCp } from "../contratos/index.js";
import {
  ESCALONES_KG,
  armarPaquete,
  conRecargoAlejado,
  descubrirZonas,
  escalonDe,
  normalizarCp,
  precioADomicilio,
  problemasDeTabla,
  reconocerZona,
} from "./andreani.js";
import { AHORA, instanteDe } from "./ayudas-de-prueba.js";
import type { ItemACotizar } from "./cotizador.js";

/** Cada escalón suma 100.000 centavos sobre el anterior. */
const tarifa = (sucursal: number, domicilio: number): TarifaZona =>
  Object.fromEntries(
    ESCALONES_KG.map((kg, i) => [String(kg), { sucursal: sucursal + i * 100_000, domicilio: domicilio + i * 100_000 }]),
  );
const TARIFAS: Record<string, TarifaZona> = {
  A: tarifa(924_200, 1_283_300),
  B: tarifa(1_138_700, 1_470_200),
  C: tarifa(1_249_200, 1_602_800),
  D: tarifa(1_252_600, 1_680_400),
};
const A_5KG = 300_000;

const caja = (nombre: string, lado: number, maximoPiezas = 4): CajaEnvio => ({
  nombre,
  afueraMm: { largo: lado + 10, ancho: lado + 10, alto: lado + 10 },
  adentroMm: { largo: lado, ancho: lado, alto: lado },
  pesoVacioGramos: 100,
  maximoPiezas,
});
const item = (cambios: Partial<ItemACotizar> = {}): ItemACotizar => ({
  productoId: "p",
  varianteId: "v",
  cantidad: 1,
  pesoGramos: 200,
  medidasMm: { largo: 80, ancho: 60, alto: 120 },
  ...cambios,
});

describe("normalizarCp", () => {
  it("acepta el de cuatro números y los dos formatos con letras", () => {
    for (const cp of ["1425", " 1425 ", "C1425", "c1425abc"]) assert.equal(normalizarCp(cp), "1425");
  });
  it("lo que no es un código postal no se adivina", () => {
    for (const cp of ["", "0425", "142", "14255", "C1425AB", "calle 1425"]) assert.equal(normalizarCp(cp), undefined);
  });
});

describe("armarPaquete", () => {
  it("elige la caja más chica donde entra, y suma el peso de la caja vacía", () => {
    const paquete = armarPaquete([item()], [caja("grande", 300), caja("chica", 130)]);
    assert.equal(paquete.tipo, "paquete");
    assert.equal(paquete.tipo === "paquete" && paquete.caja, "chica");
    assert.equal(paquete.tipo === "paquete" && paquete.pesoGramos, 300);
  });
  it("una pieza más larga que la caja no entra aunque sobre volumen", () => {
    const larga = item({ medidasMm: { largo: 10, ancho: 10, alto: 200 } });
    assert.equal(armarPaquete([larga], [caja("chica", 130)]).tipo, "no_entra_en_ninguna_caja");
  });
  it("dos piezas que juntas pasan el volumen no entran; una sola, sí", () => {
    const cubo = { medidasMm: { largo: 120, ancho: 120, alto: 120 } };
    assert.equal(armarPaquete([item({ ...cubo, cantidad: 1 })], [caja("c", 130)]).tipo, "paquete");
    assert.equal(armarPaquete([item({ ...cubo, cantidad: 2 })], [caja("c", 130)]).tipo, "no_entra_en_ninguna_caja");
  });
  it("el tope de piezas manda aunque el volumen alcance", () => {
    const lineas = [item({ cantidad: 2 })];
    assert.equal(armarPaquete(lineas, [caja("c", 300, 1)]).tipo, "no_entra_en_ninguna_caja");
    assert.equal(armarPaquete(lineas, [caja("c", 300, 2)]).tipo, "paquete");
  });
  it("sin peso o sin medidas no se cotiza: no se inventa", () => {
    assert.equal(armarPaquete([item({ pesoGramos: undefined })], [caja("c", 300)]).tipo, "variante_sin_medidas");
    assert.equal(armarPaquete([item(), item({ medidasMm: undefined })], [caja("c", 300)]).tipo, "variante_sin_medidas");
  });
});

describe("armarPaquete sin cajas cargadas: estima", () => {
  it("suma 2 cm de relleno de cada lado de la figura, y 200 g de embalaje", () => {
    // 8 × 6 × 12 cm pasa a 12 × 10 × 16 = 1.920 cm³.
    assert.deepEqual(armarPaquete([item()], []), {
      tipo: "paquete", caja: "estimada", volumenMm3: 1_920_000, pesoGramos: 400,
    });
  });
  it("cada figura suma su lugar, y el embalaje se cuenta una vez", () => {
    const paquete = armarPaquete([item(), item({ varianteId: "w", cantidad: 2 })], []);
    assert.deepEqual(paquete, { tipo: "paquete", caja: "estimada", volumenMm3: 5_760_000, pesoGramos: 800 });
  });
  it("usa el relleno y el peso que se carguen", () => {
    assert.deepEqual(armarPaquete([item()], [], { rellenoMm: 10, pesoGramos: 50 }), {
      tipo: "paquete", caja: "estimada", volumenMm3: 1_120_000, pesoGramos: 250,
    });
  });
  it("una figura sin peso o sin medidas tampoco se estima", () => {
    assert.equal(armarPaquete([item({ pesoGramos: undefined })], []).tipo, "variante_sin_medidas");
    assert.equal(armarPaquete([item({ medidasMm: undefined })], []).tipo, "variante_sin_medidas");
  });
});

describe("escalonDe", () => {
  const cm = (largo: number, ancho: number, alto: number) => largo * ancho * alto * 1000;
  it("cuenta el volumen: 2850 cm³ paga 1 kg y 2860 paga 2", () => {
    assert.equal(escalonDe(200, cm(19, 15, 10)), 1);
    assert.equal(escalonDe(200, cm(22, 13, 10)), 2);
  });
  it("cuenta el peso cuando es el mayor", () => {
    assert.equal(escalonDe(1000, cm(5, 5, 5)), 1);
    assert.equal(escalonDe(1001, cm(5, 5, 5)), 2);
    assert.equal(escalonDe(5001, cm(5, 5, 5)), 10);
  });
  it("más de 30 kg no tiene escalón", () => {
    assert.equal(escalonDe(30_000, cm(5, 5, 5)), 30);
    assert.equal(escalonDe(30_001, cm(5, 5, 5)), undefined);
  });
});

describe("el precio a domicilio", () => {
  const tabla: TablaAndreani = {
    mapa: "m", cpOrigen: "1425", medidoEn: instanteDe(AHORA), valorDeclarado: 3_000_000, tarifas: TARIFAS, controles: {},
  };
  const zona = (cambios: Partial<ZonaDeCp> = {}): ZonaDeCp => ({
    mapa: "m", zonaSucursal: "C", zonaDomicilio: "B", alejado: false, medidoEn: instanteDe(AHORA), ...cambios,
  });
  it("usa la zona de domicilio, no la de sucursal", () => {
    assert.equal(precioADomicilio(tabla, zona(), 1), 1_470_200);
  });
  it("un destino alejado paga 15 % más, sin contar los $363 del seguro", () => {
    // 1.470.200 − 36.300 = 1.433.900; el 15 % son 215.085.
    assert.equal(conRecargoAlejado(1_470_200), 1_685_285);
    assert.equal(precioADomicilio(tabla, zona({ alejado: true }), 1), 1_685_285);
  });
  it("una zona o un peso que la tabla no tiene no da precio", () => {
    assert.equal(precioADomicilio(tabla, zona({ zonaDomicilio: "Z" }), 1), undefined);
    assert.equal(precioADomicilio(tabla, zona({ zonaDomicilio: "constructor" }), 1), undefined);
    assert.equal(precioADomicilio(tabla, zona(), 4), undefined);
  });
});

describe("reconocerZona", () => {
  it("reconoce una zona común y una alejada", () => {
    assert.deepEqual(reconocerZona({ sucursal: 924_200 + A_5KG, domicilio: 1_283_300 + A_5KG }, TARIFAS), {
      zonaSucursal: "A", zonaDomicilio: "A", alejado: false,
    });
    const alejado = conRecargoAlejado(1_680_400 + A_5KG);
    assert.deepEqual(reconocerZona({ sucursal: 1_252_600 + A_5KG, domicilio: alejado }, TARIFAS), {
      zonaSucursal: "D", zonaDomicilio: "D", alejado: true,
    });
  });
  it("un código puede tener dos tarifas: C a sucursal y B con recargo a domicilio (el 2354 desde CABA)", () => {
    const medido = { sucursal: 1_249_200 + A_5KG, domicilio: conRecargoAlejado(1_470_200 + A_5KG) };
    assert.deepEqual(reconocerZona(medido, TARIFAS), { zonaSucursal: "C", zonaDomicilio: "B", alejado: true });
  });
  it("sin precio a sucursal, se sabe la de domicilio", () => {
    assert.deepEqual(reconocerZona({ sucursal: null, domicilio: 1_283_300 + A_5KG }, TARIFAS), {
      zonaSucursal: null, zonaDomicilio: "A", alejado: false,
    });
  });
  it("un precio que no es ninguno no se aproxima", () => {
    assert.equal(reconocerZona({ sucursal: 924_200 + A_5KG, domicilio: 1_283_300 + A_5KG + 100 }, TARIFAS), undefined);
    assert.equal(reconocerZona({ sucursal: 924_200 + A_5KG + 1, domicilio: 1_283_300 + A_5KG }, TARIFAS), undefined);
    assert.equal(reconocerZona({ sucursal: 924_200 + A_5KG, domicilio: null }, TARIFAS), undefined);
  });
  it("si coincide con dos zonas, no elige", () => {
    const repetidas = { A: TARIFAS.A, B: TARIFAS.A };
    assert.equal(reconocerZona({ sucursal: 924_200 + A_5KG, domicilio: 1_283_300 + A_5KG }, repetidas), undefined);
  });
});

describe("descubrirZonas", () => {
  it("una por precio a sucursal, de la más barata a la más cara, con una ciudad sin recargo", () => {
    const zonas = descubrirZonas({
      "9410": { sucursal: 900, domicilio: 1500 },
      "9400": { sucursal: 900, domicilio: 1300 },
      "1425": { sucursal: 500, domicilio: 700 },
      "4000": { sucursal: null, domicilio: 700 },
    });
    assert.deepEqual(zonas, [{ zona: "A", cp: "1425" }, { zona: "B", cp: "9400" }]);
  });
});

describe("problemasDeTabla", () => {
  const buena = { tarifas: TARIFAS, controles: { "1425": "A/A" } };
  const cambiar = (zona: string, kg: string, sucursal: number, domicilio: number) => ({
    ...buena,
    tarifas: { ...TARIFAS, [zona]: { ...TARIFAS[zona], [kg]: { sucursal, domicilio } } },
  });
  it("una tabla completa entra, sola o contra la de ayer (control positivo)", () => {
    assert.deepEqual(problemasDeTabla(buena, undefined), []);
    assert.deepEqual(problemasDeTabla(buena, buena), []);
  });
  it("vacía, o con un escalón de menos, no entra", () => {
    assert.notDeepEqual(problemasDeTabla({ tarifas: {}, controles: {} }, undefined), []);
    const { "3": _tres, ...sinTres } = TARIFAS.A;
    assert.notDeepEqual(problemasDeTabla({ ...buena, tarifas: { ...TARIFAS, A: sinTres } }, undefined), []);
  });
  it("el precio de 50 kg en el escalón de 3 no entra: el de 5 sale menos", () => {
    assert.notDeepEqual(problemasDeTabla(cambiar("A", "3", 9_000_000, 9_500_000), undefined), []);
  });
  it("un salto de más del 30 % frena, y con un tope más alto cargado a mano, pasa", () => {
    // 40 % sobre 2.052.600 y 2.480.400.
    const subida = cambiar("D", "30", 2_873_640, 3_472_560);
    assert.notDeepEqual(problemasDeTabla(subida, buena), []);
    assert.deepEqual(problemasDeTabla(subida, buena, 50), []);
  });
  it("si falta una zona o un control cambió, no entra", () => {
    const { D: _d, ...tres } = TARIFAS;
    assert.notDeepEqual(problemasDeTabla({ ...buena, tarifas: tres }, buena), []);
    assert.notDeepEqual(problemasDeTabla({ ...buena, controles: { "1425": "B/B" } }, buena), []);
  });
});
