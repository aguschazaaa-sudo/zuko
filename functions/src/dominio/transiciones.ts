// La tabla única de transiciones (tarea 4.5; spec `vida-del-pedido`, "Una sola
// tabla de transiciones"; ADR 011, sección 4, más `devuelto` del ADR 021, sección 7).
//
// Toda transición de estado pasa por `cambiarEstado` o por una function del sistema,
// y TODAS consultan esta tabla. Una transición que no está acá se rechaza. Que la
// tabla viva en un solo lugar es lo que permite que una regla de Firestore no tenga
// que entender estados.
//
// Una fila dice: esta acción, hecha por este origen, desde estos estados, lleva a este
// estado, con este efecto sobre la reserva y sobre los relojes. Una misma acción puede
// tener dos filas (`cancelar` desde `devuelto` no suma stock; `pago_tardio` desde
// `cancelado` siempre queda en revisión): la fila se busca por (acción, estado).
//
// Ni acá ni en `resolverEfectoDeReserva` hay Firebase: las functions leen el pedido,
// preguntan acá QUÉ hacer y lo escriben en la misma transacción que el stock.

import { estadoPedido, type CambioDeEstado, type EstadoPedido } from "../contratos/index.js";
import { ErrorDeDominio } from "./errores.js";

/** Las acciones de un admin son las del contrato de `cambiarEstado`. */
export type AccionAdmin = CambioDeEstado["accion"];

/**
 * Las que dispara el sistema: la subida del comprobante y la consulta a Mercado Pago
 * son de otros cambios (no están en este), pero su transición vive acá, en la misma tabla.
 */
export type AccionDelSistema =
  | "subir_comprobante"
  | "confirmar_mercadopago"
  | "pago_tardio_mercadopago"
  | "vencer"
  | "soltar_reserva";

export type AccionDeTransicion = AccionAdmin | AccionDelSistema;

export type Origen = "admin" | "sistema";

/**
 * Qué pasa con la reserva (stock y cupón van juntos):
 *  - `apartar`: vuelve a apartar SÓLO si `reservaActiva` es `false`.
 *  - `liberar`: suelta SÓLO si `reservaActiva` es `true`.
 *  - `cerrar_sin_stock`: deja `reservaActiva` en `false` SIN sumar stock ni soltar el
 *    cupón (un paquete devuelto: la figura pudo volver rota).
 *  - `nada`: no la toca.
 */
export type EfectoReserva = "apartar" | "liberar" | "cerrar_sin_stock" | "nada";

/**
 * Qué pasa con `venceEn` y `reservaVenceEn`:
 *  - `vaciar`: los dos en `null` (el pedido quedó firme, o ya no hay nada que vencer).
 *  - `vaciar_reserva`: sólo `reservaVenceEn` en `null` (se soltó la pre-reserva; el pedido sigue).
 *  - `restaurar`: vuelven con la fecha original (`calcularRelojes` desde `creadoEn`).
 *  - `conservar`: no se tocan.
 */
export type EfectoRelojes = "conservar" | "vaciar" | "vaciar_reserva" | "restaurar";

/** Por qué un pedido queda frenado (spec `vida-del-pedido`, "Un pedido frenado no avanza"). */
export type MotivoRevision =
  | "monto_distinto"
  | "limitada_agotada"
  | "pago_desde_cancelado"
  | "cupon_agotado"
  | "devolucion_o_contracargo"
  | "arrepentimiento";

export interface FilaDeTransicion {
  accion: AccionDeTransicion;
  desde: readonly EstadoPedido[];
  /** `mismo`: un evento que no cambia el estado (queda igual en el historial: `de` y `a` iguales). */
  a: EstadoPedido | "mismo";
  origen: Origen;
  /** La dispara el paso del tiempo (`vencerPedidos`), no una persona ni un pago. */
  porTiempo: boolean;
  reserva: EfectoReserva;
  relojes: EfectoRelojes;
  /** Un pedido con `requiereRevision` no puede hacerla. */
  frenaSiRevision: boolean;
  /** Entra a `pagado`: se compara el monto recibido con el total. */
  comparaMonto: boolean;
  /** Guarda `entregadoEn` (de ahí corre el plazo de arrepentimiento). */
  guardaEntregadoEn: boolean;
  /** Esta fila deja el pedido en revisión siempre, por este motivo. */
  revisionSiempre?: MotivoRevision;
}

