// ¿Se puede usar este cupón ahora? (spec `pedidos`, "Un cupón se aparta como el
// stock"; ADR 011, sección 8.)
//
// No lanza: devuelve el motivo. Qué hace `crearPedido` con un código que no vale
// (rechazar el pedido o seguir sin cupón) lo decide la function, no el dominio.
//
// Cuándo se aparta y cuándo se libera un uso lo dice la tabla de transiciones
// (`efecto de reserva`): el cupón sigue al stock.

import type { Cupon } from "../contratos/index.js";

export type MotivoCuponNoVale = "inexistente" | "apagado" | "todavia_no" | "vencido" | "sin_usos";

export type EvaluacionCupon = { vale: true } | { vale: false; motivo: MotivoCuponNoVale };

/**
 * `desde` y `hasta` son inclusivos: a la hora justa del `hasta` todavía vale.
 * Sin `usosMaximos` el cupón no tiene tope; con tope, vale mientras haya un uso sin reservar.
 */
export function evaluarCupon(cupon: Cupon | undefined, ahoraMs: number): EvaluacionCupon {
  if (cupon === undefined) {
    return { vale: false, motivo: "inexistente" };
  }
  if (!cupon.activo) {
    return { vale: false, motivo: "apagado" };
  }
  if (cupon.desde !== undefined && ahoraMs < cupon.desde.toMillis()) {
    return { vale: false, motivo: "todavia_no" };
  }
  if (cupon.hasta !== undefined && ahoraMs > cupon.hasta.toMillis()) {
    return { vale: false, motivo: "vencido" };
  }
  if (cupon.usosMaximos !== undefined && cupon.usosReservados >= cupon.usosMaximos) {
    return { vale: false, motivo: "sin_usos" };
  }
  return { vale: true };
}
