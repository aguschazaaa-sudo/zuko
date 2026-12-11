/**
 * El camino del recorrido del taller (ADR 012): por dónde pasa la cámara. Datos
 * puros: los leen la cámara (useCamara), las estaciones y las huellas.
 *
 * Unidades de pantalla: x en anchos (W) y y en altos (H) de la ventana, desde
 * la esquina de arriba a la izquierda del mundo. Una estación mide una pantalla
 * y su (x, y) es su esquina de arriba a la izquierda; `giro` es el de la cámara
 * que la visita, en grados (la estación se dibuja girada igual, así se lee
 * derecha cuando la cámara llega).
 *
 * Compu y celular tienen caminos distintos; el corte es el del resto del taller.
 * En el celular, el zigzag va corrido a la derecha de lo propuesto (E4 0,6, E5
 * 0,15, E6 0,3): con E5 en x negativa la cámara veía a la izquierda de la
 * plancha, y la plancha arranca en la llegada para que sus reglas queden donde
 * están en la mesa usada. Medido con un script descartable a 375 × 812, 360 ×
 * 640, 390 × 844 y 414 × 896: la cámara nunca sale de la plancha.
 */

export const CORTE_CELU = '(max-width: 760px)';

export type Modo = 'compu' | 'celu';

/** Dónde está la cámara: (x, y) de la esquina de la pantalla y su giro. */
type Camara = { x: number; y: number; giro: number };

/** La pieza que asoma hacia la estación anterior: su esquina y su giro, en la estación. */
type Asoma = { x: number; y: number; giro: number };

export type Estacion = {
  id: string;
  /** Su título: el h2 de la estación (estaciones/), o el nombre de la llegada. */
  nombre: string;
  /**
   * Cómo llega la cámara desde la anterior. `recto`: sólo vertical, sin zoom y
   * al mismo ritmo que el dedo (parece scroll normal). `vuelo`: gira, se aleja
   * y vuelve a 1 al llegar.
   */
  llegada: 'recto' | 'vuelo';
  camara: Record<Modo, Camara>;
  asoma?: Record<Modo, Asoma>;
};

export const estaciones: Estacion[] = [
  {
    id: 'llegada',
    nombre: 'La mesa del taller',
    llegada: 'recto',
    camara: { compu: { x: 0, y: 0, giro: 0 }, celu: { x: 0, y: 0, giro: 0 } },
  },
  {
    id: 'que-se-imprime',
    nombre: '¿Qué se puede imprimir?',
    llegada: 'recto',
    camara: { compu: { x: 0, y: 1.1, giro: 0 }, celu: { x: 0, y: 1.05, giro: 0 } },
    // En el celular asoma por la franja de abajo de la llegada, entre la hoja y
    // las huellas (tarea 2: medido, 63 a 81 px a la vista).
    asoma: { compu: { x: 0.44, y: -0.18, giro: 3 }, celu: { x: 0.14, y: -0.155, giro: 3 } },
  },
  {
    id: 'existe-o-se-disena',
    nombre: '¿Ya existe o hay que diseñarlo?',
    llegada: 'recto',
    camara: { compu: { x: 0, y: 2.2, giro: 0 }, celu: { x: 0, y: 2.1, giro: 0 } },
    asoma: { compu: { x: 0.12, y: -0.18, giro: -4 }, celu: { x: 0.55, y: -0.15, giro: 3 } },
  },
  {
    id: 'como-pedir',
    nombre: 'Cómo pedir',
    llegada: 'vuelo',
    camara: { compu: { x: 1.25, y: 2.6, giro: -8 }, celu: { x: 0.6, y: 3.2, giro: 6 } },
    asoma: { compu: { x: -0.3, y: 0.05, giro: 5 }, celu: { x: 0, y: -0.2, giro: -3 } },
  },
  {
    // La sorpresa: se scrollea hacia abajo y la cámara sube.
    id: 'aclaraciones',
    nombre: 'Aclaraciones',
    llegada: 'vuelo',
    camara: { compu: { x: 2.4, y: 2.0, giro: 6 }, celu: { x: 0.15, y: 4.3, giro: -5 } },
    asoma: { compu: { x: -0.27, y: 0.68, giro: -6 }, celu: { x: 0.4, y: -0.2, giro: 4 } },
  },
  {
    id: 'pedi-tu-diseno',
    nombre: 'Pedí tu diseño',
    llegada: 'vuelo',
    camara: { compu: { x: 2.6, y: 3.3, giro: 0 }, celu: { x: 0.3, y: 5.4, giro: 0 } },
    asoma: { compu: { x: 0.5, y: -0.4, giro: 4 }, celu: { x: 0.1, y: -0.2, giro: -3 } },
  },
];

