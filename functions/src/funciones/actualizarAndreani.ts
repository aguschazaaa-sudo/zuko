// actualizarAndreani (ADR 021, secciones 1 y 8, y su enmienda del 2026-12-30): la
// programada que lee el cotizador público de Andreani y mantiene la tabla propia.
//
// Cada hora hace, a lo sumo, dos cosas:
//   1. Una vez por día vuelve a medir los precios: las ciudades de control a 5 kg y los
//      nueve escalones de una ciudad por zona. Entran todos o no entra ninguno.
//   2. Mientras falte, averigua la zona de otro lote de códigos postales. Terminada la
//      lista no pregunta más, hasta que pasen tres meses o cambie el origen.
//
// Sin `config/envios`, o sin "andreani" en sus correos activos, no hace NADA: está
// desplegada y apagada hasta que Agus cargue la configuración.
//
// Va de a una consulta por vez. Si Andreani nos frena (401, 403 o 429), para y no
// vuelve a preguntar por un día: no se insiste donde no nos quieren.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onSchedule} from "firebase-functions/scheduler";
import {
  barridoAndreani,
  configEnvios,
  tablaAndreani,
  type BarridoAndreani,
  type ConfigEnvios,
  type TablaAndreani,
  type TarifaZona,
} from "../contratos/index.js";
import {
  ESCALONES_KG,
  KG_PARA_RECONOCER,
  VALOR_DECLARADO,
  descubrirZonas,
  problemasDeTabla,
  reconocerZona,
  type PrecioMedido,
} from "../dominio/index.js";
import {andreaniReal, type Andreani, type SinRespuesta} from "./comun/andreani.js";
import {firestoreDeProduccion} from "./comun/fase5-ayudas.js";
import {REGION} from "./comun/llamada.js";

/** El texto fijo de los avisos: es lo que tiene que mirar la alerta. */
export const MARCADOR_DE_FALLO = "actualizarAndreani: fallo";

const HORA = 60 * 60 * 1000;
const DIA = 24 * HORA;
/** Un poco menos de un día, para que la corrida de cada hora no se vaya corriendo. */
const PRECIOS_VIEJOS = 23 * HORA;
const SIN_ACTUALIZAR_AVISA = 15 * DIA;
const ZONAS_VIEJAS = 90 * DIA;

const PRIMER_CP = 1000;
const ULTIMO_CP = 9431;
/** Entra en una sola escritura de Firestore (hasta 500) con lugar para el avance. */
const LOTE = 400;
/** Con el tope de la function en 540 s, deja tiempo para guardar. */
const TIEMPO_DE_BARRIDO = 6 * 60 * 1000;
/**
 * Tantos precios seguidos sin explicar, con una tabla que no es de recién, no son
 * rarezas: Andreani cambió la tarifa. El lote no se guarda y se repite después.
 */
const SEGUIDOS_SIN_EXPLICAR = 10;
const TABLA_DE_RECIEN = 2 * HORA;

/** Las ciudades de control: una por jurisdicción, y alguna alejada. */
export const CONTROLES = [
  "1425", "1900", "2000", "3000", "3100", "3300", "3400", "3500", "3600", "4000", "4200", "4400",
  "4600", "4700", "5000", "5300", "5400", "5500", "5700", "6300", "7600", "8300", "8500", "9103",
  "9400", "9410",
] as const;

export interface OpcionesActualizar {
  andreani: Andreani;
  ahoraMs: () => number;
}

export interface ResumenAndreani {
  estado: "apagado" | "pausado" | "bien" | "fallo";
  preciosNuevos: boolean;
  cpsAveriguados: number;
}

/** Corta la corrida. `bloqueado`: Andreani pidió que paremos. */
class Corte extends Error {
  constructor(mensaje: string, readonly bloqueado = false) {
    super(mensaje);
  }
}

const corteDe = (respuesta: SinRespuesta): Corte =>
  respuesta.tipo === "bloqueado"
    ? new Corte(`Andreani nos frenó (HTTP ${respuesta.estado})`, true)
    : new Corte(`Andreani no contestó bien: ${respuesta.detalle}`);

/** El precio, o null si Andreani no cotiza ese destino. Cualquier otra respuesta corta. */
async function medir(andreani: Andreani, origen: string, cp: string, kg: number): Promise<PrecioMedido | null> {
  const respuesta = await andreani.pedirPrecio(origen, cp, kg);
  if (respuesta.tipo === "precio") return respuesta.precio;
  if (respuesta.tipo === "sin_precio") return null;
  throw corteDe(respuesta);
}

/**
 * El precio de un código postal del que no se sabe nada, o null si no existe. Primero se
 * pregunta si existe: un código inventado también recibe un precio (comun/andreani.ts).
 */