const TODOS_LOS_ESTADOS: readonly EstadoPedido[] = [...estadoPedido.options];

/** Estados en los que ya se pagó (o se cobró) algo y tiene sentido registrar una devolución de plata. */
const CON_PLATA_COBRADA: readonly EstadoPedido[] = [
  "pagado",
  "en_produccion",
  "listo",
  "enviado",
  "entregado",
  "devuelto",
  "cancelado",
];

/** Una fila con todo apagado: cada fila de la tabla enciende sólo lo suyo. */
const base = {
  porTiempo: false,
  reserva: "nada",
  relojes: "conservar",
  frenaSiRevision: false,
  comparaMonto: false,
  guardaEntregadoEn: false,
} as const;

/**
 * La tabla. Se lee con el ADR 011, sección 4, al lado; cada bloque dice de dónde sale.
 * Hay un test que la compara, par por par, contra una lista escrita aparte.
 */
export const TABLA_DE_TRANSICIONES: readonly FilaDeTransicion[] = [
  // --- El comprobante de la transferencia (ADR 011: "el pedido queda firme") ---
  {
    ...base,
    accion: "subir_comprobante",
    desde: ["esperando_pago"],
    a: "comprobante_recibido",
    origen: "sistema",
    relojes: "vaciar",
  },
  {
    ...base,
    accion: "rechazar_comprobante",
    desde: ["comprobante_recibido"],
    a: "esperando_pago",
    origen: "admin",
    relojes: "restaurar",
  },

  // --- Entrar a `pagado`: si no hay reserva activa, vuelve a apartar ---
  {
    ...base,
    accion: "confirmar_transferencia",
    desde: ["esperando_pago", "comprobante_recibido"],
    a: "pagado",
    origen: "admin",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
  },
  {
    ...base,
    accion: "confirmar_mercadopago",
    desde: ["esperando_pago", "comprobante_recibido"],
    a: "pagado",
    origen: "sistema",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
  },
  // Pago tardío: de un pedido que venció...
  {
    ...base,
    accion: "pago_tardio",
    desde: ["vencido"],
    a: "pagado",
    origen: "admin",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
  },
  {
    ...base,
    accion: "pago_tardio_mercadopago",
    desde: ["vencido"],
    a: "pagado",
    origen: "sistema",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
  },
  // ...o de uno que alguien canceló: SIEMPRE queda en revisión.
  {
    ...base,
    accion: "pago_tardio",
    desde: ["cancelado"],
    a: "pagado",
    origen: "admin",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
    revisionSiempre: "pago_desde_cancelado",
  },
  {
    ...base,
    accion: "pago_tardio_mercadopago",
    desde: ["cancelado"],
    a: "pagado",
    origen: "sistema",
    reserva: "apartar",
    relojes: "vaciar",
    comparaMonto: true,
    revisionSiempre: "pago_desde_cancelado",
  },

  // --- El paso del tiempo (vencerPedidos): la salida de lo que espera el pago ---
  {
    ...base,
    accion: "vencer",
    desde: ["esperando_pago"],
    a: "vencido",
    origen: "sistema",
    porTiempo: true,
    reserva: "liberar",
    relojes: "vaciar",
  },
  {
    ...base,
    accion: "soltar_reserva",
    desde: ["esperando_pago"],
    a: "mismo",
    origen: "sistema",
    porTiempo: true,
    reserva: "liberar",
    relojes: "vaciar_reserva",
  },

  // --- Cancelar: libera, salvo un paquete que volvió (ADR 021, sección 7) ---
  {
    ...base,
    accion: "cancelar",
    desde: ["esperando_pago", "comprobante_recibido", "pagado", "en_produccion", "listo"],
    a: "cancelado",
    origen: "admin",
    reserva: "liberar",
    relojes: "vaciar",
  },
  {
    ...base,
    accion: "cancelar",
    desde: ["devuelto"],
    a: "cancelado",
    origen: "admin",
    reserva: "cerrar_sin_stock",
    relojes: "vaciar",
  },

  // --- Producción, envío y entrega: un pedido frenado no pasa a producción ni a listo ---
  {
    ...base,
    accion: "iniciar_produccion",
    desde: ["pagado"],
    a: "en_produccion",
    origen: "admin",
    frenaSiRevision: true,
  },
  {
    ...base,
    accion: "marcar_listo",
    desde: ["pagado", "en_produccion"],
    a: "listo",
    origen: "admin",
    frenaSiRevision: true,
  },
  { ...base, accion: "marcar_enviado", desde: ["listo", "devuelto"], a: "enviado", origen: "admin" },
  {
    ...base,
    accion: "marcar_entregado",
    desde: ["enviado"],
    a: "entregado",
    origen: "admin",
    guardaEntregadoEn: true,
  },
  // Un paquete que vuelve (ADR 021, sección 7): no toca el stock.
  { ...base, accion: "marcar_devuelto", desde: ["enviado"], a: "devuelto", origen: "admin" },

  // --- Eventos de un admin que no cambian el estado, pero quedan en el historial ---
  { ...base, accion: "limpiar_revision", desde: TODOS_LOS_ESTADOS, a: "mismo", origen: "admin" },
  { ...base, accion: "registrar_devolucion_dinero", desde: CON_PLATA_COBRADA, a: "mismo", origen: "admin" },
];

