// El cotizador real (ADR 021): calcula el envío con la tabla guardada. NUNCA le
// pregunta nada a Andreani: si su página se cae, se vende igual.
//
// Falla cerrado. Sin configuración, sin tabla, con un código postal que no está o una
// figura sin peso, no hay precio, y sin precio no hay pedido con envío. Lo usan
// `cotizarEnvio` (para mostrar) y `crearPedido` (para cobrar): es la misma cuenta.

import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {
  configEnvios,
  sucursalesAndreani,
  tablaAndreani,
  zonaDeCp,
  type ConfigEnvios,
  type OpcionEnvio,
  type PuntoRetiro,
  type SucursalAndreani,
  type SucursalesAndreani,
  type TablaAndreani,
  type ZonaDeCp,
} from "../../contratos/index.js";
import {
  VALOR_DECLARADO,
  armarPaquete,
  escalonDe,
  normalizarCp,
  porcentajeDe,
  precioADomicilio,
  precioASucursal,
  sucursalesCercanas,
} from "../../dominio/index.js";
import type {
  CodigoErrorCotizador,
  Cotizador,
  EntradaCotizador,
  ItemACotizar,
  ResultadoCotizacion,
} from "../../dominio/index.js";

type Rechazo = Extract<ResultadoCotizacion, {tipo: "error"}>;
type Costo = Extract<ResultadoCotizacion, {tipo: "costo"}>;

const MENSAJES: Record<CodigoErrorCotizador, string> = {
  destino_no_cotizable: "No tenemos precio de envío para ese código postal. Revisalo, o elegí «a convenir».",
  variante_sin_medidas: "Todavía no podemos calcular el envío de una de las figuras: elegí «a convenir».",
  no_entra_en_ninguna_caja: "Lo que llevás no entra en una sola caja: elegí «a convenir» y lo coordinamos.",
  servicio_no_disponible: "Todavía no se puede calcular ese envío: elegí «a convenir».",
};

const rechazo = (codigo: CodigoErrorCotizador): Rechazo => ({tipo: "error", codigo, mensaje: MENSAJES[codigo]});

/** La tabla de hoy y el paquete ya armado: lo que no depende del destino. */
interface Base {
  tipo: "base";
  config: ConfigEnvios;
  tabla: TablaAndreani;
  caja: string;
  escalonKg: number;
}

const refTabla = (db: Firestore) => db.collection("envios").doc("andreani");

async function prepararBase(db: Firestore, lineas: readonly ItemACotizar[]): Promise<Rechazo | Base> {
  const [snapConfig, snapTabla] = await db.getAll(db.collection("config").doc("envios"), refTabla(db));
  if (!snapConfig.exists || !snapTabla.exists) return rechazo("servicio_no_disponible");
  const config = configEnvios.safeParse(snapConfig.data());
  const tabla = tablaAndreani.safeParse(snapTabla.data());
  if (!config.success || !tabla.success) {
    logger.error("La configuración o la tabla de envíos no cumple el contrato");
    return rechazo("servicio_no_disponible");
  }
  // Una tabla medida desde otro origen no dice nada de los envíos que salen de acá.
  if (!config.data.correosActivos.includes("andreani") || config.data.cpOrigen !== tabla.data.cpOrigen) {
    return rechazo("servicio_no_disponible");
  }
  const paquete = armarPaquete(lineas, config.data.cajas, config.data.embalajeEstimado);
  if (paquete.tipo !== "paquete") return rechazo(paquete.tipo);
  const escalonKg = escalonDe(paquete.pesoGramos, paquete.volumenMm3);
  if (escalonKg === undefined) return rechazo("no_entra_en_ninguna_caja");
  return {tipo: "base", config: config.data, tabla: tabla.data, caja: paquete.caja, escalonKg};
}

/** La zona de cada código, si se averiguó con esta misma tabla. */
async function leerZonas(db: Firestore, {tabla}: Base, cps: readonly string[]): Promise<Map<string, ZonaDeCp>> {
  const zonas = new Map<string, ZonaDeCp>();
  if (cps.length === 0) return zonas;
  const snaps = await db.getAll(...[...new Set(cps)].map((cp) => refTabla(db).collection("cps").doc(cp)));
  for (const snap of snaps) {
    const zona = zonaDeCp.safeParse(snap.data());
    if (zona.success && zona.data.mapa === tabla.mapa) zonas.set(snap.id, zona.data);
  }
  return zonas;
}