async function medirSiExiste(andreani: Andreani, origen: string, cp: string): Promise<PrecioMedido | null> {
  const respuesta = await andreani.existeCp(cp);
  if (respuesta.tipo !== "cp") throw corteDe(respuesta);
  return respuesta.existe ? medir(andreani, origen, cp, KG_PARA_RECONOCER) : null;
}

/** Mide la tabla entera. Lanza `Corte` si algo no cierra: la anterior queda como está. */
async function medirTabla(
  config: ConfigEnvios,
  anterior: TablaAndreani | undefined,
  {andreani, ahoraMs}: OpcionesActualizar,
): Promise<TablaAndreani> {
  const medidos: Record<string, PrecioMedido> = {};
  // El propio origen también: la tarifa más barata es la de los destinos cercanos, y las
  // ciudades de la lista pueden no pagarla. Sin él, los vecinos quedarían sin explicar.
  const ciudades = [...new Set<string>([...CONTROLES, config.cpOrigen])];
  for (const cp of ciudades) {
    const precio = await medir(andreani, config.cpOrigen, cp, KG_PARA_RECONOCER);
    if (precio === null) throw new Corte(`la ciudad de control ${cp} no tiene precio`);
    medidos[cp] = precio;
  }

  const tarifas: Record<string, TarifaZona> = {};
  for (const {zona, cp} of descubrirZonas(medidos)) {
    const tarifa: TarifaZona = {};
    for (const kg of ESCALONES_KG) {
      const precio = kg === KG_PARA_RECONOCER ? medidos[cp] : await medir(andreani, config.cpOrigen, cp, kg);
      if (precio === null || precio.domicilio === null) throw new Corte(`falta el precio de ${kg} kg en la zona ${zona}`);
      tarifa[String(kg)] = {sucursal: precio.sucursal, domicilio: precio.domicilio};
    }
    tarifas[zona] = tarifa;
  }

  const controles: Record<string, string> = {};
  for (const cp of ciudades) {
    const zona = reconocerZona(medidos[cp], tarifas);
    if (zona === undefined) throw new Corte(`la tabla no explica el precio del control ${cp}`);
    controles[cp] = `${zona.zonaSucursal ?? "-"}/${zona.zonaDomicilio}${zona.alejado ? "+" : ""}`;
  }

  const problemas = problemasDeTabla({tarifas, controles}, anterior, config.saltoMaximoPorcentaje);
  if (problemas.length > 0) throw new Corte(`la tabla nueva no entra: ${problemas.join("; ")}`);
  const ahora = ahoraMs();
  return {
    mapa: anterior?.mapa ?? String(ahora),
    cpOrigen: config.cpOrigen,
    medidoEn: Timestamp.fromMillis(ahora),
    valorDeclarado: VALOR_DECLARADO,
    tarifas,
    controles,
  };
}

/** Averigua el lote siguiente y guarda lo averiguado, aunque se corte por la mitad. */
async function avanzarBarrido(
  db: Firestore,
  tabla: TablaAndreani,
  barrido: BarridoAndreani,
  {andreani, ahoraMs}: OpcionesActualizar,
): Promise<number> {
  const inicio = ahoraMs();
  const cps = db.collection("envios").doc("andreani").collection("cps");
  const escrituras = db.batch();
  const sinExplicar = new Set(barrido.sinExplicar);
  let siguiente = barrido.siguiente;
  let averiguados = 0;
  let seguidos = 0;
  let corte: Corte | undefined;

  const hasta = Math.min(siguiente + LOTE - 1, ULTIMO_CP);
  for (; siguiente <= hasta && ahoraMs() - inicio < TIEMPO_DE_BARRIDO; siguiente++) {
    const cp = String(siguiente);
    let precio: PrecioMedido | null;
    try {
      precio = await medirSiExiste(andreani, tabla.cpOrigen, cp);
    } catch (error) {
      if (!(error instanceof Corte)) throw error;
      corte = error;
      break;
    }
    averiguados++;
    const zona = precio === null ? undefined : reconocerZona(precio, tabla.tarifas);
    if (zona !== undefined) {
      escrituras.set(cps.doc(cp), {...zona, mapa: tabla.mapa, medidoEn: Timestamp.fromMillis(ahoraMs())});
      sinExplicar.delete(cp);
      seguidos = 0;
      continue;
    }
    // No existe, o su precio no se explica: no se vende. Si venía de una vuelta anterior, se saca.
    escrituras.delete(cps.doc(cp));
    if (precio === null) {
      sinExplicar.delete(cp);
      continue;
    }
    sinExplicar.add(cp);
    seguidos++;
    if (seguidos >= SEGUIDOS_SIN_EXPLICAR && inicio - tabla.medidoEn.toMillis() > TABLA_DE_RECIEN) {
      throw new Corte(`${seguidos} códigos seguidos con precios que la tabla no explica`);
    }
  }

  escrituras.set(db.collection("envios").doc("barrido"), {
    mapa: tabla.mapa,
    siguiente,
    terminadoEn: siguiente > ULTIMO_CP ? Timestamp.fromMillis(ahoraMs()) : null,
    sinExplicar: [...sinExplicar].sort(),
    pausadoHasta: null,
  });
  await escrituras.commit();
  if (corte !== undefined) throw corte;
  return averiguados;
}

