// `verSeguimiento` (tarea 8.1; spec `seguimiento-y-arrepentimiento`).
//
// Callable SIN login: quien compró llega con el link `/seguimiento/{token}` y nada
// más. Es lo único que saca datos de un pedido hacia un navegador anónimo, así que:
//
//  1. La respuesta se arma CAMPO POR CAMPO (lista blanca), nunca con un spread del
//     pedido. Aunque mañana el pedido sume un campo, no sale solo.
//  2. Antes de devolverla se valida con el esquema ESTRICTO del contrato
//     (`respuestaSeguimiento`). Si no valida, es un error interno logueado, no una fuga:
//     se prefiere no mostrar nada a mostrar de más.
//  3. Un token inexistente y uno con un carácter cambiado dan EXACTAMENTE
//     `{ encontrado: false }`: no se puede averiguar si un pedido existe.
//
// App Check: exigido (`enforceAppCheck: true`), igual que crearPedido. La spec sólo lo
// pide para crearPedido, pero ésta es pública y sin cuenta, y es la que un script
// podría golpear para adivinar tokens. La página de seguimiento es de la tienda, que
// ya manda App Check. Sin App Check no se llega ni a la function.

import type {Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {logger} from "firebase-functions/logger";
import {
  respuestaSeguimiento,
  solicitudSeguimiento,
  type Instante,
  type LineaPedido,
  type Pedido,
  type RespuestaSeguimiento,
  type SolicitudSeguimiento,
} from "../contratos/index.js";
import {aErrorDeLlamada, contextoDe, REGION, type Contexto} from "./comun/llamada.js";
import {buscarPedidoPorToken, dbPerezosa} from "./comun/seguimiento-busqueda.js";

/** Un instante de Firestore a texto ISO: las fechas de una llamada viajan como texto. */
function aIso(instante: Instante | undefined | null): string | undefined {
  if (instante === undefined || instante === null) return undefined;
  return new Date(instante.toMillis()).toISOString();
}

/** Sólo lo que deja la lista blanca de una línea: sin precio, sin ids, sin atributos. */
function lineaVisible(linea: LineaPedido) {
  return {
    nombre: linea.nombre,
    tipo: linea.tipo,
    cantidad: linea.cantidad,
    deStock: linea.deStock,
    aImprimir: linea.aImprimir,
  };
}

/**
 * El pedido tal como lo ve quien compró. Cada campo se nombra acá, a mano: si no
 * está en esta función, no sale. (`comprador`, `envio.direccion`, `seguimientoHash`...
 * no aparecen en ninguna línea de abajo, y tienen que seguir sin aparecer.)
 */
function vistaDelPedido(pedido: Pedido) {
  return sinIndefinidos({
    numero: pedido.numero,
    estado: pedido.estado,
    lineas: pedido.lineas.map(lineaVisible),
    fechas: sinIndefinidos({
      creadoEn: aIso(pedido.creadoEn),
      entregadoEn: aIso(pedido.entregadoEn),
      arrepentimientoSolicitadoEn: aIso(pedido.arrepentimiento?.solicitadoEn),
    }),
    fechaPrometida: aIso(pedido.fechaPrometida),
    codigoCorreo: pedido.envio?.despacho?.seguimiento,
  });
}

/** Saca las claves sin valor: lo opcional que no hay no viaja ni como `undefined`. Sólo toca lo que armamos arriba. */
function sinIndefinidos<T extends Record<string, unknown>>(objeto: T): T {
  return Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== undefined)) as T;
}

/**
 * El núcleo. `ctx` no se usa a propósito: no hay login ni rol, y el App Check ya lo
 * exigió la envoltura. Se recibe igual para tener la misma forma que las demás functions.
 */
export async function verSeguimientoNucleo(
  db: Firestore,
  _ctx: Contexto,
  datos: SolicitudSeguimiento,
): Promise<RespuestaSeguimiento> {
  const ref = await buscarPedidoPorToken(db, datos.token);
  if (ref === null) return {encontrado: false};

  const documento = await ref.get();
  if (!documento.exists) return {encontrado: false}; // se borró entre la consulta y la lectura

  const pedido = documento.data() as Pedido;
  const candidata = {encontrado: true, pedido: vistaDelPedido(pedido)};

  const validada = respuestaSeguimiento.safeParse(candidata);
  if (!validada.success) {
    // Se loguea DÓNDE falló, nunca los valores: un pedido tiene datos personales.
    logger.error("seguimiento: la respuesta no cumple el contrato", {
      problemas: validada.error.issues.map((problema) => ({
        camino: problema.path.join("."),
        codigo: problema.code,
      })),
    });
    throw new HttpsError("internal", "Algo salió mal.");
  }
  return validada.data;
}

export const verSeguimiento = onCall({region: REGION, enforceAppCheck: true}, async (req) => {
  const entrada = solicitudSeguimiento.safeParse(req.data);
  if (!entrada.success) {
    throw new HttpsError("invalid-argument", "El link de seguimiento no es válido.");
  }
  try {
    return await verSeguimientoNucleo(dbPerezosa(), contextoDe(req), entrada.data);
  } catch (error) {
    if (!(error instanceof HttpsError)) {
      // Sólo el tipo: el mensaje de un error de datos podría traer un valor del pedido.
      logger.error("seguimiento: error no controlado", {tipo: error instanceof Error ? error.name : typeof error});
    }
    throw aErrorDeLlamada(error);
  }
});
