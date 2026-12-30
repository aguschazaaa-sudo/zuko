// Cómo cobra Andreani, en funciones puras (ADR 021): de las figuras a la caja, de la
// caja al escalón de peso, y del escalón al precio. Acá no hay red ni Firestore.
//
// Lo medido el 2026-12-12 contra su cotizador público, y que este archivo copia:
//  - Se paga por escalones: hasta 1, 2, 3, 5, 10, 15, 20, 25 y 30 kg.
//  - Cuenta el mayor entre el peso real y el volumen en cm³ dividido 2857.
//  - Un destino alejado paga 15 % más a domicilio, sin contar el seguro. A sucursal, no.
//  - El precio ya trae IVA y el seguro sobre el valor declarado mínimo: 1,21 %.
//
// Todo en centavos, gramos y milímetros enteros.

import type { CajaEnvio, TablaAndreani, TarifaZona, ZonaDeCp } from "../contratos/index.js";
import { esCentavos, leerPropio } from "./errores.js";
import type { ItemACotizar } from "./cotizador.js";
import { porcentajeDe } from "./total.js";

export const ESCALONES_KG = [1, 2, 3, 5, 10, 15, 20, 25, 30] as const;
/** El peso con que se reconoce la zona de un código postal: ahí ningún precio se confunde con otro. */
export const KG_PARA_RECONOCER = 5;
export const RECARGO_ALEJADO_PORCENTAJE = 15;
export const VALOR_DECLARADO = 3_000_000;
const SEGURO_PORCENTAJE = 1.21;
const CM3_POR_KG = 2857;
const SALTO_MAXIMO_PORCENTAJE = 30;

type Medidas = CajaEnvio["afueraMm"];

const volumen = (m: Medidas): number => m.largo * m.ancho * m.alto;

/** ¿Entra una pieza en la caja, girándola de lado si hace falta? */
function entra(pieza: Medidas, caja: Medidas): boolean {
  const deMenorAMayor = (m: Medidas) => [m.largo, m.ancho, m.alto].sort((a, b) => a - b);
  const c = deMenorAMayor(caja);
  return deMenorAMayor(pieza).every((lado, i) => lado <= c[i]);
}

/** "1425", "C1425" o "C1425ABC" → "1425". Otra cosa → undefined: no se adivina. */
export function normalizarCp(cp: string): string | undefined {
  return /^[A-Z]?([1-9][0-9]{3})([A-Z]{3})?$/.exec(cp.trim().toUpperCase())?.[1];
}

export type Paquete =
  /** `caja`: el nombre de la caja cargada, o CAJA_ESTIMADA. El volumen es el de afuera. */
  | { tipo: "paquete"; caja: string; volumenMm3: number; pesoGramos: number }
  | { tipo: "variante_sin_medidas" }
  | { tipo: "no_entra_en_ninguna_caja" };

/** Queda en el pedido: dice cuáles se cobraron con una estimación. */
export const CAJA_ESTIMADA = "estimada";
/** Una propuesta (ADR 021, enmienda): se corrige en `config/envios` cuando se embale de verdad. */
const EMBALAJE_ESTIMADO = { rellenoMm: 20, pesoGramos: 200 };

/**
 * Lo que se despacha, para cobrarlo. Sin cajas cargadas se estima: cada figura con su
 * relleno de los seis lados, una al lado de la otra. Con cajas, la más chica por afuera
 * (que es lo que se paga) donde entra todo.
 */
