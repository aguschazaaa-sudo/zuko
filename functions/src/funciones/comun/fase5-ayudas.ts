// Ayudas chicas de las tres functions que mueven catálogo y stock (crearPedido,
// guardarProducto, ajustarStock). Viven acá, y no en `llamada.ts`, para no tocar
// lo de otra fase.

import {getApps, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";

/**
 * El Firestore real, para las envolturas `onCall`. El `initializeApp()` es
 * perezoso: sólo corre si nadie lo hizo antes (otra function del mismo proceso,
 * o un test que arma su propia app).
 */
export function firestoreDeProduccion(): Firestore {
  if (getApps().length === 0) {
    initializeApp();
  }
  return getFirestore();
}

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  if (typeof valor !== "object" || valor === null) return false;
  const proto = Object.getPrototypeOf(valor);
  return proto === Object.prototype || proto === null;
}

/**
 * Saca las claves con valor `undefined`, a cualquier profundidad. Firestore
 * rechaza un documento con un `undefined` adentro, y los esquemas del contrato
 * dejan campos opcionales: los documentos se arman con las claves que existen.
 * Los `Timestamp` y demás clases se dejan como están.
 */
export function sinIndefinidos<T>(valor: T): T {
  if (Array.isArray(valor)) {
    return valor.map((elemento) => sinIndefinidos(elemento)) as unknown as T;
  }
  if (esObjetoPlano(valor)) {
    const limpio: Record<string, unknown> = {};
    for (const [clave, contenido] of Object.entries(valor)) {
      if (contenido !== undefined) {
        limpio[clave] = sinIndefinidos(contenido);
      }
    }
    return limpio as T;
  }
  return valor;
}
