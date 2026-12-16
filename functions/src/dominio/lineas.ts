// Partir las líneas de un pedido en lo que hay y lo que se imprime (tarea 4.2;
// spec `pedidos`, "Cada línea se parte en lo que hay y lo que se imprime", y
// `catalogo-y-stock`; ADR 011, sección 2).
//
//  - `deStock`: lo que había impreso. Se descuenta del stock y queda reservado.
//  - `aImprimir`: lo que falta. No toca el stock.
//
// Esto NO lee ni escribe Firestore: recibe los productos ya leídos (adentro de la
// transacción de la function) y devuelve qué escribir. Lo que sale de acá (los
// `tomarDeStock`) es lo único que la function le resta al stock.

import type { Atributos, LineaPedido, LineaSolicitud, TipoProducto } from "../contratos/index.js";
import { ErrorDeDominio, leerPropio } from "./errores.js";

/** La parte de una variante que hace falta para vender. El `Producto` del contrato la cumple. */
export interface VarianteVendible {
  activa: boolean;
  /** Entero de centavos, mayor que cero. */
  precio: number;
  /** Unidades impresas y sin dueño. */
  stock: number;
  atributos?: Atributos;
}

export interface ProductoVendible {
  tipo: TipoProducto;
  nombre: string;
  activo: boolean;
  /** Una limitada nunca se reimprime: sin stock, se agota. */
  limitada: boolean;
  variantes: Readonly<Record<string, VarianteVendible>>;
}

/** Los productos que la transacción leyó, por `productoId`. Uno que no existe es `undefined`. */
export type CatalogoLeido = Readonly<Record<string, ProductoVendible | undefined>>;

/** Unidades de una variante que se mueven del stock al pedido (o al revés). */
export interface MovimientoDeStock {
  productoId: string;
  varianteId: string;
  cantidad: number;
}

export interface LineasPartidas {
  /** Lo que se guarda en el pedido, con el nombre y el precio de este momento. */
  lineas: LineaPedido[];
  /** Lo que hay que restar del stock (sólo las variantes con `deStock` mayor que cero). */
  tomarDeStock: MovimientoDeStock[];
  /** Suma de precio × cantidad, en centavos. */
  subtotal: number;
  /** ¿Alguna unidad se imprime? Con la preventa prendida decide si el pedido lleva fecha. */
  hayAImprimir: boolean;
}

export const claveDeVariante = (productoId: string, varianteId: string): string => `${productoId}/${varianteId}`;

/** Un stock que viene de la base: si está corrupto (negativo, con coma), se lo trata como cero. */
function stockDisponible(stock: number): number {
  return Number.isSafeInteger(stock) && stock > 0 ? stock : 0;
}

/**
 * Parte cada línea según el stock que hay y rechaza lo que no se puede vender.
 *
 *  - Producto o variante inexistente, o apagada: se rechaza (spec `catalogo-y-stock`).
 *  - Una limitada que no alcanza se rechaza entera: no hay `aImprimir` para ella.
 *    Vale también para una caja limitada sin lote armado (stock 0).
 *  - Cualquier otra cosa se parte: lo que hay, `deStock`; el resto, `aImprimir`.
 *    Una caja que no es limitada y no tiene cajas selladas queda entera en
 *    `aImprimir` ("se imprime un lote nuevo entero").
 *  - El precio es el de la variante AHORA: se congela en la línea.
 */