export function armarPaquete(
  lineas: readonly ItemACotizar[],
  cajas: readonly CajaEnvio[],
  embalaje: { rellenoMm: number; pesoGramos: number } = EMBALAJE_ESTIMADO,
): Paquete {
  let piezas = 0;
  let pesoPiezas = 0;
  let volumenPiezas = 0;
  let volumenConRelleno = 0;
  const relleno = 2 * embalaje.rellenoMm;
  const medidas: Medidas[] = [];
  for (const { cantidad, pesoGramos, medidasMm } of lineas) {
    // Falla cerrado: un peso inventado es plata mal cobrada.
    if (pesoGramos === undefined || medidasMm === undefined) return { tipo: "variante_sin_medidas" };
    piezas += cantidad;
    pesoPiezas += pesoGramos * cantidad;
    volumenPiezas += volumen(medidasMm) * cantidad;
    volumenConRelleno +=
      (medidasMm.largo + relleno) * (medidasMm.ancho + relleno) * (medidasMm.alto + relleno) * cantidad;
    medidas.push(medidasMm);
  }
  if (cajas.length === 0) {
    return {
      tipo: "paquete",
      caja: CAJA_ESTIMADA,
      volumenMm3: volumenConRelleno,
      pesoGramos: pesoPiezas + embalaje.pesoGramos,
    };
  }
  const caja = cajas
    .filter(
      (c) =>
        piezas <= c.maximoPiezas &&
        volumenPiezas <= volumen(c.adentroMm) &&
        medidas.every((m) => entra(m, c.adentroMm)),
    )
    .sort((a, b) => volumen(a.afueraMm) - volumen(b.afueraMm))[0];
  if (caja === undefined) return { tipo: "no_entra_en_ninguna_caja" };
  return {
    tipo: "paquete",
    caja: caja.nombre,
    volumenMm3: volumen(caja.afueraMm),
    pesoGramos: pesoPiezas + caja.pesoVacioGramos,
  };
}

/** El escalón que se paga, o undefined si pasa los 30 kg. */
export function escalonDe(pesoGramos: number, volumenMm3: number): number | undefined {
  // Se compara multiplicando, no dividiendo: así no hay ningún número con coma.
  return ESCALONES_KG.find((kg) => pesoGramos <= kg * 1000 && volumenMm3 <= kg * CM3_POR_KG * 1000);
}

/** El precio a domicilio de un destino alejado: el recargo no alcanza al seguro. */
export function conRecargoAlejado(domicilio: number): number {
  const seguro = porcentajeDe(VALOR_DECLARADO, SEGURO_PORCENTAJE);
  return domicilio + porcentajeDe(Math.max(domicilio - seguro, 0), RECARGO_ALEJADO_PORCENTAJE);
}

/** Lo que Andreani cobra a domicilio, según la tabla. undefined: la tabla no lo sabe. */
export function precioADomicilio(tabla: TablaAndreani, zona: ZonaDeCp, escalonKg: number): number | undefined {
  const tarifa = leerPropio(tabla.tarifas, zona.zonaDomicilio);
  const precio = tarifa === undefined ? undefined : leerPropio(tarifa, String(escalonKg))?.domicilio;
  if (precio === undefined) return undefined;
  return zona.alejado ? conRecargoAlejado(precio) : precio;
}

/**
 * Lo que cobra a sucursal. `zona` es la del código postal DE LA SUCURSAL. El recargo por
 * alejado no corre. undefined: la tabla no lo sabe.
 */
export function precioASucursal(tabla: TablaAndreani, zona: ZonaDeCp, escalonKg: number): number | undefined {
  if (zona.zonaSucursal === null) return undefined;
  const tarifa = leerPropio(tabla.tarifas, zona.zonaSucursal);
  return (tarifa === undefined ? undefined : leerPropio(tarifa, String(escalonKg))?.sucursal) ?? undefined;
}

// --- Reconocer la zona de un código postal --------------------------------------

/** Lo que devolvió Andreani para un destino y un peso, en centavos. */
export interface PrecioMedido {
  sucursal: number | null;
  domicilio: number | null;
}

/** El recargo se redondea de su lado: se acepta un centavo de diferencia. */
const casiIgual = (a: number, b: number): boolean => Math.abs(a - b) <= 1;

/**
 * Qué tarifa le toca a un código postal, por su precio a 5 kg. Si el precio no
 * coincide con ninguna, o coincide con dos, devuelve undefined: ese código no se
 * vende hasta que alguien lo mire. Nunca se elige "la más parecida".
 */
export function reconocerZona(
  medido: PrecioMedido,
  tarifas: Readonly<Record<string, TarifaZona>>,
): Pick<ZonaDeCp, "zonaSucursal" | "zonaDomicilio" | "alejado"> | undefined {
  const { domicilio, sucursal } = medido;
  if (domicilio === null) return undefined;
  const zonas = Object.entries(tarifas).flatMap(([zona, tarifa]) => {
    const precio = leerPropio(tarifa, String(KG_PARA_RECONOCER));
    return precio === undefined ? [] : [{ zona, precio }];
  });

  const deDomicilio = zonas.flatMap(({ zona, precio }) => [
    ...(precio.domicilio === domicilio ? [{ zona, alejado: false }] : []),
    ...(casiIgual(conRecargoAlejado(precio.domicilio), domicilio) ? [{ zona, alejado: true }] : []),
  ]);
  if (deDomicilio.length !== 1) return undefined;

  let zonaSucursal: string | null = null;
  if (sucursal !== null) {
    const deSucursal = zonas.filter(({ precio }) => precio.sucursal === sucursal);
    if (deSucursal.length !== 1) return undefined;
    zonaSucursal = deSucursal[0].zona;
  }
  return { zonaSucursal, zonaDomicilio: deDomicilio[0].zona, alejado: deDomicilio[0].alejado };
}

