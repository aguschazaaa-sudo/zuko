// La reserva de un pedido: soltar y volver a apartar su stock y su cupón, DENTRO de
// una transacción que ya está abierta (spec `vida-del-pedido`, "Liberar y volver a
// apartar tiene un solo efecto"; ADR 011, sección 4).
//
// Lo usan `vencerPedidos` y `cambiarEstado`; el pago de Mercado Pago (otro cambio)
// va a usar éste mismo, para que haya UN solo lugar que mueva stock por una reserva.
//
// Firestore exige todas las lecturas ANTES de la primera escritura, así que esto
// viene en dos mitades que quien llama ejecuta en este orden:
//
//   const efecto   = resolverEfectoDeReserva(fila.reserva, pedido.reservaActiva); // la guarda
//   const lectura  = await leerReserva(db, tx, pedido, efecto);                   // lecturas
//   ... (cualquier otra lectura: config, etc.)
//   const reserva  = escribirReserva(tx, lectura, pedido, efecto);                // escrituras
//   tx.update(refPedido, { reservaActiva: reserva.reservaActiva, ... });
//
// La guarda del doble efecto es `resolverEfectoDeReserva` (dominio): liberar sólo si
// `reservaActiva` es `true`, apartar sólo si es `false`. Acá NO se vuelve a decidir:
// se hace lo que el efecto dice. Escribir `reservaActiva` en el pedido, en la misma
// transacción, queda a cargo de quien llama.

import type {DocumentData, DocumentReference, DocumentSnapshot, Firestore, Transaction} from "firebase-admin/firestore";
import {logger} from "firebase-functions/logger";
import type {DescuentoAplicado, LineaPedido, Pedido} from "../../contratos/index.js";
import {
  claveDeVariante,
  reapartarLineas,
  stockALiberar,
  type DisponibilidadActual,
  type EfectoDeReservaResuelto,
  type EfectoRelojes,
  type MovimientoDeStock,
} from "../../dominio/index.js";

/** Lo que de un pedido hace falta para mover su reserva. */
export type PedidoDeReserva = Pick<Pedido, "reservaActiva" | "lineas" | "descuentos">;

interface VarianteLeida {
  /** Unidades impresas y sin dueño (un valor corrupto se lee como 0, igual que en el dominio). */
  stock: number;
  activa: boolean;
}

interface ProductoLeido {
  ref: DocumentReference;
  activo: boolean;
  limitada: boolean;
  /** Un `Map` y no un objeto: un id de variante como `__proto__` no puede cambiar el prototipo. */
  variantes: ReadonlyMap<string, VarianteLeida>;
}

interface CuponLeido {
  ref: DocumentReference;
  usosReservados: number;
  usosMaximos: number | undefined;
}

/** Lo que la transacción leyó para mover la reserva. Vacío si el efecto no toca el stock. */
export interface LecturaDeReserva {
  /** Por `productoId`. Un producto que no existe es `undefined`. */
  productos: ReadonlyMap<string, ProductoLeido | undefined>;
  /** `undefined` si el pedido no usó cupón, o si el efecto no lo toca, o si el cupón ya no existe. */
  cupon: CuponLeido | undefined;
}

export interface ResultadoDeReserva {
  /** Las líneas del pedido: las mismas si se soltó; repartidas de nuevo (`deStock`/`aImprimir`) si se apartó. */
  lineas: LineaPedido[];
  /** El valor de `reservaActiva` que hay que escribir en el pedido, en esta misma transacción. */
  reservaActiva: boolean;
  /** Al apartar faltó stock de una edición limitada (o no se encontró la variante): el pedido queda en revisión. */
  faltaLimitada: boolean;
  /** Al apartar, el cupón ya había llegado a `usosMaximos`: se respeta igual y el pedido queda en revisión. */
  cuponAgotado: boolean;
  /** Unidades que NO se devolvieron al stock porque la variante está apagada o ya no está. */
  salteadas: MovimientoDeStock[];
}

function codigoDeCupon(descuentos: readonly DescuentoAplicado[]): string | undefined {
  for (const descuento of descuentos) {
    if (descuento.tipo === "cupon") {
      return descuento.codigo;
    }
  }
  return undefined;
}

const esStockValido = (valor: unknown): valor is number => typeof valor === "number" && Number.isSafeInteger(valor) && valor >= 0;

