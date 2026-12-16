// El total de un pedido (tarea 4.1; spec `pedidos`, "El total se calcula en un
// orden fijo y en centavos"; ADR 011, sección 3).
//
//   total = subtotal − cupón − descuento por medio de pago + envío
//
// Todo en centavos enteros; ninguna cuenta pasa por un número con coma.
//
// DECISIONES (cada una con su cita; las que no están decididas llevan TODO(dato)):
//  - Orden y base: el cupón se calcula sobre el subtotal; el descuento por medio de
//    pago, sobre lo que queda DESPUÉS del cupón. Es el orden de la spec, y es lo
//    que da el ejemplo de la spec: 3.000.000 − 300.000 = 2.700.000; 10 % de eso es
//    270.000; + 800.000 de envío = 3.230.000.
//  - Redondeo: "redondeando al centavo en cada paso" (spec). El descuento en porcentaje
//    se redondea al centavo MÁS CERCANO y el medio centavo justo va hacia arriba, o
//    sea a favor de quien compra. La diferencia con cualquier otro criterio es de
//    un centavo por paso.
//  - Los descuentos NO alcanzan al envío: el envío se suma al final, igual que en la
//    spec. TODO(dato): si el cupón o el descuento por medio de pago alcanzan al envío
//    (ADR 011, sección 3 y "Abierto"). Se eligió lo más conservador: no regalar envío.
//  - Los dos descuentos se aplican uno atrás del otro (el segundo sobre lo que deja el
//    primero), no sumados sobre el subtotal: descuenta menos. TODO(dato): si se suman.
//  - Un descuento nunca pasa de lo que queda: el total de mercadería no baja de cero y
//    el total nunca es negativo.
//  - Sin descuento cargado en `config/tienda` para ese medio de pago: cero, y no hay
//    renglón de descuento.

import type { ConfigTienda, Descuento, DescuentoAplicado, MedioPago } from "../contratos/index.js";
import { ErrorDeDominio, esCentavos } from "./errores.js";

/** El cupón que ya se validó y se va a aplicar. Cuál vale lo decide el servidor, no el navegador. */
export interface CuponParaTotal {
  codigo: string;
  descuento: Descuento;
}

export interface EntradaTotal {
  /** Suma de precio × cantidad de las líneas, en centavos. */
  subtotal: number;
  /** Lo que devolvió el Cotizador del servidor, en centavos (cero si es a convenir). */
  costoEnvio: number;
  medioPago: MedioPago;
  cupon?: CuponParaTotal;
}

export interface DesgloseTotal {
  subtotal: number;
  /** En el orden en que se aplicaron: primero el cupón, después el medio de pago. */
  descuentos: DescuentoAplicado[];
  /** Suma de lo descontado (cupón + medio de pago). */
  descuentoTotal: number;
  costoEnvio: number;
  total: number;
}

const DIEZ_MIL = 10000;

/**
 * El `porcentaje` de `base`, en centavos enteros. El porcentaje admite hasta dos
 * decimales (7,25 %): se pasa a centésimas de punto y la cuenta se hace con
 * enteros, sin multiplicar por un número con coma. Se parte `base` en
 * cociente y resto de 10.000 para que ninguna multiplicación se salga de los
 * enteros seguros aunque `base` sea enorme.
 */
export function porcentajeDe(base: number, porcentaje: number): number {
  if (!esCentavos(base)) {
    throw new ErrorDeDominio("monto_invalido", "La base de un porcentaje tiene que ser un entero de centavos");
  }
  if (!Number.isFinite(porcentaje) || porcentaje <= 0 || porcentaje > 100) {
    throw new ErrorDeDominio("monto_invalido", "Un porcentaje va de más de 0 a 100");
  }
  const centesimas = Math.round(porcentaje * 100);
  const resto = base % DIEZ_MIL;
  // (base − resto) es múltiplo exacto de 10.000: la división no redondea (con
  // Math.floor(base / 10000), una base cerca del tope podía subir un entero de más).
  const cociente = (base - resto) / DIEZ_MIL;
  // `+ 5000` es el medio centavo: redondeo al más cercano, el empate hacia arriba.
  return cociente * centesimas + Math.floor((resto * centesimas + DIEZ_MIL / 2) / DIEZ_MIL);
}

/** Cuánto descuenta `descuento` sobre `base`, sin pasarse de `base`. */
export function montoDelDescuento(base: number, descuento: Descuento): number {
  if (descuento.tipo === "porcentaje") {
    return porcentajeDe(base, descuento.porcentaje);
  }
  if (!esCentavos(descuento.monto)) {
    throw new ErrorDeDominio("monto_invalido", "Un descuento de monto fijo tiene que ser un entero de centavos");
  }
  return Math.min(descuento.monto, base);
}

export function calcularTotal(
  entrada: EntradaTotal,
  config: Pick<ConfigTienda, "descuentoMedioPago">,
): DesgloseTotal {
  if (!esCentavos(entrada.subtotal)) {
    throw new ErrorDeDominio("monto_invalido", "El subtotal tiene que ser un entero de centavos");
  }
  if (!esCentavos(entrada.costoEnvio)) {
    throw new ErrorDeDominio("monto_invalido", "El costo de envío tiene que ser un entero de centavos");
  }

  let base = entrada.subtotal;
  let descuentoTotal = 0;
  const descuentos: DescuentoAplicado[] = [];

  if (entrada.cupon !== undefined) {
    const monto = montoDelDescuento(base, entrada.cupon.descuento);
    descuentos.push({ tipo: "cupon", codigo: entrada.cupon.codigo, monto });
    base -= monto;
    descuentoTotal += monto;
  }

  const descuentoMedio = config.descuentoMedioPago?.[entrada.medioPago];
  if (descuentoMedio !== undefined) {
    const monto = montoDelDescuento(base, descuentoMedio);
    descuentos.push({ tipo: "medio_pago", monto });
    base -= monto;
    descuentoTotal += monto;
  }

  const total = base + entrada.costoEnvio;
  if (!esCentavos(total)) {
    throw new ErrorDeDominio("monto_invalido", "El total se sale de los enteros seguros");
  }

  return {
    subtotal: entrada.subtotal,
    descuentos,
    descuentoTotal,
    costoEnvio: entrada.costoEnvio,
    total,
  };
}
