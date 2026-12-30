// El cotizador real (ADR 021): calcula el envío con la tabla guardada. NUNCA le
// pregunta nada a Andreani: si su página se cae, se vende igual.
//
// Falla cerrado. Sin configuración, sin tabla, con un código postal que no está o una
// figura sin peso, no hay precio, y sin precio no hay pedido con envío. Lo usan
// `cotizarEnvio` (para mostrar) y `crearPedido` (para cobrar): es la misma cuenta.

import type {Firestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {configEnvios, tablaAndreani, zonaDeCp} from "../../contratos/index.js";
import {
  VALOR_DECLARADO,
  armarPaquete,
  escalonDe,
  normalizarCp,
  porcentajeDe,
  precioADomicilio,
} from "../../dominio/index.js";
import type {
  CodigoErrorCotizador,
  Cotizador,
  EntradaCotizador,
  ItemACotizar,
  ResultadoCotizacion,
} from "../../dominio/index.js";

type Rechazo = Extract<ResultadoCotizacion, {tipo: "error"}>;

const MENSAJES: Record<CodigoErrorCotizador, string> = {
  destino_no_cotizable: "No tenemos precio de envío para ese código postal. Revisalo, o elegí «a convenir».",
  variante_sin_medidas: "Todavía no podemos calcular el envío de una de las figuras: elegí «a convenir».",
  no_entra_en_ninguna_caja: "Lo que llevás no entra en una sola caja: elegí «a convenir» y lo coordinamos.",
  servicio_no_disponible: "Todavía no se puede calcular ese envío: elegí «a convenir».",
};

const rechazo = (codigo: CodigoErrorCotizador): Rechazo => ({tipo: "error", codigo, mensaje: MENSAJES[codigo]});

/** El envío a domicilio por Andreani, y de cuándo es la tabla con que se calculó. */
export async function cotizarDomicilio(
  db: Firestore,
  cpEscrito: string,
  lineas: readonly ItemACotizar[],
): Promise<Rechazo | (Extract<ResultadoCotizacion, {tipo: "costo"}> & {medidoEnMs: number})> {
  const cp = normalizarCp(cpEscrito);
  if (cp === undefined) return rechazo("destino_no_cotizable");

  const refTabla = db.collection("envios").doc("andreani");
  const [snapConfig, snapTabla, snapCp] = await db.getAll(
    db.collection("config").doc("envios"),
    refTabla,
    refTabla.collection("cps").doc(cp),
  );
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
  const zona = zonaDeCp.safeParse(snapCp.data());
  if (!zona.success || zona.data.mapa !== tabla.data.mapa) return rechazo("destino_no_cotizable");

  const paquete = armarPaquete(lineas, config.data.cajas, config.data.embalajeEstimado);
  if (paquete.tipo !== "paquete") return rechazo(paquete.tipo);
  const escalonKg = escalonDe(paquete.pesoGramos, paquete.volumenMm3);
  if (escalonKg === undefined) return rechazo("no_entra_en_ninguna_caja");
  const precio = precioADomicilio(tabla.data, zona.data, escalonKg);
  if (precio === undefined) return rechazo("destino_no_cotizable");

  const {margenPorcentaje} = config.data;
  const medidoEnMs = tabla.data.medidoEn.toMillis();
  return {
    tipo: "costo",
    costo: precio + (margenPorcentaje === undefined ? 0 : porcentajeDe(precio, margenPorcentaje)),
    cotizacion: {
      fuente: "andreani",
      version: new Date(medidoEnMs).toISOString(),
      zona: zona.data.zonaDomicilio,
      alejado: zona.data.alejado,
      caja: paquete.caja,
      escalonKg,
      valorDeclarado: VALOR_DECLARADO,
    },
    medidoEnMs,
  };
}

/** Lo que usa `crearPedido`. */
export class CotizadorAndreani implements Cotizador {
  constructor(private readonly db: () => Firestore) {}

  async cotizar({envio, lineas}: EntradaCotizador): Promise<ResultadoCotizacion> {
    if (envio.modo === "a_convenir") {
      return {tipo: "a_convenir", cotizacion: {fuente: "a_convenir", version: "sin-cotizador"}};
    }
    // A sucursal todavía no: falta comprobar que el punto elegido exista (ADR 021,
    // sección 4). Cobrar un retiro en un lugar que no existe es peor que no ofrecerlo.
    if (envio.modo !== "domicilio" || envio.correo !== "andreani") return rechazo("servicio_no_disponible");
    const resultado = await cotizarDomicilio(this.db(), envio.direccion.cp, lineas);
    if (resultado.tipo === "error") return resultado;
    return {tipo: "costo", costo: resultado.costo, cotizacion: resultado.cotizacion};
  }
}