/** El zoom más lejano de un vuelo, a mitad de camino. Nunca más de 1. */
export const zoomMinimo: Record<Modo, number> = { compu: 0.82, celu: 0.92 };

/** Cuánto se scrollea por vuelo, en altos de pantalla. Los tramos rectos van 1 a 1. */
export const scrollPorVuelo: Record<Modo, number> = { compu: 1, celu: 0.9 };

/**
 * Cuánto mide la plancha, en pantallas: arranca en la esquina de la llegada y
 * pasa la última estación por un margen que cubre lo que la cámara ve cuando se
 * aleja y gira (medido: sobra al menos media pantalla).
 */
export function tamanoDelMundo(modo: Modo) {
  const margen = 0.7;
  const camaras = estaciones.map((e) => e.camara[modo]);
  return {
    ancho: Math.max(...camaras.map((c) => c.x)) + 1 + margen,
    alto: Math.max(...camaras.map((c) => c.y)) + 1 + margen,
  };
}

/** Un rastro de huellas de una estación a la próxima, en unidades del mundo. */
type Rastro = { desde: [number, number]; hacia: [number, number]; copias: number };

/**
 * Un rastro por tramo (huella = avanzar): sale del borde de una estación y va
 * hacia la próxima. `copias`: cuántas veces va el rastro de `@/marca` (5
 * huellas cada una), medido a 1440 × 900 y 375 × 812. Los objetos de las
 * estaciones las pisan (van encima). En la E3 el camino se abre en dos: dos
 * rastros cortos más, uno hacia cada hoja ("Ya existe" y "Lo diseñamos").
 */
export const rastros: Record<Modo, Rastro>[] = [
  {
    // Sale de al lado de Zúko, en la llegada, y se va por el borde de abajo. En
    // el celular sale de sus patas y se mete debajo de la hoja de la E2: se ven
    // 3 o 4 pisadas (tarea 2, medido a 375 × 812, 390 × 844 y 360 × 640).
    compu: { desde: [0.74, 0.93], hacia: [0.7, 1.45], copias: 3 },
    celu: { desde: [0.82, 0.885], hacia: [0.45, 1.3], copias: 3 },
  },
  {
    compu: { desde: [0.6, 1.85], hacia: [0.55, 2.55], copias: 4 },
    celu: { desde: [0.55, 1.68], hacia: [0.5, 2.48], copias: 5 },
  },
  // La bifurcación de la E3 (tarea 3): donde llega el rastro de arriba, una rama
  // va a la hoja de la izquierda y otra a la de la derecha, y se meten debajo.
  // En unidades del mundo: la E3 está en (0, 2,2) en la compu y (0, 2,1) en el
  // celular, sin giro. Calculado, no medido en pantalla.
  {
    compu: { desde: [0.53, 2.57], hacia: [0.42, 2.7], copias: 1 },
    celu: { desde: [0.47, 2.45], hacia: [0.3, 2.52], copias: 1 },
  },
  {
    compu: { desde: [0.57, 2.57], hacia: [0.6, 2.7], copias: 1 },
    celu: { desde: [0.53, 2.45], hacia: [0.7, 2.52], copias: 1 },
  },
  {
    compu: { desde: [0.75, 2.75], hacia: [1.45, 3.0], copias: 6 },
    celu: { desde: [0.55, 2.72], hacia: [1.0, 3.5], copias: 5 },
  },
  {
    compu: { desde: [2.0, 2.95], hacia: [2.6, 2.6], copias: 5 },
    celu: { desde: [1.05, 3.85], hacia: [0.7, 4.65], copias: 5 },
  },
  {
    compu: { desde: [2.95, 2.75], hacia: [3.05, 3.55], copias: 4 },
    celu: { desde: [0.7, 4.95], hacia: [0.8, 5.75], copias: 5 },
  },
];