export function partirLineas(lineas: readonly LineaSolicitud[], catalogo: CatalogoLeido): LineasPartidas {
  if (lineas.length === 0) {
    throw new ErrorDeDominio("sin_lineas", "Un pedido necesita al menos una línea");
  }

  const vistas = new Set<string>();
  const partidas: LineaPedido[] = [];
  const tomarDeStock: MovimientoDeStock[] = [];
  let subtotal = 0;
  let hayAImprimir = false;

  for (const pedida of lineas) {
    const clave = claveDeVariante(pedida.productoId, pedida.varianteId);
    // Dos líneas de la misma variante partirían dos veces el mismo stock leído una vez.
    if (vistas.has(clave)) {
      throw new ErrorDeDominio("linea_duplicada", `La variante ${clave} está en más de una línea`);
    }
    vistas.add(clave);

    if (!Number.isSafeInteger(pedida.cantidad) || pedida.cantidad < 1) {
      throw new ErrorDeDominio("cantidad_invalida", "La cantidad tiene que ser un entero de 1 para arriba");
    }

    const producto = leerPropio(catalogo, pedida.productoId);
    if (producto === undefined) {
      throw new ErrorDeDominio("producto_inexistente", `No existe el producto ${pedida.productoId}`);
    }
    if (!producto.activo) {
      throw new ErrorDeDominio("producto_apagado", `El producto ${pedida.productoId} está apagado`);
    }
    const variante = leerPropio(producto.variantes, pedida.varianteId);
    if (variante === undefined) {
      throw new ErrorDeDominio("variante_inexistente", `No existe la variante ${clave}`);
    }
    if (!variante.activa) {
      throw new ErrorDeDominio("variante_apagada", `La variante ${clave} está apagada`);
    }
    if (!Number.isSafeInteger(variante.precio) || variante.precio < 1) {
      throw new ErrorDeDominio("monto_invalido", `La variante ${clave} no tiene un precio válido`);
    }

    const deStock = Math.min(pedida.cantidad, stockDisponible(variante.stock));
    const aImprimir = pedida.cantidad - deStock;
    if (producto.limitada && aImprimir > 0) {
      throw new ErrorDeDominio("sin_stock_limitada", `No alcanza el stock de ${clave}, que es una edición limitada`);
    }

    const importe = variante.precio * pedida.cantidad;
    subtotal += importe;
    if (!Number.isSafeInteger(importe) || !Number.isSafeInteger(subtotal)) {
      throw new ErrorDeDominio("monto_invalido", "El subtotal se sale de los enteros seguros");
    }

    const tieneAtributos = variante.atributos !== undefined && Object.keys(variante.atributos).length > 0;
    partidas.push({
      productoId: pedida.productoId,
      varianteId: pedida.varianteId,
      tipo: producto.tipo,
      nombre: producto.nombre,
      ...(tieneAtributos ? { atributos: variante.atributos } : {}),
      precioUnitario: variante.precio,
      cantidad: pedida.cantidad,
      deStock,
      aImprimir,
    });
    if (deStock > 0) {
      tomarDeStock.push({ productoId: pedida.productoId, varianteId: pedida.varianteId, cantidad: deStock });
    }
    if (aImprimir > 0) {
      hayAImprimir = true;
    }
  }

  return { lineas: partidas, tomarDeStock, subtotal, hayAImprimir };
}

// --- Soltar y volver a apartar -------------------------------------------------

/**
 * Lo que hay que sumarle al stock al soltar una reserva: el `deStock` de cada
 * línea. Lo que se imprimió para el pedido (`aImprimir`) no vuelve solo. La
 * function se salta una variante que ya no existe en vez de abortar (spec
 * `vida-del-pedido`, "Liberar hacia una variante apagada").
 */
export function stockALiberar(lineas: readonly LineaPedido[]): MovimientoDeStock[] {
  return lineas
    .filter((linea) => linea.deStock > 0)
    .map((linea) => ({ productoId: linea.productoId, varianteId: linea.varianteId, cantidad: linea.deStock }));
}

/** Cuánto hay hoy de una variante y si es una edición limitada. */
export interface DisponibilidadActual {
  stock: number;
  limitada: boolean;
}

/** Por `claveDeVariante`. Una variante que ya no se encuentra es `undefined`. */
export type DisponibilidadLeida = Readonly<Record<string, DisponibilidadActual | undefined>>;

export interface LineasReapartadas {
  lineas: LineaPedido[];
  tomarDeStock: MovimientoDeStock[];
  /**
   * Faltó stock de una edición limitada (o no se pudo ver si lo era): hay plata
   * cobrada por algo que ya no existe. El pedido queda en `requiereRevision`.
   */
  faltaLimitada: boolean;
}

/**
 * Entrar a `pagado` sin reserva activa (Mercado Pago, o un pago tardío): se vuelve
 * a tomar del stock lo que haya y lo que falta pasa a `aImprimir` (spec
 * `vida-del-pedido`, "Entrar a pagado sin reserva vuelve a apartar").
 *
 * No rechaza nunca: la plata ya entró. Si falta stock de una limitada, igual
 * parte la línea y avisa con `faltaLimitada`. Una variante que no se encuentra se
 * trata como limitada sin stock: ante la duda, que lo mire una persona.
 */
export function reapartarLineas(lineas: readonly LineaPedido[], disponible: DisponibilidadLeida): LineasReapartadas {
  const resultado: LineaPedido[] = [];
  const tomarDeStock: MovimientoDeStock[] = [];
  let faltaLimitada = false;

  for (const linea of lineas) {
    const actual = leerPropio(disponible, claveDeVariante(linea.productoId, linea.varianteId));
    const deStock = Math.min(linea.cantidad, actual === undefined ? 0 : stockDisponible(actual.stock));
    const aImprimir = linea.cantidad - deStock;
    if (aImprimir > 0 && (actual === undefined || actual.limitada)) {
      faltaLimitada = true;
    }
    resultado.push({ ...linea, deStock, aImprimir });
    if (deStock > 0) {
      tomarDeStock.push({ productoId: linea.productoId, varianteId: linea.varianteId, cantidad: deStock });
    }
  }

  return { lineas: resultado, tomarDeStock, faltaLimitada };
}
