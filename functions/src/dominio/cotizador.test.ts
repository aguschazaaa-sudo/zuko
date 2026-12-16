// Tests del cotizador falso y de `resolverCostoDeEnvio` (tarea 4.7).

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EnvioSolicitud } from "../contratos/index.js";
import { rechazaCon } from "./ayudas-de-prueba.js";
import {
  CotizadorFalso,
  resolverCostoDeEnvio,
  type Cotizador,
  type EntradaCotizador,
  type ResultadoCotizacion,
} from "./cotizador.js";

const aSucursal: EnvioSolicitud = {
  modo: "sucursal",
  puntoRetiro: { tipo: "sucursal", id: "S-1", nombre: "Sucursal de prueba", direccion: "Calle 1", horario: "9 a 17" },
};
const aConvenir: EnvioSolicitud = { modo: "a_convenir" };

const entrada = (envio: EnvioSolicitud, cantidades: number[]): EntradaCotizador => ({
  envio,
  lineas: cantidades.map((cantidad, i) => ({ productoId: `p${i}`, varianteId: "v", cantidad })),
});

describe("CotizadorFalso", () => {
  it("Devuelve el costo base más el de cada unidad, y dice con qué se cotizó", async () => {
    const cotizador = new CotizadorFalso({ costoBase: 800000, costoPorUnidad: 1000 });
    const resultado = await cotizador.cotizar(entrada(aSucursal, [2, 3]));
    assert.deepEqual(resultado, {
      tipo: "costo",
      costo: 805000,
      cotizacion: { fuente: "falso", version: "prueba" },
    });
  });

  it("Es determinista: la misma entrada da el mismo resultado, las veces que se pregunte", async () => {
    const cotizador = new CotizadorFalso({ costoBase: 123, costoPorUnidad: 7 });
    const primera = await cotizador.cotizar(entrada(aSucursal, [4]));
    const segunda = await cotizador.cotizar(entrada(aSucursal, [4]));
    assert.deepEqual(primera, segunda);
    // Control negativo: otra cantidad da otro costo (no devuelve siempre lo mismo).
    const otra = await cotizador.cotizar(entrada(aSucursal, [5]));
    assert.notDeepEqual(otra, primera);
  });

  it("Un envío a convenir no tiene costo, y lo dice", async () => {
    const resultado = await new CotizadorFalso().cotizar(entrada(aConvenir, [1]));
    assert.equal(resultado.tipo, "a_convenir");
  });

  it("Puede devolver un error, para probar el rechazo de un envío que no se cotiza", async () => {
    const cotizador = new CotizadorFalso({ fallar: { codigo: "variante_sin_medidas", mensaje: "Falta el peso" } });
    const resultado = await cotizador.cotizar(entrada(aSucursal, [1]));
    assert.deepEqual(resultado, { tipo: "error", codigo: "variante_sin_medidas", mensaje: "Falta el peso" });
  });

  it("Anota qué le llegó en cada llamada (para probar que el costo del navegador no pesó)", async () => {
    const cotizador = new CotizadorFalso();
    const pedida = entrada(aSucursal, [1, 2]);
    await cotizador.cotizar(pedida);
    assert.equal(cotizador.llamadas.length, 1);
    assert.deepEqual(cotizador.llamadas[0], pedida);
  });

  it("Cumple la interfaz Cotizador (se puede cambiar por otra clase sin tocar a quien lo usa)", async () => {
    const cotizador: Cotizador = new CotizadorFalso({ costoBase: 5 });
    const resultado = await cotizador.cotizar(entrada(aSucursal, [1]));
    assert.equal(resultado.tipo, "costo");
  });
});

describe("resolverCostoDeEnvio", () => {
  const cotizacion = { fuente: "falso", version: "prueba" };

  it("Un costo pasa tal cual, con su cotización", () => {
    const resultado: ResultadoCotizacion = { tipo: "costo", costo: 800000, cotizacion };
    assert.deepEqual(resolverCostoDeEnvio(resultado), { costo: 800000, cotizacion });
  });

  it("A convenir cobra cero, y guarda con qué se resolvió", () => {
    assert.deepEqual(resolverCostoDeEnvio({ tipo: "a_convenir", cotizacion }), { costo: 0, cotizacion });
  });

  it("Un error de cotización frena el pedido, con el mensaje del cotizador", () => {
    rechazaCon("envio_no_cotizable", () =>
      resolverCostoDeEnvio({ tipo: "error", codigo: "destino_no_cotizable", mensaje: "Revisá el código postal" }),
    );
  });

  it("Un costo con coma o negativo se rechaza: nunca se cobra algo que no es un entero de centavos", () => {
    rechazaCon("monto_invalido", () => resolverCostoDeEnvio({ tipo: "costo", costo: 10.5, cotizacion }));
    rechazaCon("monto_invalido", () => resolverCostoDeEnvio({ tipo: "costo", costo: -1, cotizacion }));
  });
});
