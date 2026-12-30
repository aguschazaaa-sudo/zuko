// cotizarEnvio (ADR 021, sección 5): cuánto sale mandar esto a ese código postal, ANTES
// de comprar: a domicilio y en las sucursales más cercanas. Le pregunta a Andreani en el
// momento (comun/en-vivo.ts, unos 8 segundos) y, si no contesta, usa la tabla. Sólo muestra:
// `crearPedido` cobra con la tabla, y por eso, si tiene más de un día, se dispara su
// actualización (comun/disparo.ts).
//
// Que no haya precio no es un error de la llamada: devuelve cero opciones y el motivo.

import type {Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {
  producto as esquemaProducto,
  respuestaCotizarEnvio,
  solicitudCotizarEnvio,
  type RespuestaCotizarEnvio,
} from "../contratos/index.js";
import {ErrorDeDominio, esIdReservado, leerPropio, type ItemACotizar} from "../dominio/index.js";
import {cotizarOpciones} from "./comun/cotizador-andreani.js";
import {dispararSiEsVieja, lanzarActualizacion} from "./comun/disparo.js";
import {preguntarEnVivo, type Pregunta, type RespuestaEnVivo} from "./comun/en-vivo.js";
import {firestoreDeProduccion} from "./comun/fase5-ayudas.js";
import {REGION, aErrorDeLlamada, contextoDe, exigirAppCheck} from "./comun/llamada.js";
import type {Contexto} from "./comun/llamada.js";

/** Sin ninguna, cotiza con la tabla y nada más. */
export interface OpcionesCotizarEnvio {
  /** Le consulta a Andreani en el momento. */
  preguntar?: (pregunta: Pregunta) => Promise<RespuestaEnVivo | undefined>;
  /** Qué hacer con la edad de la tabla. En producción, dispara la actualización. */
  alCotizar?: (medidoEnMs: number) => Promise<unknown>;
}

export async function cotizarEnvioNucleo(
  db: Firestore,
  ctx: Contexto,
  datos: unknown,
  {preguntar = async () => undefined, alCotizar = async () => undefined}: OpcionesCotizarEnvio = {},
): Promise<RespuestaCotizarEnvio> {
  exigirAppCheck(ctx);
  const analisis = solicitudCotizarEnvio.safeParse(datos);
  if (!analisis.success) {
    throw new HttpsError("invalid-argument", "No se puede cotizar eso.");
  }
  const {lineas, cp} = analisis.data;

  const ids = [...new Set(lineas.map((linea) => linea.productoId))];
  if (ids.some(esIdReservado)) throw new ErrorDeDominio("producto_inexistente", "Ese producto no existe.");
  const snaps = await db.getAll(...ids.map((id) => db.collection("productos").doc(id)));
  const productos = new Map(snaps.map((snap) => [snap.id, esquemaProducto.safeParse(snap.data())]));

  const items = lineas.map(({productoId, varianteId, cantidad}): ItemACotizar => {
    const leido = productos.get(productoId);
    const variante = leido?.success ? leerPropio(leido.data.variantes, varianteId) : undefined;
    if (variante === undefined) throw new ErrorDeDominio("producto_inexistente", "Ese producto no existe.");
    return {productoId, varianteId, cantidad, pesoGramos: variante.pesoGramos, medidasMm: variante.medidasMm};
  });

  const resultado = await cotizarOpciones(db, cp, items, preguntar);
  if (resultado.tipo === "error") {
    return respuestaCotizarEnvio.parse({opciones: [], motivo: resultado.mensaje});
  }
  await alCotizar(resultado.medidoEnMs);
  return respuestaCotizarEnvio.parse({
    opciones: resultado.opciones,
    preciosDel: new Date(resultado.enVivo ? Date.now() : resultado.medidoEnMs).toISOString(),
  });
}

/** La function que llama la tienda. Con App Check. */
export const cotizarEnvio = onCall({region: REGION, enforceAppCheck: true}, async (req) => {
  try {
    const db = firestoreDeProduccion();
    return await cotizarEnvioNucleo(db, contextoDe(req), req.data, {
      preguntar: (pregunta) => preguntarEnVivo(db, pregunta),
      alCotizar: (medidoEnMs) => dispararSiEsVieja(db, medidoEnMs, {ahoraMs: Date.now(), lanzar: lanzarActualizacion}),
    });
  } catch (error) {
    throw aErrorDeLlamada(error);
  }
});
