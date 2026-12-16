// guardarProducto (tarea 5.2; spec `catalogo-y-stock`; ADR 011, secciones 1 y 2).
//
// Sólo un admin. Crea un producto (sin `productoId`) o edita uno (con
// `productoId`). La regla de oro: NUNCA escribe `stock`.
//  - El esquema de entrada no tiene `stock` y es estricto: uno que llegue se rechaza.
//  - Una variante nueva nace con stock 0.
//  - Una variante que ya existe conserva el stock que tiene AHORA, leído adentro
//    de la misma transacción que escribe: si `crearPedido` aparta una unidad entre
//    medio, o Firestore le avisa a esta transacción que reintente, o la reserva
//    ya se ve. Una lectura de afuera pisaría la reserva (spec: "Editar un producto
//    mientras alguien compra").
//
// Nada se borra (spec: "Productos y variantes se apagan, no se borran"): si la
// entrada omite una variante que existe, se rechaza. Se apaga con `activa: false`.
//
// Una caja guarda en `productos/{id}` las versiones sin lo secreto, y en
// `productos/{id}/privado/versiones` el nombre y la foto de cada secreta
// (`separarVersiones`, del dominio).
//
// TODO(dato): el slug no se chequea contra otros productos: no hay una regla del
// negocio escrita para eso.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import {
  producto as esquemaProducto,
  productoEntrada,
  respuestaGuardarProducto,
  type RespuestaGuardarProducto,
  type Variante,
} from "../contratos/index.js";
import {ErrorDeDominio, esIdReservado, leerPropio, separarVersiones} from "../dominio/index.js";
import {REGION, aErrorDeLlamada, contextoDe, exigirAdmin} from "./comun/llamada.js";
import type {Contexto} from "./comun/llamada.js";
import {firestoreDeProduccion, sinIndefinidos} from "./comun/fase5-ayudas.js";

/** El producto es un punto caliente (crearPedido también lo toca): más reintentos que los 5 de siempre. */
const INTENTOS_DE_TRANSACCION = 10;

export interface OpcionesGuardarProducto {
  /** La hora, en milisegundos. Sólo los tests la fijan. */
  ahoraMs?: () => number;
}

export async function guardarProductoNucleo(
  db: Firestore,
  ctx: Contexto,
  datos: unknown,
  opciones: OpcionesGuardarProducto = {},
): Promise<RespuestaGuardarProducto> {
  // Primero quién es, después qué manda: a quien no es admin no se le dice nada de la forma.
  await exigirAdmin(db, ctx);

  const analisis = productoEntrada.safeParse(datos);
  if (!analisis.success) {
    throw new HttpsError("invalid-argument", "El producto no es válido.", {
      motivos: analisis.error.issues.map((problema) => ({
        ruta: problema.path.map(String).join("."),
        mensaje: problema.message,
      })),
    });
  }
  const entrada = analisis.data;

  // Firestore no deja ids `__x__` ni como documento ni como clave de un mapa.
  if (entrada.productoId !== undefined && esIdReservado(entrada.productoId)) {
    throw new ErrorDeDominio("id_reservado", `El id de producto ${entrada.productoId} está reservado por Firestore`);
  }
  for (const varianteId of Object.keys(entrada.variantes)) {
    if (esIdReservado(varianteId)) {
      throw new ErrorDeDominio("id_reservado", `El id de variante ${varianteId} está reservado por Firestore`);
    }
  }
  // Si es una caja: valida ids y chances, y separa lo público de lo secreto.
  const versiones = entrada.tipo === "caja" ? separarVersiones(entrada.versiones) : undefined;

  const ref =
    entrada.productoId === undefined ? db.collection("productos").doc() : db.collection("productos").doc(entrada.productoId);

  await db.runTransaction(async (tx) => {
    const ahora = Timestamp.fromMillis((opciones.ahoraMs ?? Date.now)());

    // La lectura que decide el stock: acá adentro, no antes.
    const actual = await tx.get(ref);
    let stockActual: Record<string, number> = {};
    let creadoEn = ahora;

    if (entrada.productoId !== undefined && !actual.exists) {
      throw new ErrorDeDominio("producto_inexistente", `No existe el producto ${entrada.productoId}`);
    }

    if (actual.exists) {
      const existente = esquemaProducto.safeParse(actual.data());
      if (!existente.success) {
        throw new HttpsError("failed-precondition", "El producto guardado está mal cargado.");
      }
      if (existente.data.tipo !== entrada.tipo) {
        throw new HttpsError("failed-precondition", "Un producto no cambia de tipo: creá otro.", {
          codigo: "tipo_inmutable",
        });
      }
      // Nada se borra: una variante que existe y no viene, se rechaza (se apaga con `activa`).
      for (const varianteId of Object.keys(existente.data.variantes)) {
        if (leerPropio(entrada.variantes, varianteId) === undefined) {
          throw new HttpsError(
            "failed-precondition",
            `La variante ${varianteId} no se borra: apagala con activa en false.`,
            {codigo: "variante_no_se_borra"},
          );
        }
      }
      stockActual = Object.create(null);
      for (const [varianteId, variante] of Object.entries(existente.data.variantes)) {
        stockActual[varianteId] = variante.stock;
      }
      creadoEn = actual.get("creadoEn") instanceof Timestamp ? (actual.get("creadoEn") as Timestamp) : ahora;
    }

    const variantes: Record<string, Variante> = {};
    for (const [varianteId, variante] of Object.entries(entrada.variantes)) {
      variantes[varianteId] = {...variante, stock: leerPropio(stockActual, varianteId) ?? 0};
    }

    const documento = sinIndefinidos({
      tipo: entrada.tipo,
      nombre: entrada.nombre,
      slug: entrada.slug,
      descripcion: entrada.descripcion,
      coleccion: entrada.coleccion,
      activo: entrada.activo,
      limitada: entrada.limitada,
      fotos: entrada.fotos,
      variantes,
      versiones: versiones?.publicas,
      creadoEn,
      actualizadoEn: ahora,
    });
    // El documento tiene que cumplir el contrato ANTES de escribirse.
    const valido = esquemaProducto.safeParse(documento);
    if (!valido.success) {
      throw new HttpsError("invalid-argument", "El producto no cumple el contrato.");
    }

    // Escrituras, después de todas las lecturas.
    tx.set(ref, documento);
    if (versiones !== undefined) {
      tx.set(ref.collection("privado").doc("versiones"), versiones.privadas);
    }
  }, {maxAttempts: INTENTOS_DE_TRANSACCION});

  return respuestaGuardarProducto.parse({productoId: ref.id});
}

/** La function que llama la gestión. Sólo admin. */
export const guardarProducto = onCall({region: REGION}, async (req) => {
  try {
    return await guardarProductoNucleo(firestoreDeProduccion(), contextoDe(req), req.data);
  } catch (error) {
    throw aErrorDeLlamada(error);
  }
});
