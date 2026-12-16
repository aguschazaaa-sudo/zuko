// El plazo del arrepentimiento (tarea 4.6; spec `seguimiento-y-arrepentimiento`,
// "El plazo del arrepentimiento es el de la ley").
//
// La spec: se puede pedir DESDE QUE SE CREA el pedido HASTA `arrepentimientoDias` días
// después de `entregadoEn`. Mientras el pedido no esté entregado, el plazo sigue
// abierto. Sin `arrepentimientoDias` cargado, se acepta igual: "ante la duda, se deja
// pedir". Marcar el arrepentimiento no cancela nada: un admin habla con quien compró.
//
// Decisiones donde la spec calla (todas hacia "dejar pedir", la salida segura):
//  - Sin `entregadoEn` el plazo está abierto en CUALQUIER estado, también `vencido` o
//    `cancelado`: la spec lo ata a la entrega, no al estado, y marcar no hace daño.
//    Un `entregado` sin `entregadoEn` (un dato roto) también queda abierto.
//  - "Hasta N días" es inclusivo: a los N días justos desde la entrega todavía se puede;
//    un milisegundo después, no.
//  - Los días son corridos, de 24 horas, contados desde el instante de `entregadoEn`.
//    TODO(dato): si la ley los cuenta desde el día siguiente o como días hábiles
//    (Claude recuerda "diez días corridos", sin verificar).
//  - Un `arrepentimientoDias` que no es un entero de cero para arriba se trata como "no
//    cargado": se deja pedir.

const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface EntradaArrepentimiento {
  ahoraMs: number;
  /** Cuándo se entregó. Ausente mientras el pedido no se entregó. */
  entregadoEnMs?: number | null;
  /** Cuándo se pidió el arrepentimiento antes, si ya se pidió. */
  solicitadoEnMs?: number | null;
  /** De `config/tienda`. */
  arrepentimientoDias?: number | null;
}

/**
 * Qué hacer con un pedido de arrepentimiento (`respuestaArrepentimiento.resultado` es
 * `solicitado` cuando esto devuelve `marcar`).
 *  - `ya_solicitado`: ya estaba marcado; pedirlo dos veces tiene un solo efecto. Se mira
 *    primero: si ya se pidió dentro de plazo, apretar otra vez no es "plazo vencido".
 *  - `plazo_vencido`: pasaron los días de la ley desde la entrega; no cambia nada.
 *  - `marcar`: anotar la fecha, marcar `requiereRevision` y dejarlo en el historial.
 */
export type DecisionArrepentimiento = "marcar" | "ya_solicitado" | "plazo_vencido";

function diasCargados(dias: number | null | undefined): dias is number {
  return typeof dias === "number" && Number.isSafeInteger(dias) && dias >= 0;
}

/** El último instante en que se puede pedir, o `undefined` si el plazo no tiene fin (no se entregó, o sin días cargados). */
export function limiteDeArrepentimientoMs(
  entregadoEnMs: number | null | undefined,
  arrepentimientoDias: number | null | undefined,
): number | undefined {
  if (entregadoEnMs === null || entregadoEnMs === undefined || !diasCargados(arrepentimientoDias)) {
    return undefined;
  }
  return entregadoEnMs + arrepentimientoDias * MS_POR_DIA;
}

export function plazoDeArrepentimientoAbierto(
  ahoraMs: number,
  entregadoEnMs: number | null | undefined,
  arrepentimientoDias: number | null | undefined,
): boolean {
  const limite = limiteDeArrepentimientoMs(entregadoEnMs, arrepentimientoDias);
  return limite === undefined || ahoraMs <= limite;
}

export function evaluarArrepentimiento(entrada: EntradaArrepentimiento): DecisionArrepentimiento {
  if (entrada.solicitadoEnMs !== null && entrada.solicitadoEnMs !== undefined) {
    return "ya_solicitado";
  }
  return plazoDeArrepentimientoAbierto(entrada.ahoraMs, entrada.entregadoEnMs, entrada.arrepentimientoDias)
    ? "marcar"
    : "plazo_vencido";
}