/** Cada transición de la tabla como un texto `accion:desde->a`, una por estado de origen. */
export function transicionesPlanas(tabla: readonly FilaDeTransicion[] = TABLA_DE_TRANSICIONES): string[] {
  const planas: string[] = [];
  for (const fila of tabla) {
    for (const desde of fila.desde) {
      planas.push(`${fila.accion}:${desde}->${fila.a === "mismo" ? desde : fila.a}`);
    }
  }
  return planas;
}

export function buscarFila(
  accion: AccionDeTransicion,
  estado: EstadoPedido,
  tabla: readonly FilaDeTransicion[] = TABLA_DE_TRANSICIONES,
): FilaDeTransicion | undefined {
  return tabla.find((fila) => fila.accion === accion && fila.desde.includes(estado));
}

export interface PedidoParaTransicion {
  estado: EstadoPedido;
  requiereRevision: boolean;
}

export interface TransicionResuelta {
  fila: FilaDeTransicion;
  de: EstadoPedido;
  a: EstadoPedido;
  cambiaEstado: boolean;
}

/**
 * Qué transición corresponde, o por qué no se puede. Lanza:
 *  - `transicion_invalida`: la acción no existe desde ese estado, o la hace quien no
 *    debe (un admin no "vence" un pedido; el sistema no cancela).
 *  - `requiere_revision`: el pedido está frenado y la acción lo avanzaría.
 */
export function resolverTransicion(
  accion: AccionDeTransicion,
  pedido: PedidoParaTransicion,
  origen: Origen,
): TransicionResuelta {
  const fila = buscarFila(accion, pedido.estado);
  if (fila === undefined) {
    throw new ErrorDeDominio("transicion_invalida", `No se puede "${accion}" desde ${pedido.estado}`);
  }
  if (fila.origen !== origen) {
    throw new ErrorDeDominio("transicion_invalida", `"${accion}" no la puede hacer ${origen === "admin" ? "un admin" : "el sistema"}`);
  }
  if (fila.frenaSiRevision && pedido.requiereRevision) {
    throw new ErrorDeDominio(
      "requiere_revision",
      `El pedido está frenado para revisar: hay que limpiar la revisión antes de "${accion}"`,
    );
  }
  const a = fila.a === "mismo" ? pedido.estado : fila.a;
  return { fila, de: pedido.estado, a, cambiaEstado: a !== pedido.estado };
}

// --- La guarda del doble efecto -------------------------------------------------

export type MovimientoDeReserva = "apartar" | "liberar" | "ninguno";

export interface EfectoDeReservaResuelto {
  /** Qué hacerle al stock (a cada `deStock` de las líneas). */
  stock: MovimientoDeReserva;
  /** Qué hacerle al uso de cupón: sigue al stock. */
  cupon: MovimientoDeReserva;
  /** El valor de `reservaActiva` que hay que escribir, en la MISMA transacción que el stock. */
  reservaActiva: boolean;
}

/**
 * La guarda de `reservaActiva` (spec `vida-del-pedido`, "Liberar y volver a apartar
 * tiene un solo efecto"): liberar sólo si es `true`, apartar sólo si es `false`.
 * Por eso dos liberaciones seguidas suman el stock una sola vez: la segunda ve
 * `false` y no hace nada.
 *
 * TODO(dato): al cerrar un paquete devuelto no se suelta el cupón (se vendió y
 * volvió): si Agus quiere que el uso vuelva, es otro efecto de esta tabla.
 */
