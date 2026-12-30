// La interfaz del cotizador de envío y una implementación falsa para los tests
// (tarea 4.7; spec `pedidos`, "El total se calcula en un orden fijo y en centavos";
// ADR 011, sección 7; ADR 021).
//
// `crearPedido` cotiza EN EL SERVIDOR, igual que el precio: lo que diga el navegador
// sobre el costo del envío se ignora. El real es `CotizadorAndreani`
// (funciones/comun/cotizador-andreani.ts, ADR 021); otro correo sería otra clase con
// esta misma interfaz. Por eso la interfaz vive en el dominio.
//
// La interfaz devuelve UN costo, para el modo que eligió quien compra. (El ADR 021 prevé
// que `cotizarEnvio`, otra function, devuelva las OPCIONES; eso no es esta interfaz.)
//
// No hay nada de Firestore acá. Un cotizador real que lea su tabla de la base la
// recibirá por constructor; la interfaz es asíncrona justamente para eso.

import type { Cotizacion, EnvioSolicitud, PuntoRetiro } from "../contratos/index.js";
import { ErrorDeDominio, esCentavos } from "./errores.js";

/** Lo que el cotizador necesita saber de cada línea: cuánto pesa y mide lo que se manda. */
export interface ItemACotizar {
  productoId: string;
  varianteId: string;
  cantidad: number;
  // TODO(dato): peso y medidas de cada variante, que Agus mide al imprimir (ADR 021, sección 3).
  // Una variante sin ellos no se cotiza: el cotizador real falla cerrado, no inventa un peso.
  pesoGramos?: number;
  medidasMm?: { largo: number; ancho: number; alto: number };
}

export interface EntradaCotizador {
  /** Lo que dijo el navegador del envío: el modo, el correo y el destino. NUNCA un costo. */
  envio: EnvioSolicitud;
  lineas: readonly ItemACotizar[];
}

export type CodigoErrorCotizador =
  | "destino_no_cotizable"
  | "variante_sin_medidas"
  | "no_entra_en_ninguna_caja"
  | "servicio_no_disponible";

export type ResultadoCotizacion =
  /** El envío cuesta `costo` centavos, calculado con `cotizacion.fuente` y `cotizacion.version`. */
  /** `puntoRetiro`: el de la lista guardada. El pedido se queda con ése, no con el del navegador. */
  | { tipo: "costo"; costo: number; cotizacion: Cotizacion; puntoRetiro?: PuntoRetiro }
  /** Se arregla por WhatsApp (el modo `a_convenir`, o una caja que no entra en ninguna). */
  | { tipo: "a_convenir"; cotizacion: Cotizacion }
  /** No se pudo cotizar: el pedido no se crea. */
  | { tipo: "error"; codigo: CodigoErrorCotizador; mensaje: string };

export interface Cotizador {
  cotizar(entrada: EntradaCotizador): Promise<ResultadoCotizacion>;
}

/**
 * Convierte el resultado en lo que necesita `crearPedido`: el costo y con qué se cotizó.
 *
 * TODO(dato): un envío "a convenir" se cobra en CERO en el pedido (el pedido guarda
 * `modo: a_convenir` y se arregla por WhatsApp). La otra opción, frenar el pedido, queda
 * abierta (design.md, "Open Questions"); si Agus la elige, es acá.
 */
export function resolverCostoDeEnvio(
  resultado: ResultadoCotizacion,
): { costo: number; cotizacion: Cotizacion; puntoRetiro?: PuntoRetiro } {
  if (resultado.tipo === "error") {
    throw new ErrorDeDominio("envio_no_cotizable", resultado.mensaje);
  }
  if (resultado.tipo === "a_convenir") {
    return { costo: 0, cotizacion: resultado.cotizacion };
  }
  if (!esCentavos(resultado.costo)) {
    throw new ErrorDeDominio("monto_invalido", "El cotizador devolvió un costo que no es un entero de centavos");
  }
  return {
    costo: resultado.costo,
    cotizacion: resultado.cotizacion,
    ...(resultado.puntoRetiro === undefined ? {} : { puntoRetiro: resultado.puntoRetiro }),
  };
}

// --- La implementación falsa, para los tests ----------------------------------------

export interface OpcionesCotizadorFalso {
  /** Costo fijo en centavos (valor de prueba, no es una tarifa). Por defecto 100000. */
  costoBase?: number;
  /** Se suma por cada unidad pedida. Por defecto 0. */
  costoPorUnidad?: number;
  fuente?: string;
  version?: string;
  /** Si está, devuelve este error en vez de un costo. */
  fallar?: { codigo: CodigoErrorCotizador; mensaje: string };
}

/**
 * Un cotizador determinista para los tests de las fases que crean pedidos. NO es una
 * tarifa: los números son de prueba y no deben usarse para cobrar.
 *
 *  - costo = costoBase + costoPorUnidad × (unidades totales). La misma entrada da
 *    siempre el mismo resultado.
 *  - El modo `a_convenir` devuelve `a_convenir`, como el real.
 *  - Anota cada llamada en `llamadas`, para que un test pruebe QUÉ le llegó (y que el
 *    costo del navegador no pesó).
 */
export class CotizadorFalso implements Cotizador {
  readonly llamadas: EntradaCotizador[] = [];
  private readonly opciones: OpcionesCotizadorFalso;

  constructor(opciones: OpcionesCotizadorFalso = {}) {
    this.opciones = opciones;
  }

  async cotizar(entrada: EntradaCotizador): Promise<ResultadoCotizacion> {
    this.llamadas.push(entrada);

    if (this.opciones.fallar !== undefined) {
      return { tipo: "error", codigo: this.opciones.fallar.codigo, mensaje: this.opciones.fallar.mensaje };
    }

    const cotizacion: Cotizacion = {
      fuente: this.opciones.fuente ?? "falso",
      version: this.opciones.version ?? "prueba",
    };

    if (entrada.envio.modo === "a_convenir") {
      return { tipo: "a_convenir", cotizacion };
    }

    const unidades = entrada.lineas.reduce((suma, linea) => suma + linea.cantidad, 0);
    const costo = (this.opciones.costoBase ?? 100000) + (this.opciones.costoPorUnidad ?? 0) * unidades;
    return { tipo: "costo", costo, cotizacion };
  }
}