/** Lee un producto de la base sin exigirle más de lo que esta reserva usa: un campo raro no traba un vencimiento. */
function leerProducto(snap: DocumentSnapshot): ProductoLeido | undefined {
  const datos = snap.data();
  if (!snap.exists || datos === undefined) {
    return undefined;
  }
  const variantes = new Map<string, VarianteLeida>();
  const crudas: unknown = datos.variantes;
  if (typeof crudas === "object" && crudas !== null) {
    for (const [id, cruda] of Object.entries(crudas)) {
      if (typeof cruda !== "object" || cruda === null) {
        continue;
      }
      const {stock, activa} = cruda as {stock?: unknown; activa?: unknown};
      variantes.set(id, {stock: esStockValido(stock) ? stock : 0, activa: activa === true});
    }
  }
  return {ref: snap.ref, activo: datos.activo === true, limitada: datos.limitada === true, variantes};
}

/**
 * Las lecturas. Si el efecto no mueve stock (`ninguno`), no lee nada: un pedido
 * que ya estaba liberado cuesta una lectura (la suya), no tres.
 */
export async function leerReserva(
  db: Firestore,
  tx: Transaction,
  pedido: PedidoDeReserva,
  efecto: EfectoDeReservaResuelto,
): Promise<LecturaDeReserva> {
  const productos = new Map<string, ProductoLeido | undefined>();

  if (efecto.stock !== "ninguno") {
    // Soltar sólo toca las líneas que tenían stock; apartar mira todas (puede haber hoy).
    const ids = Array.from(
      new Set((efecto.stock === "liberar" ? stockALiberar(pedido.lineas) : pedido.lineas).map((linea) => linea.productoId)),
    );
    if (ids.length > 0) {
      const snaps = await tx.getAll(...ids.map((id) => db.collection("productos").doc(id)));
      snaps.forEach((snap, posicion) => {
        const id = ids[posicion];
        if (id !== undefined) {
          productos.set(id, leerProducto(snap));
        }
      });
    }
  }

  let cupon: CuponLeido | undefined;
  const codigo = codigoDeCupon(pedido.descuentos);
  // Un código con barra abriría otra ruta: no es un id de documento, no se lee.
  if (efecto.cupon !== "ninguno" && codigo !== undefined && !codigo.includes("/")) {
    const snap = await tx.get(db.collection("cupones").doc(codigo));
    const datos = snap.data();
    if (snap.exists && datos !== undefined) {
      cupon = {
        ref: snap.ref,
        usosReservados: esStockValido(datos.usosReservados) ? datos.usosReservados : 0,
        usosMaximos: esStockValido(datos.usosMaximos) ? datos.usosMaximos : undefined,
      };
    } else {
      logger.warn("reserva: el cupón del pedido ya no existe, no se mueve su uso");
    }
  }

  return {productos, cupon};
}

/** Los cambios de stock de cada producto, juntos: un `update` por producto, con rutas `variantes.{id}.stock`. */
type CambiosPorProducto = Map<string, {ref: DocumentReference; campos: DocumentData}>;

function anotarStock(cambios: CambiosPorProducto, productoId: string, producto: ProductoLeido, varianteId: string, stock: number): void {
  const actual = cambios.get(productoId) ?? {ref: producto.ref, campos: {} as DocumentData};
  // Un id de variante no lleva puntos (contrato `idDocumento`): la ruta con puntos es segura.
  actual.campos[`variantes.${varianteId}.stock`] = stock;
  cambios.set(productoId, actual);
}

function escribirCambios(tx: Transaction, cambios: CambiosPorProducto): void {
  for (const {ref, campos} of cambios.values()) {
    tx.update(ref, campos);
  }
}

/**
 * Las escrituras. Hace lo que dice el efecto resuelto por la guarda:
 *
 *  - `liberar`: suma a cada variante el `deStock` de su línea y devuelve el uso del cupón.
 *    Una variante apagada o que ya no existe NO traba: se saltea, se registra y se
 *    devuelve en `salteadas` (spec `vida-del-pedido`, "Liberar hacia una variante
 *    apagada": "la liberación se registra, la variante se saltea y el pedido igual
 *    pasa a `vencido`"). Esas unidades no vuelven a ningún stock; un admin las
 *    carga con `ajustarStock` si reactiva la variante.
 *  - `apartar`: vuelve a tomar del stock lo que haya (`reapartarLineas`) y lo que falta
 *    pasa a `aImprimir`. No rechaza nunca: la plata ya entró. Acá una variante apagada
 *    SÍ se usa si tiene stock (apagada sólo impide vender; el stock está ahí).
 *  - `ninguno`: no escribe nada.
 */
