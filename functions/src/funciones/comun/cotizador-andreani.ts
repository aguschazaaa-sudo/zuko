// El cotizador real (ADR 021). Para MOSTRAR (`cotizarEnvio`) le pregunta a Andreani en el
// momento, y si no contesta usa la tabla guardada. Para COBRAR (`crearPedido`), sólo la
// tabla: si su página se cae, se vende igual.
//
// Falla cerrado. Sin configuración, sin tabla o con una figura sin peso no hay precio, y
// sin precio no hay pedido con envío.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {
  configEnvios,
  idDocumento,
  puntoHop,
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
  ubicacionDe,
} from "../../dominio/index.js";
import type {
  CodigoErrorCotizador,
  Cotizador,
  EntradaCotizador,
  ItemACotizar,
  ResultadoCotizacion,
} from "../../dominio/index.js";
import type {Pregunta, PuntoEnVivo, RespuestaEnVivo} from "./en-vivo.js";

/** Un comercio adherido puede dejar de serlo: pasada una semana hay que volver a cotizar. */
const VIDA_DE_UN_HOP_MS = 7 * 24 * 60 * 60 * 1000;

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

function conMargen({config: {margenPorcentaje}}: Base, precio: number): number {
  return precio + (margenPorcentaje === undefined ? 0 : porcentajeDe(precio, margenPorcentaje));
}

