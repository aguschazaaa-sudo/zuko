import type { Formato } from './camino';

/**
 * Un rastro de huellas: sale de `desde` y va hacia `hacia`, en unidades del
 * mundo (camino.ts). `copias`: cuántas veces va el rastro de `@/marca` (5
 * huellas cada una). En vertical el rastro se corta justo en `hacia`
 * (Huellas.module.css), así `copias` alcanza para la pantalla más ancha (una
 * tablet parada) y en el celular no se pasa.
 */
type Rastro = { desde: [number, number]; hacia: [number, number]; copias: number };

/**
 * Los rastros de cada formato (huella = avanzar), los dibuja Huellas. Los de la
 * compu son los del ADR 012, medidos a 1440 × 900: salen del borde de una
 * estación y van a la próxima, y en la E3 el camino se abre en dos (uno hacia
 * cada hoja). Los de vertical (ADR 013) siguen las tomas de camino.ts. Los
 * objetos de las estaciones los pisan (van encima).
 */
export const rastros: Record<Formato, Rastro[]> = {
  apaisada: [
    // Sale de al lado de Zúko, en la llegada, y se va por el borde de abajo.
    { desde: [0.74, 0.93], hacia: [0.7, 1.45], copias: 3 },
    { desde: [0.6, 1.85], hacia: [0.55, 2.55], copias: 4 },
    // La bifurcación de la E3: una rama a cada hoja, y se meten debajo.
    { desde: [0.53, 2.57], hacia: [0.42, 2.7], copias: 1 },
    { desde: [0.57, 2.57], hacia: [0.6, 2.7], copias: 1 },
    { desde: [0.75, 2.75], hacia: [1.45, 3.0], copias: 6 },
    { desde: [2.0, 2.95], hacia: [2.6, 2.6], copias: 5 },
    { desde: [2.95, 2.75], hacia: [3.05, 3.55], copias: 4 },
  ],
  vertical: [
    // De las patas de Zúko, en la llegada, a la fila de la E2 (pasa debajo
    // de su hoja que asoma).
    { desde: [0.82, 0.885], hacia: [0.45, 1.3], copias: 4 },
    // A lo largo de la fila de cosas impresas, por abajo: acompaña el paneo.
    { desde: [0.62, 1.97], hacia: [2.62, 1.93], copias: 14 },
    // De la punta de la fila al título de la E3, donde el camino se abre.
    { desde: [2.66, 1.96], hacia: [2.5, 2.98], copias: 8 },
    { desde: [2.47, 3.0], hacia: [2.0, 3.3], copias: 5 },
    { desde: [2.55, 3.0], hacia: [2.95, 3.32], copias: 5 },
    // De "Lo diseñamos" al primer paso de "Cómo pedir".
    { desde: [2.95, 3.97], hacia: [3.65, 4.62], copias: 7 },
    // Del último paso al plano.
    { desde: [0.55, 5.12], hacia: [0.67, 5.78], copias: 6 },
    // Del plano a la hoja de especificaciones (la cámara gira en el camino).
    { desde: [1.1, 6.28], hacia: [1.5, 6.25], copias: 4 },
    // De la hoja de especificaciones al cierre.
    { desde: [2.35, 6.32], hacia: [2.85, 6.95], copias: 7 },
  ],
};
