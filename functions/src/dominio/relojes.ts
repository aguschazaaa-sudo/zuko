// Los dos relojes de un pedido y la fecha prometida (tarea 4.4; spec `pedidos`,
// "Los plazos de pago salen de la configuración, y si faltan, se niega" y "El stock
// se aparta según el medio de pago"; ADR 011, secciones 2 y 5).
//
//  - `reservaVenceEn`: cuándo el pedido suelta el stock.
//  - `venceEn`: cuándo se cae el pedido.
//
// Los plazos salen de `config/tienda.plazos`, en minutos. NO hay ningún valor por
// defecto en el código: ni las 72 horas de la transferencia están escritas acá (están
// cargadas en la config, y los tests usan 4320 minutos como dato de prueba). Un medio
// sin plazos se rechaza: falla cerrado.
//
// La hora entra siempre como parámetro (milisegundos): el dominio no lee el reloj.

import type { EstadoPedido, MedioPago, Plazos, Preventa } from "../contratos/index.js";
import { ErrorDeDominio } from "./errores.js";

const MS_POR_MINUTO = 60 * 1000;

export interface Relojes {
  reservaVenceEnMs: number;
  venceEnMs: number;
}

/**
 * Los vencimientos de un pedido de `medioPago` que empieza a correr desde `desdeMs`.
 *
 * Sirve para crear el pedido (`desdeMs` = ahora) y también para volver a poner los
 * relojes cuando un admin rechaza un comprobante, con "la fecha original de 72 horas"
 * (ADR 011, sección 4): ahí `desdeMs` es `creadoEn`. Si esa fecha ya pasó, el reloj
 * queda en el pasado y `vencerPedidos` lo toma en su próxima corrida.
 */
export function calcularRelojes(medioPago: MedioPago, plazos: Plazos | undefined, desdeMs: number): Relojes {
  if (!Number.isSafeInteger(desdeMs)) {
    throw new ErrorDeDominio("monto_invalido", "La fecha de inicio de los relojes tiene que ser un entero de milisegundos");
  }
  const plazo = plazos === undefined ? undefined : plazos[medioPago];
  if (plazo === undefined) {
    throw new ErrorDeDominio("plazos_no_cargados", `No hay plazos cargados para ${medioPago}: no se puede crear el pedido`);
  }
  const { reservaMinutos, pedidoMinutos } = plazo;
  const validos =
    Number.isSafeInteger(reservaMinutos) &&
    Number.isSafeInteger(pedidoMinutos) &&
    reservaMinutos >= 1 &&
    pedidoMinutos >= 1 &&
    reservaMinutos <= pedidoMinutos;
  if (!validos) {
    throw new ErrorDeDominio("plazos_invalidos", `Los plazos de ${medioPago} no son válidos`);
  }
  const reservaVenceEnMs = desdeMs + reservaMinutos * MS_POR_MINUTO;
  const venceEnMs = desdeMs + pedidoMinutos * MS_POR_MINUTO;
  if (!Number.isSafeInteger(venceEnMs)) {
    throw new ErrorDeDominio("plazos_invalidos", `Los plazos de ${medioPago} se salen de las fechas posibles`);
  }
  return { reservaVenceEnMs, venceEnMs };
}

/**
 * La fecha que se le promete a quien compra, o `undefined` si no se promete ninguna
 * (spec `pedidos`, "Lo que se imprime no tiene plazo prometido" y "Preventa con fecha").
 *
 * Hay fecha sólo si la preventa está prendida Y alguna unidad se imprime. Lo que ya
 * estaba impreso no cambia. Una preventa prendida sin fecha (que el contrato ya no
 * deja guardar) no promete nada.
 */
export function calcularFechaPrometida(
  preventa: Preventa | undefined,
  lineas: readonly { aImprimir: number }[],
): number | undefined {
  if (preventa === undefined || !preventa.activa || preventa.fechaEntrega === null) {
    return undefined;
  }
  return lineas.some((linea) => linea.aImprimir > 0) ? preventa.fechaEntrega.toMillis() : undefined;
}

// --- Qué le toca a vencerPedidos ------------------------------------------------
//
// Son los mismos criterios que las consultas de la function (con sus índices), pero
// en código puro: la function los vuelve a evaluar ADENTRO de la transacción, con el
// pedido releído, porque entre la búsqueda y la escritura pudo pagarse o recibir un
// comprobante. "Pasó" es `>=`: a la hora justa ya venció.

export interface RelojesDelPedido {
  estado: EstadoPedido;
  reservaActiva: boolean;
  /** `null` si no hay reloj (pedido firme, o reserva ya soltada). */
  reservaVenceEnMs: number | null;
  venceEnMs: number | null;
}

/** ¿Hay que soltar la reserva sin cambiar el estado? Sólo un pedido que espera el pago: nunca `comprobante_recibido`. */
export function debeSoltarReserva(pedido: RelojesDelPedido, ahoraMs: number): boolean {
  return (
    pedido.estado === "esperando_pago" &&
    pedido.reservaActiva &&
    pedido.reservaVenceEnMs !== null &&
    ahoraMs >= pedido.reservaVenceEnMs
  );
}

/** ¿Hay que pasar el pedido a `vencido`? Sólo desde `esperando_pago`: un pedido con comprobante no vence. */
export function debeVencerPedido(pedido: RelojesDelPedido, ahoraMs: number): boolean {
  return pedido.estado === "esperando_pago" && pedido.venceEnMs !== null && ahoraMs >= pedido.venceEnMs;
}