export function escribirReserva(
  tx: Transaction,
  lectura: LecturaDeReserva,
  pedido: PedidoDeReserva,
  efecto: EfectoDeReservaResuelto,
): ResultadoDeReserva {
  const resultado: ResultadoDeReserva = {
    lineas: pedido.lineas,
    reservaActiva: efecto.reservaActiva,
    faltaLimitada: false,
    cuponAgotado: false,
    salteadas: [],
  };
  const cambios: CambiosPorProducto = new Map();

  if (efecto.stock === "liberar") {
    for (const movimiento of stockALiberar(pedido.lineas)) {
      const producto = lectura.productos.get(movimiento.productoId);
      const variante = producto?.variantes.get(movimiento.varianteId);
      if (producto === undefined || variante === undefined || !producto.activo || !variante.activa) {
        resultado.salteadas.push(movimiento);
        logger.warn("reserva: no se devuelve stock a una variante apagada o inexistente", {
          productoId: movimiento.productoId,
          varianteId: movimiento.varianteId,
          cantidad: movimiento.cantidad,
          razon: producto === undefined || variante === undefined ? "inexistente" : "apagada",
        });
        continue;
      }
      anotarStock(cambios, movimiento.productoId, producto, movimiento.varianteId, variante.stock + movimiento.cantidad);
    }
  }

  if (efecto.stock === "apartar") {
    const disponible: Record<string, DisponibilidadActual | undefined> = {};
    for (const linea of pedido.lineas) {
      const producto = lectura.productos.get(linea.productoId);
      const variante = producto?.variantes.get(linea.varianteId);
      disponible[claveDeVariante(linea.productoId, linea.varianteId)] =
        producto === undefined || variante === undefined ? undefined : {stock: variante.stock, limitada: producto.limitada};
    }
    const repartidas = reapartarLineas(pedido.lineas, disponible);
    resultado.lineas = repartidas.lineas;
    resultado.faltaLimitada = repartidas.faltaLimitada;
    for (const movimiento of repartidas.tomarDeStock) {
      const producto = lectura.productos.get(movimiento.productoId);
      const variante = producto?.variantes.get(movimiento.varianteId);
      if (producto === undefined || variante === undefined) {
        continue; // imposible: si hubo `tomarDeStock` es porque la variante estaba en `disponible`
      }
      anotarStock(cambios, movimiento.productoId, producto, movimiento.varianteId, variante.stock - movimiento.cantidad);
    }
  }

  escribirCambios(tx, cambios);

  if (lectura.cupon !== undefined) {
    const {ref, usosReservados, usosMaximos} = lectura.cupon;
    if (efecto.cupon === "liberar") {
      tx.update(ref, {usosReservados: Math.max(0, usosReservados - 1)});
    } else if (efecto.cupon === "apartar") {
      // Se respeta igual (el precio ya se cobró con ese descuento) y se marca para revisar.
      resultado.cuponAgotado = usosMaximos !== undefined && usosReservados >= usosMaximos;
      tx.update(ref, {usosReservados: usosReservados + 1});
    }
  }

  return resultado;
}

/** Una nota corta para el historial cuando una liberación se salteó variantes. */
export function notaDeSalteadas(salteadas: readonly MovimientoDeStock[]): string | undefined {
  if (salteadas.length === 0) {
    return undefined;
  }
  const unidades = salteadas.reduce((suma, movimiento) => suma + movimiento.cantidad, 0);
  return `Stock no devuelto (variante apagada o inexistente): ${unidades} u. en ${salteadas.length} línea(s)`;
}

/** Qué hacerle a `venceEn` y `reservaVenceEn` según la fila de la tabla. `restaurar` lo calcula quien llama. */
export function relojesAEscribir(efecto: EfectoRelojes): {venceEn?: null; reservaVenceEn?: null} {
  switch (efecto) {
    case "vaciar":
      return {venceEn: null, reservaVenceEn: null};
    case "vaciar_reserva":
      return {reservaVenceEn: null};
    case "conservar":
    case "restaurar":
      return {};
  }
}
