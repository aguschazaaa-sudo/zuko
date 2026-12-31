// Dónde se retira (ADR 021, sección 4 y su tercera enmienda): de la lista pública de
// Andreani a las sucursales que se ofrecen, y de un código postal a las más cercanas.
// Acá no hay red ni Firestore.

import type { SucursalAndreani, SucursalesAndreani } from "../contratos/index.js";
import { leerPropio } from "./errores.js";

/** Cuántos se muestran, y hasta qué distancia. TODO(dato): propuestas, las define Agus. */
export const MAXIMO_SUCURSALES = 4;
/** En vivo entran también los comercios adheridos (HOP), que son muchos más. */
export const MAXIMO_PUNTOS = 6;
export const DISTANCIA_MAXIMA_KM = 25;
/** Con menos que esto la lista vino rota: son unas 160 (medido el 2026-12-30). */
const MINIMO_CREIBLE = 80;

const CP = /^[1-9][0-9]{3}$/;

type Punto = { lat: number; lng: number };

interface Cruda {
  id?: unknown;
  descripcion?: unknown;
  canal?: unknown;
  direccion?: { calle?: unknown; numero?: unknown; localidad?: unknown; codigoPostal?: unknown };
  coordenadas?: { latitud?: unknown; longitud?: unknown };
  horarioDeAtencion?: unknown;
  datosAdicionales?: { seHaceAtencionAlCliente?: unknown; entregaEnvios?: unknown };
  codigosPostalesAtendidos?: unknown;
}

const texto = (valor: unknown): string =>
  typeof valor === "string" || typeof valor === "number" ? String(valor).replace(/\s+/g, " ").trim().slice(0, 200) : "";

/** undefined si no cae en la Argentina: hay puntos cargados en 0,0. */
function puntoDe(cruda: Cruda): Punto | undefined {
  const lat = Number(cruda.coordenadas?.latitud);
  const lng = Number(cruda.coordenadas?.longitud);
  return lat > -56 && lat < -21 && lng > -74 && lng < -53 ? { lat, lng } : undefined;
}

const atendidos = (cruda: Cruda): string[] =>
  Array.isArray(cruda.codigosPostalesAtendidos)
    ? cruda.codigosPostalesAtendidos.map(texto).filter((cp) => CP.test(cp))
    : [];

/** Las que atienden público y entregan. undefined: no tiene la forma esperada, o son muy pocas. */
export function leerSucursales(cuerpo: unknown): Pick<SucursalesAndreani, "lista" | "ubicaciones"> | undefined {
  if (!Array.isArray(cuerpo)) return undefined;
  const crudas = (cuerpo as (Cruda | null)[]).filter((c): c is Cruda => typeof c === "object" && c !== null);

  const lista: SucursalAndreani[] = [];
  const propias: Cruda[] = [];
  for (const cruda of crudas) {
    const punto = puntoDe(cruda);
    const { seHaceAtencionAlCliente, entregaEnvios } = cruda.datosAdicionales ?? {};
    // B2C: las propias, abiertas a cualquiera. Las otras son agencias y depósitos.
    if (cruda.canal !== "B2C" || seHaceAtencionAlCliente !== true || entregaEnvios !== true || punto === undefined) continue;
    const id = texto(cruda.id);
    const nombre = texto(cruda.descripcion);
    const cp = texto(cruda.direccion?.codigoPostal);
    const calle = texto(`${texto(cruda.direccion?.calle)} ${texto(cruda.direccion?.numero)}`);
    if (id === "" || nombre === "" || calle === "" || !CP.test(cp)) continue;
    const localidad = texto(cruda.direccion?.localidad);
    lista.push({
      id,
      nombre,
      direccion: texto(localidad === "" ? calle : `${calle}, ${localidad}`),
      horario: texto(cruda.horarioDeAtencion) || "Horario a confirmar",
      cp,
      ...punto,
    });
    propias.push(cruda);
  }
  if (lista.length < MINIMO_CREIBLE) return undefined;

  // Dónde queda un código: primero, la sucursal que está ahí; después, quien lo atiende.
  const ubicaciones: Record<string, string> = {};
  const ubicar = (cp: string, punto: Punto) => {
    if (leerPropio(ubicaciones, cp) === undefined) ubicaciones[cp] = `${punto.lat},${punto.lng}`;
  };
  for (const sucursal of lista) ubicar(sucursal.cp, sucursal);
  for (const cruda of [...propias, ...crudas]) {
    const punto = puntoDe(cruda);
    if (punto !== undefined) for (const cp of atendidos(cruda)) ubicar(cp, punto);
  }
  return { lista, ubicaciones };
}

/** Kilómetros en línea recta. A estas distancias alcanza con tratar la Tierra como plana. */
function kilometros(a: Punto, b: Punto): number {
  const radianes = Math.PI / 180;
  const x = (b.lng - a.lng) * radianes * Math.cos(((a.lat + b.lat) / 2) * radianes);
  return 6371 * Math.hypot(x, (b.lat - a.lat) * radianes);
}

/** Dónde queda un código postal, más o menos: [lat, lng]. null si nadie lo atiende. */
export function ubicacionDe({ ubicaciones }: Pick<SucursalesAndreani, "ubicaciones">, cp: string): [number, number] | null {
  const [lat, lng] = (leerPropio(ubicaciones, cp) ?? "").split(",").map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

/** Las más cercanas a un código postal, en orden. Sin ninguna cerca, vacío: se ofrece domicilio. */
export function sucursalesCercanas(guardadas: Pick<SucursalesAndreani, "lista" | "ubicaciones">, cp: string): SucursalAndreani[] {
  const ubicacion = ubicacionDe(guardadas, cp);
  if (ubicacion === null) return [];
  const [lat, lng] = ubicacion;
  return guardadas.lista
    .map((sucursal) => ({ sucursal, km: kilometros({ lat, lng }, sucursal) }))
    .filter(({ km }) => km <= DISTANCIA_MAXIMA_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, MAXIMO_SUCURSALES)
    .map(({ sucursal }) => sucursal);
}
