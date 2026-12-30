// actualizarSucursales (ADR 021, tercera enmienda del 2026-12-30): baja la lista pública de
// sucursales de Andreani y guarda las que se ofrecen para retirar. Una consulta y una
// escritura. La corre src/envios/cli.ts, junto con los precios.
//
// Si Andreani no contesta, o la lista vino rara, la guardada queda como está.

import {Timestamp} from "firebase-admin/firestore";
import type {Firestore} from "firebase-admin/firestore";
import {leerSucursales} from "../dominio/index.js";
import type {pedirSucursales} from "./comun/andreani.js";

export async function actualizarSucursalesNucleo(
  db: Firestore,
  {pedir, ahoraMs}: {pedir: typeof pedirSucursales; ahoraMs: number},
): Promise<{estado: "bien"; cantidad: number} | {estado: "fallo"; motivo: string}> {
  const respuesta = await pedir();
  if (respuesta.tipo === "bloqueado") return {estado: "fallo", motivo: `Andreani nos frenó (HTTP ${respuesta.estado})`};
  if (respuesta.tipo === "fallo") return {estado: "fallo", motivo: respuesta.detalle};
  const leidas = leerSucursales(respuesta.cuerpo);
  if (leidas === undefined) return {estado: "fallo", motivo: "la lista de sucursales vino con otra forma, o casi vacía"};
  await db.collection("envios").doc("sucursales").set({...leidas, medidoEn: Timestamp.fromMillis(ahoraMs)});
  return {estado: "bien", cantidad: leidas.lista.length};
}
