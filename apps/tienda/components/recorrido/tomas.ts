/**
 * Las cuentas del camino (camino.ts): las tomas en el mundo, cuánto se
 * scrollea por tramo y cuánto mide la plancha. Datos puros: los leen la cámara
 * (useCamara), el foco del teclado (useFocoALaVista) y el recorrido.
 */
import { estaciones, type Formato, type Llegada } from './camino';

/** Una toma en el mundo: el centro de la pantalla, el giro de la cámara y su estación. */
export type TomaDelMundo = { estacion: number; x: number; y: number; giro: number; llegada: Llegada };

/** Las tomas de todo el recorrido, en orden, en coordenadas del mundo. */
export function tomasDelMundo(formato: Formato): TomaDelMundo[] {
  return estaciones.flatMap((estacion, i) => {
    const { lugar, tomas } = estacion.plano[formato];
    return tomas.map((toma) => {
      // Estación girada: su única toma está en su centro (camino.ts).
      const centrada = lugar.giro === 0 || (toma.x === lugar.ancho / 2 && toma.y === lugar.alto / 2);
      if (!centrada) throw new Error(`camino: la estación ${estacion.id} está girada y tiene una toma fuera de su centro`);
      return { estacion: i, x: lugar.x + toma.x, y: lugar.y + toma.y, giro: lugar.giro + toma.giro, llegada: toma.llegada };
    });
  });
}

/** El zoom más lejano de un vuelo, a mitad de camino. Nunca más de 1. */
export const zoomMinimo: Record<Formato, number> = { apaisada: 0.82, vertical: 0.92 };

/** Cuánto se scrollea por vuelo, en altos de pantalla. Los tramos rectos van 1 a 1. */
export const scrollPorVuelo: Record<Formato, number> = { apaisada: 1, vertical: 0.8 };

/** Cuánto se scrollea por paneo, en altos de pantalla (sólo hay en vertical). */
export const scrollPorPaneo = 0.6;

/**
 * Los imanes (enmienda del ADR 012): uno en cada toma. Al soltar a menos de
 * `radio` (del alto de la pantalla) de una toma, la cámara llega a ella en
 * `duracion` segundos; más lejos, queda donde soltaste. `espera`: cuántos ms
 * sin gestos antes de decidir (deja terminar la inercia del dedo).
 */
export const iman = { radio: '25%', duracion: 0.6, espera: 350 } as const;

/**
 * Cuánto mide la plancha, en pantallas: arranca en la esquina de la llegada
 * (sus reglas empiezan ahí) y pasa la última caja por un margen que cubre lo
 * que la cámara ve cuando se aleja y gira (en vertical, más: la cámara llega a
 * girar un cuarto de vuelta).
 */
export function tamanoDelMundo(formato: Formato) {
  const margen = formato === 'apaisada' ? 0.7 : 1;
  const lugares = estaciones.map((e) => e.plano[formato].lugar);
  return {
    ancho: Math.max(...lugares.map((l) => l.x + l.ancho)) + margen,
    alto: Math.max(...lugares.map((l) => l.y + l.alto)) + margen,
  };
}