function costear(base: Base, zona: ZonaDeCp | undefined, modo: "domicilio" | "sucursal"): Rechazo | Costo {
  const {config, tabla, caja, escalonKg} = base;
  if (zona === undefined) return rechazo("destino_no_cotizable");
  const aSucursal = modo === "sucursal";
  const precio = (aSucursal ? precioASucursal : precioADomicilio)(tabla, zona, escalonKg);
  if (precio === undefined) return rechazo("destino_no_cotizable");
  const {margenPorcentaje} = config;
  return {
    tipo: "costo",
    costo: precio + (margenPorcentaje === undefined ? 0 : porcentajeDe(precio, margenPorcentaje)),
    cotizacion: {
      fuente: "andreani",
      version: new Date(tabla.medidoEn.toMillis()).toISOString(),
      zona: aSucursal ? (zona.zonaSucursal ?? zona.zonaDomicilio) : zona.zonaDomicilio,
      // El recargo por alejado es sólo a domicilio.
      alejado: !aSucursal && zona.alejado,
      caja,
      escalonKg,
      valorDeclarado: VALOR_DECLARADO,
    },
  };
}

/** La lista guardada, o undefined si todavía no se bajó: se ofrece sólo domicilio. */
async function leerSucursalesGuardadas(db: Firestore): Promise<SucursalesAndreani | undefined> {
  const snap = await db.collection("envios").doc("sucursales").get();
  if (!snap.exists) return undefined;
  const leidas = sucursalesAndreani.safeParse(snap.data());
  if (leidas.success) return leidas.data;
  logger.error("La lista de sucursales no cumple el contrato");
  return undefined;
}

const puntoDe = ({id, nombre, direccion, horario}: SucursalAndreani): PuntoRetiro => ({
  tipo: "sucursal",
  id,
  nombre,
  direccion,
  horario,
});

/**
 * Todo lo que se le puede ofrecer a ese código postal: a domicilio, y las sucursales más
 * cercanas, cada una con SU precio (el de mandar hasta la sucursal, no hasta la casa).
 */
export async function cotizarOpciones(
  db: Firestore,
  cpEscrito: string,
  lineas: readonly ItemACotizar[],
): Promise<Rechazo | {tipo: "opciones"; opciones: OpcionEnvio[]; medidoEnMs: number}> {
  const cp = normalizarCp(cpEscrito);
  if (cp === undefined) return rechazo("destino_no_cotizable");
  const base = await prepararBase(db, lineas);
  if (base.tipo === "error") return base;

  const guardadas = await leerSucursalesGuardadas(db);
  const cercanas = guardadas === undefined ? [] : sucursalesCercanas(guardadas, cp);
  const zonas = await leerZonas(db, base, [cp, ...cercanas.map((sucursal) => sucursal.cp)]);

  const opciones: OpcionEnvio[] = [];
  const domicilio = costear(base, zonas.get(cp), "domicilio");
  if (domicilio.tipo === "costo") opciones.push({modo: "domicilio", correo: "andreani", costo: domicilio.costo});
  for (const sucursal of cercanas) {
    const retiro = costear(base, zonas.get(sucursal.cp), "sucursal");
    if (retiro.tipo !== "costo") continue;
    opciones.push({modo: "sucursal", correo: "andreani", costo: retiro.costo, puntoRetiro: puntoDe(sucursal)});
  }
  if (opciones.length === 0) return rechazo("destino_no_cotizable");
  return {tipo: "opciones", opciones, medidoEnMs: base.tabla.medidoEn.toMillis()};
}

/** Lo que usa `crearPedido`. */
export class CotizadorAndreani implements Cotizador {
  constructor(private readonly db: () => Firestore) {}

  async cotizar({envio, lineas}: EntradaCotizador): Promise<ResultadoCotizacion> {
    if (envio.modo === "a_convenir") {
      return {tipo: "a_convenir", cotizacion: {fuente: "a_convenir", version: "sin-cotizador"}};
    }
    if (envio.correo !== "andreani") return rechazo("servicio_no_disponible");
    const db = this.db();
    const base = await prepararBase(db, lineas);
    if (base.tipo === "error") return base;

    if (envio.modo === "domicilio") {
      const cp = normalizarCp(envio.direccion.cp);
      if (cp === undefined) return rechazo("destino_no_cotizable");
      return costear(base, (await leerZonas(db, base, [cp])).get(cp), "domicilio");
    }

    // Del navegador se usa sólo el id: un retiro en un lugar que no existe no se cobra, y
    // la dirección que queda en el pedido es la de la lista.
    const guardadas = await leerSucursalesGuardadas(db);
    const elegida = guardadas?.lista.find((sucursal) => sucursal.id === envio.puntoRetiro.id);
    if (elegida === undefined || envio.puntoRetiro.tipo !== "sucursal") return rechazo("servicio_no_disponible");
    const costo = costear(base, (await leerZonas(db, base, [elegida.cp])).get(elegida.cp), "sucursal");
    return costo.tipo === "costo" ? {...costo, puntoRetiro: puntoDe(elegida)} : costo;
  }
}
