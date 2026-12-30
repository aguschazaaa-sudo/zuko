// Actualiza las sucursales y la tabla de precios de Andreani (ADR 021, tercera enmienda del
// 2026-12-30). Corre en Cloud Build, porque Andreani bloquea la red de las functions:
//
//   - sola, cuando alguien cotiza y la tabla tiene más de un día (funciones/comun/disparo.ts);
//   - a mano: bash scripts/envios/actualizar_andreani.sh
//
// Vuelve a medir los precios y, si faltan códigos postales, sigue hasta terminarlos. Si se
// corta, la próxima retoma. No es una function: index.ts no lo exporta.

import {actualizarAndreaniNucleo} from "../funciones/actualizarAndreani.js";
import {actualizarSucursalesNucleo} from "../funciones/actualizarSucursales.js";
import {andreaniReal, pedirSucursales} from "../funciones/comun/andreani.js";
import {firestoreDeProduccion} from "../funciones/comun/base.js";

/** Un tropiezo suelto no tira horas de trabajo. Un bloqueo no se reintenta: queda "pausado". */
const FALLOS_SEGUIDOS = 3;
const ESPERA_MS = 60_000;

async function actualizar(): Promise<void> {
  const db = firestoreDeProduccion();
  // Si falla se avisa y se sigue: la lista de ayer sirve igual, los precios importan más.
  const sucursales = await actualizarSucursalesNucleo(db, {pedir: pedirSucursales, ahoraMs: Date.now()});
  console.log(`Sucursales: ${JSON.stringify(sucursales)}`);

  let forzarPrecios = true;
  let fallos = 0;
  for (;;) {
    const resumen = await actualizarAndreaniNucleo(db, {andreani: andreaniReal, ahoraMs: Date.now, forzarPrecios});
    console.log(`Andreani: ${JSON.stringify(resumen)}`);
    if (resumen.preciosNuevos) forzarPrecios = false;

    if (resumen.estado === "apagado") throw new Error("Andreani no está prendido en config/envios.");
    if (resumen.estado === "pausado") throw new Error("Andreani nos bloqueó: no se le pregunta nada por un día.");
    if (resumen.estado === "fallo") {
      fallos++;
      if (fallos >= FALLOS_SEGUIDOS) throw new Error(`${fallos} fallos seguidos: el motivo está más arriba.`);
      await new Promise((listo) => setTimeout(listo, ESPERA_MS));
      continue;
    }
    fallos = 0;
    if (resumen.cpsAveriguados === 0) break;
  }
  console.log("Listo: precios al día y no faltan códigos postales.");
}

// (functions/ es CommonJS al compilar: sin `await` suelto en el nivel de arriba.)
actualizar().catch((error: unknown) => {
  console.error("No se terminó de actualizar:", error instanceof Error ? error.message : error);
  process.exit(1);
});