export function resolverEfectoDeReserva(efecto: EfectoReserva, reservaActiva: boolean): EfectoDeReservaResuelto {
  switch (efecto) {
    case "apartar":
      return reservaActiva
        ? { stock: "ninguno", cupon: "ninguno", reservaActiva: true }
        : { stock: "apartar", cupon: "apartar", reservaActiva: true };
    case "liberar":
      return reservaActiva
        ? { stock: "liberar", cupon: "liberar", reservaActiva: false }
        : { stock: "ninguno", cupon: "ninguno", reservaActiva: false };
    case "cerrar_sin_stock":
      return { stock: "ninguno", cupon: "ninguno", reservaActiva: false };
    case "nada":
      return { stock: "ninguno", cupon: "ninguno", reservaActiva };
  }
}

// --- Por qué un pedido queda frenado ---------------------------------------------

/** Corto a propósito: `motivoRevision` es un texto de hasta 200 caracteres. */
export const TEXTO_MOTIVO_REVISION: Readonly<Record<MotivoRevision, string>> = {
  monto_distinto: "El monto no coincide con el total",
  limitada_agotada: "Falta stock de una limitada",
  pago_desde_cancelado: "Pago de un pedido cancelado",
  cupon_agotado: "El cupón ya no tenía usos",
  devolucion_o_contracargo: "Devolución o contracargo en MP",
  arrepentimiento: "Pidió el arrepentimiento",
};

/** Los motivos juntos, sin repetir, para `motivoRevision`. `undefined` si no hay ninguno. */
export function textoDeRevision(motivos: readonly MotivoRevision[]): string | undefined {
  const distintos = motivos.filter((motivo, posicion) => motivos.indexOf(motivo) === posicion);
  return distintos.length === 0 ? undefined : distintos.map((motivo) => TEXTO_MOTIVO_REVISION[motivo]).join("; ");
}

/**
 * Los motivos con los que un pedido entra a `pagado` frenado: el monto recibido no
 * es el total, o el pago viene de un pedido cancelado. Los otros dos motivos de
 * entrada (limitada agotada y cupón sin usos) los descubre la function al volver a
 * apartar (`reapartarLineas`, `evaluarCupon`) y los suma a esta lista.
 */
export function motivosDeRevisionAlPagar(
  resuelta: TransicionResuelta,
  total: number,
  montoRecibido: number,
): MotivoRevision[] {
  const motivos: MotivoRevision[] = [];
  if (resuelta.fila.revisionSiempre !== undefined) {
    motivos.push(resuelta.fila.revisionSiempre);
  }
  if (resuelta.fila.comparaMonto && montoRecibido !== total) {
    motivos.push("monto_distinto");
  }
  return motivos;
}

// --- El test de la tabla: todo lo que espera un pago tiene salida por tiempo -------

/** Los estados donde la reserva está apartada sólo mientras se espera el pago. */
export const ESTADOS_QUE_ESPERAN_EL_PAGO: readonly EstadoPedido[] = ["esperando_pago", "comprobante_recibido"];

/**
 * El único estado que retiene stock sin reloj (ADR 011, N4): con el comprobante
 * subido el pedido es firme, y sólo un admin lo saca. Por eso la gestión necesita su
 * bandeja de comprobantes por revisar.
 */
export const SIN_SALIDA_POR_TIEMPO_A_PROPOSITO: readonly EstadoPedido[] = ["comprobante_recibido"];

/**
 * Los estados que esperan el pago y no tienen cómo salir con el paso del tiempo (una
 * fila `porTiempo` que cambie de estado), sin contar las excepciones decididas. Una
 * tabla sana devuelve una lista vacía.
 *
 * Los estados de DESPUÉS del pago (`pagado`, `en_produccion`...) no entran: ahí el
 * stock está comprado, no apartado a la espera, y sale por una decisión de un admin.
 */
export function estadosSinSalidaPorTiempo(
  tabla: readonly FilaDeTransicion[] = TABLA_DE_TRANSICIONES,
  estados: readonly EstadoPedido[] = ESTADOS_QUE_ESPERAN_EL_PAGO,
  excepciones: readonly EstadoPedido[] = SIN_SALIDA_POR_TIEMPO_A_PROPOSITO,
): EstadoPedido[] {
  return estados.filter(
    (estado) =>
      !excepciones.includes(estado) &&
      !tabla.some((fila) => fila.porTiempo && fila.a !== "mismo" && fila.desde.includes(estado)),
  );
}