/**
 * Las tarifas que hay, a partir de los precios a 5 kg de las ciudades de control: una
 * por cada precio a sucursal distinto, de la más barata (A) a la más cara. De cada
 * una devuelve una ciudad que la paga sin recargo, para medirle los otros pesos.
 */
export function descubrirZonas(medidos: Readonly<Record<string, PrecioMedido>>): { zona: string; cp: string }[] {
  const porSucursal = new Map<number, { cp: string; domicilio: number }[]>();
  for (const [cp, { sucursal, domicilio }] of Object.entries(medidos)) {
    if (sucursal === null || domicilio === null) continue;
    porSucursal.set(sucursal, [...(porSucursal.get(sucursal) ?? []), { cp, domicilio }]);
  }
  return [...porSucursal.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, ciudades], i) => {
      // La tarifa base es la que más ciudades pagan; las alejadas son las menos. Si
      // hay empate, la más barata, que es la que no tiene el recargo.
      const veces = (d: number) => ciudades.filter((c) => c.domicilio === d).length;
      const base = [...ciudades].sort((a, b) => veces(b.domicilio) - veces(a.domicilio) || a.domicilio - b.domicilio)[0];
      return { zona: String.fromCharCode(65 + i), cp: base.cp };
    });
}

// --- El freno de una tabla nueva --------------------------------------------------

/**
 * Por qué una tabla nueva NO puede reemplazar a la anterior. Lista vacía: puede.
 * Entra entera o no entra (ADR 021, sección 8).
 */
export function problemasDeTabla(
  nueva: Pick<TablaAndreani, "tarifas" | "controles">,
  anterior: Pick<TablaAndreani, "tarifas" | "controles"> | undefined,
  saltoMaximoPorcentaje: number = SALTO_MAXIMO_PORCENTAJE,
): string[] {
  const problemas: string[] = [];
  const zonas = Object.keys(nueva.tarifas);
  if (zonas.length === 0) problemas.push("no hay ninguna zona");

  for (const zona of zonas) {
    let previo = { sucursal: 0, domicilio: 0 };
    for (const kg of ESCALONES_KG) {
      const precio = leerPropio(nueva.tarifas[zona], String(kg));
      if (
        precio === undefined || precio.sucursal === null ||
        !esCentavos(precio.sucursal) || !esCentavos(precio.domicilio) ||
        precio.sucursal === 0 || precio.domicilio === 0
      ) {
        problemas.push(`falta un precio en la zona ${zona}, ${kg} kg`);
        continue;
      }
      if (precio.sucursal < previo.sucursal || precio.domicilio < previo.domicilio) {
        problemas.push(`en la zona ${zona}, ${kg} kg sale menos que un peso menor`);
      }
      previo = { sucursal: precio.sucursal, domicilio: precio.domicilio };

      const viejo = anterior === undefined ? undefined : leerPropio(anterior.tarifas[zona] ?? {}, String(kg));
      if (viejo === undefined) continue;
      const salto = (antes: number | null, ahora: number) =>
        antes !== null && Math.abs(ahora - antes) * 100 > antes * saltoMaximoPorcentaje;
      if (salto(viejo.sucursal, precio.sucursal) || salto(viejo.domicilio, precio.domicilio)) {
        problemas.push(`en la zona ${zona}, ${kg} kg cambió más de ${saltoMaximoPorcentaje} %`);
      }
    }
  }

  if (anterior !== undefined) {
    if (Object.keys(anterior.tarifas).sort().join() !== [...zonas].sort().join()) {
      problemas.push("cambió la cantidad de zonas");
    }
    for (const [cp, zona] of Object.entries(anterior.controles)) {
      if (leerPropio(nueva.controles, cp) !== zona) problemas.push(`el control ${cp} cambió de zona`);
    }
  }
  return problemas;
}