/** Con la tabla guardada: lo que se cobra, y el respaldo de lo que se muestra. */
function costear(base: Base, zona: ZonaDeCp | undefined, modo: "domicilio" | "sucursal"): Rechazo | Costo {
  const {tabla, caja, escalonKg} = base;
  if (zona === undefined) return rechazo("destino_no_cotizable");
  const aSucursal = modo === "sucursal";
  const precio = (aSucursal ? precioASucursal : precioADomicilio)(tabla, zona, escalonKg);
  if (precio === undefined) return rechazo("destino_no_cotizable");
  return {
    tipo: "costo",
    costo: conMargen(base, precio),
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

/** Un punto que se puede ofrecer, y el código postal que decide su precio. */
type Ofrecido = Pick<PuntoEnVivo, "punto" | "cp" | "costo">;

const refHop = (db: Firestore, id: string) => db.collection("envios").doc("hop").collection("puntos").doc(id);

/**
 * Los puntos en vivo que después se van a poder cobrar: una sucursal propia tiene que estar
 * en la lista guardada, y va con sus datos; un HOP se guarda al ofrecerlo.
 */
function puntosQueValen(enVivo: readonly PuntoEnVivo[], guardadas: SucursalesAndreani | undefined): Ofrecido[] {
  return enVivo.flatMap(({punto, cp, costo}) => {
    if (punto.tipo === "hop") return idDocumento.safeParse(punto.id).success ? [{punto, cp, costo}] : [];
    const propia = guardadas?.lista.find((sucursal) => sucursal.id === punto.id);
    return propia === undefined ? [] : [{punto: puntoDe(propia), cp: propia.cp, costo: cp === propia.cp ? costo : null}];
  });
}

/** Sin esto el pedido no reconocería el HOP elegido. Si no se puede guardar, no se ofrece. */
async function guardarHops(db: Firestore, ofrecidos: readonly Ofrecido[]): Promise<boolean> {
  const hops = ofrecidos.filter(({punto}) => punto.tipo === "hop");
  if (hops.length === 0) return true;
  try {
    const lote = db.batch();
    for (const {punto, cp} of hops) lote.set(refHop(db, punto.id), {punto, cp, ofrecidoEn: Timestamp.now()});
    await lote.commit();
    return true;
  } catch (error) {
    logger.error("No se pudieron guardar los puntos HOP", {tipo: error instanceof Error ? error.name : typeof error});
    return false;
  }
}

/**
 * Todo lo que se le puede ofrecer a ese código postal: a domicilio, y los puntos de retiro
 * más cercanos, cada uno con SU precio (el de mandar hasta el punto, no hasta la casa).
 *
 * `preguntar` le consulta a Andreani en el momento, y ahí entran también los comercios
 * adheridos (HOP). Lo que no conteste sale de lo guardado: la tabla y las sucursales propias.
 */
export async function cotizarOpciones(
  db: Firestore,
  cpEscrito: string,
  lineas: readonly ItemACotizar[],
  preguntar: (pregunta: Pregunta) => Promise<RespuestaEnVivo | undefined>,
): Promise<Rechazo | {tipo: "opciones"; opciones: OpcionEnvio[]; medidoEnMs: number; enVivo: boolean}> {
  const cp = normalizarCp(cpEscrito);
  if (cp === undefined) return rechazo("destino_no_cotizable");
  const base = await prepararBase(db, lineas);
  if (base.tipo === "error") return base;

  const guardadas = await leerSucursalesGuardadas(db);
  const enVivo = await preguntar({
    origen: base.tabla.cpOrigen,
    cp,
    escalonKg: base.escalonKg,
    propias: Object.fromEntries((guardadas?.lista ?? []).map((sucursal) => [sucursal.id, sucursal.cp])),
    respaldo: guardadas === undefined ? null : ubicacionDe(guardadas, cp),
  });
  // También a un código inventado le ponen precio: manda si lo conocen o no.
  if (enVivo?.existe === false) return rechazo("destino_no_cotizable");

  // Si Andreani dijo que cerca no hay ninguno, no hay: lo guardado ubica un código por quien
  // lo atiende, que en un pueblo puede estar a 200 km. Es sólo para cuando no contestó.
  let puntos: Ofrecido[];
  if (Array.isArray(enVivo?.puntos)) {
    puntos = puntosQueValen(enVivo.puntos, guardadas);
    if (!(await guardarHops(db, puntos))) puntos = puntos.filter(({punto}) => punto.tipo !== "hop");
  } else {
    const cercanas = guardadas === undefined ? [] : sucursalesCercanas(guardadas, cp);
    puntos = cercanas.map((sucursal) => ({punto: puntoDe(sucursal), cp: sucursal.cp, costo: null}));
  }

  /** El de Andreani de ahora; si no lo contestó, el de la tabla. */
  const zonas = await leerZonas(db, base, [cp, ...puntos.map((ofrecido) => ofrecido.cp)]);
  const costoDe = (deAhora: number | null | undefined, destino: string, modo: "domicilio" | "sucursal"): number | undefined => {
    if (typeof deAhora === "number") return conMargen(base, deAhora);
    const deLaTabla = costear(base, zonas.get(destino), modo);
    return deLaTabla.tipo === "costo" ? deLaTabla.costo : undefined;
  };

  const opciones: OpcionEnvio[] = [];
  const domicilio = costoDe(enVivo?.domicilio, cp, "domicilio");
  if (domicilio !== undefined) opciones.push({modo: "domicilio", correo: "andreani", costo: domicilio});
  for (const {punto, cp: destino, costo: deAhora} of puntos) {
    const costo = costoDe(deAhora, destino, "sucursal");
    if (costo !== undefined) opciones.push({modo: "sucursal", correo: "andreani", costo, puntoRetiro: punto});
  }
  if (opciones.length === 0) return rechazo("destino_no_cotizable");
  return {tipo: "opciones", opciones, medidoEnMs: base.tabla.medidoEn.toMillis(), enVivo: typeof enVivo?.domicilio === "number"};
}

/** El punto que eligió, si es uno de verdad: de la lista guardada, o un HOP que se le ofreció hace poco. */
async function puntoElegido(db: Firestore, {tipo, id}: PuntoRetiro): Promise<{punto: PuntoRetiro; cp: string} | undefined> {
  if (tipo === "sucursal") {
    const propia = (await leerSucursalesGuardadas(db))?.lista.find((sucursal) => sucursal.id === id);
    return propia === undefined ? undefined : {punto: puntoDe(propia), cp: propia.cp};
  }
  // El id arma una ruta: una barra abriría otra colección.
  if (!idDocumento.safeParse(id).success) return undefined;
  const hop = puntoHop.safeParse((await refHop(db, id).get()).data());
  if (!hop.success || Date.now() - hop.data.ofrecidoEn.toMillis() > VIDA_DE_UN_HOP_MS) return undefined;
  return hop.data;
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
    // la dirección que queda en el pedido es la de Andreani.
    const elegido = await puntoElegido(db, envio.puntoRetiro);
    if (elegido === undefined) return rechazo("servicio_no_disponible");
    const costo = costear(base, (await leerZonas(db, base, [elegido.cp])).get(elegido.cp), "sucursal");
    return costo.tipo === "costo" ? {...costo, puntoRetiro: elegido.punto} : costo;
  }
}
