// Dónde se retira (ADR 021). Los datos son de mentira, con la forma de la lista pública.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAXIMO_SUCURSALES, leerSucursales, sucursalesCercanas } from "./sucursales.js";

/** Un grado de latitud son unos 111 km. */
const cruda = (id: number, lat: number, cambios: Record<string, unknown> = {}) => ({
  id,
  descripcion: `SUCURSAL ${id}`,
  canal: "B2C",
  direccion: { calle: "Calle  de Prueba", numero: "123", localidad: "Ciudad", codigoPostal: String(5000 + id) },
  coordenadas: { latitud: String(lat), longitud: "-64" },
  horarioDeAtencion: "Lunes a viernes de 9 a 17",
  datosAdicionales: { seHaceAtencionAlCliente: true, entregaEnvios: true },
  codigosPostalesAtendidos: [] as unknown[],
  ...cambios,
});
/** Relleno lejos de todo, para que la lista sea creíble. */
const relleno = Array.from({ length: 100 }, (_, i) => cruda(1000 + i, -50));
const leer = (...crudas: unknown[]) => {
  const leidas = leerSucursales([...crudas, ...relleno]);
  assert.ok(leidas);
  return leidas;
};
const ids = (leidas: ReturnType<typeof leer>, cp: string) => sucursalesCercanas(leidas, cp).map((s) => s.id);

describe("leerSucursales", () => {
  it("arma la dirección, y sin horario lo dice", () => {
    const { lista } = leer(cruda(1, -31), cruda(2, -31, { horarioDeAtencion: "" }));
    assert.equal(lista[0].direccion, "Calle de Prueba 123, Ciudad");
    assert.equal(lista[0].horario, "Lunes a viernes de 9 a 17");
    assert.equal(lista[1].horario, "Horario a confirmar");
  });

  it("deja afuera las que no atienden público, no entregan, no son propias o no se sabe dónde están", () => {
    const { lista } = leer(
      cruda(1, -31),
      cruda(2, -31, { datosAdicionales: { seHaceAtencionAlCliente: false, entregaEnvios: true } }),
      cruda(3, -31, { datosAdicionales: { seHaceAtencionAlCliente: true, entregaEnvios: false } }),
      cruda(4, -31, { canal: "B2B" }),
      cruda(5, 0),
      cruda(6, -31, { direccion: { calle: "x", codigoPostal: "" } }),
      null,
    );
    assert.deepEqual(lista.filter((s) => Number(s.id) < 1000).map((s) => s.id), ["1"]);
  });

  it("una lista con otra forma, o casi vacía, no se usa", () => {
    assert.equal(leerSucursales({ error: "x" }), undefined);
    assert.equal(leerSucursales([cruda(1, -31)]), undefined);
    assert.ok(leerSucursales(relleno));
  });
});

describe("sucursalesCercanas", () => {
  it("de la más cercana a la más lejana, hasta el máximo y sin las de lejos", () => {
    const leidas = leer(cruda(3, -31.1), cruda(1, -31), cruda(2, -31.05), cruda(4, -31.15), cruda(5, -31.2), cruda(6, -32));
    assert.deepEqual(ids(leidas, "5001"), ["1", "2", "3", "4"]);
    assert.equal(MAXIMO_SUCURSALES, 4);
    assert.deepEqual(ids(leidas, "5006"), ["6"]);
  });

  it("ubica un código sin sucursal por quien lo atiende, aunque ése no entregue", () => {
    const deposito = cruda(2, -31.01, { canal: "B2B", codigosPostalesAtendidos: [5555, "mal"] });
    assert.deepEqual(ids(leer(cruda(1, -31), deposito), "5555"), ["1"]);
  });

  it("un código que nadie atiende no tiene sucursales", () => {
    assert.deepEqual(ids(leer(cruda(1, -31)), "9999"), []);
  });
});