export async function actualizarAndreaniNucleo(db: Firestore, opciones: OpcionesActualizar): Promise<ResumenAndreani> {
  const resumen: ResumenAndreani = {estado: "bien", preciosNuevos: false, cpsAveriguados: 0};
  const refTabla = db.collection("envios").doc("andreani");
  const refBarrido = db.collection("envios").doc("barrido");
  const [snapConfig, snapTabla, snapBarrido] = await db.getAll(db.collection("config").doc("envios"), refTabla, refBarrido);

  if (!snapConfig.exists) return {...resumen, estado: "apagado"};
  const config = configEnvios.safeParse(snapConfig.data());
  if (!config.success) {
    logger.error(MARCADOR_DE_FALLO, {motivo: "config/envios está mal cargada"});
    return {...resumen, estado: "fallo"};
  }
  if (!config.data.correosActivos.includes("andreani")) return {...resumen, estado: "apagado"};

  const barridoLeido = barridoAndreani.safeParse(snapBarrido.data());
  const pausa = barridoLeido.success ? barridoLeido.data.pausadoHasta : null;
  const ahora = opciones.ahoraMs();
  if (pausa !== null && pausa.toMillis() > ahora) return {...resumen, estado: "pausado"};

  const tablaLeida = tablaAndreani.safeParse(snapTabla.data());
  // Desde otro origen no hay "anterior" con qué comparar: tabla y zonas empiezan de nuevo.
  const anterior = tablaLeida.success && tablaLeida.data.cpOrigen === config.data.cpOrigen ? tablaLeida.data : undefined;
  let barrido: BarridoAndreani | undefined = barridoLeido.success ? barridoLeido.data : undefined;

  try {
    let tabla = anterior;
    if (tabla === undefined || ahora - tabla.medidoEn.toMillis() >= PRECIOS_VIEJOS) {
      tabla = await medirTabla(config.data, anterior, opciones);
      await refTabla.set(tabla);
      resumen.preciosNuevos = true;
    }

    const terminado = barrido?.terminadoEn?.toMillis();
    const empezarDeNuevo =
      barrido === undefined || barrido.mapa !== tabla.mapa || (terminado !== undefined && ahora - terminado >= ZONAS_VIEJAS);
    if (barrido === undefined || empezarDeNuevo) {
      barrido = {mapa: tabla.mapa, siguiente: PRIMER_CP, terminadoEn: null, sinExplicar: [], pausadoHasta: null};
    }
    if (barrido.terminadoEn === null) {
      resumen.cpsAveriguados = await avanzarBarrido(db, tabla, barrido, opciones);
    }
    return resumen;
  } catch (error) {
    if (!(error instanceof Corte)) throw error;
    const medidoEnMs = anterior?.medidoEn.toMillis();
    logger.error(MARCADOR_DE_FALLO, {
      motivo: error.message,
      // Se sigue vendiendo con la tabla de antes: que se note cuando ya es vieja.
      tablaVieja: medidoEnMs !== undefined && ahora - medidoEnMs > SIN_ACTUALIZAR_AVISA,
    });
    if (error.bloqueado) {
      await refBarrido.set(
        {
          ...(barrido === undefined ? {mapa: "sin-tabla", siguiente: PRIMER_CP, terminadoEn: null, sinExplicar: []} : {}),
          pausadoHasta: Timestamp.fromMillis(ahora + DIA),
        },
        {merge: true},
      );
    }
    return {...resumen, estado: "fallo"};
  }
}

export const actualizarAndreani = onSchedule(
  {
    schedule: "every 60 minutes",
    region: REGION,
    timeZone: "America/Argentina/Buenos_Aires",
    timeoutSeconds: 540,
    // Dos corridas a la vez le preguntarían lo mismo dos veces.
    maxInstances: 1,
  },
  async () => {
    const resumen = await actualizarAndreaniNucleo(firestoreDeProduccion(), {
      andreani: andreaniReal,
      ahoraMs: Date.now,
    });
    logger.info("actualizarAndreani: corrida", resumen);
  },
);
