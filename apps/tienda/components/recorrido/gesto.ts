/**
 * El gesto en dos ejes (ADR 012, enmienda del 2026-12-11): cuánto scroll vale
 * un deslizamiento, para que en el recorrido funcione tanto deslizar para
 * abajo como deslizar hacia donde va la cámara. Cuentas puras: las usa la
 * cámara (useCamara) y las aplica Lenis (useGestoEImanes).
 *
 * - Si el gesto es más vertical que horizontal, vale lo que vale hoy: el
 *   scroll de siempre.
 * - Si es más horizontal, se proyecta sobre la dirección en que la cámara se
 *   mueve EN PANTALLA en el tramo de ahora (con su giro). Deslizar como un
 *   carrusel hacia donde va la cámara avanza; al revés, retrocede. En un tramo
 *   que baja derecho, un gesto horizontal no hace nada.
 * - Quieta en una toma, el gesto se compara con el tramo que sigue (avanzar) y
 *   con el anterior (volver).
 * - La escala hace que la mesa siga al dedo: los píxeles de scroll que pide el
 *   tramo por cada píxel que la cámara recorre en pantalla.
 *
 * Los deltas son los de Lenis: el opuesto del movimiento del dedo, o sea el
 * movimiento que se le pide a la cámara (dedo hacia arriba → deltaY > 0).
 */

/** Una toma, con su tiempo en la línea de tiempo de la cámara (en pantallas). */
export type Parada = { t: number; x: number; y: number; giro: number };

/** Lo que la cámara sabe en el momento del gesto. */
export type Momento = {
  /** El tiempo de la línea de tiempo en que está la cámara. */
  t: number;
  /** El giro de la cámara ahora, en grados. */
  giro: number;
  /** El tamaño del marco, en px. */
  W: number;
  H: number;
  /** Píxeles de scroll por unidad de tiempo de la línea de tiempo. */
  scrollPorTiempo: number;
};

/** Qué tan horizontal tiene que ser un tramo para aceptar gestos horizontales. */
const HORIZONTAL_MINIMO = 0.5;

/** Cuánto se considera "quieta en la toma", en unidades de tiempo (pantallas). */
const QUIETA = 0.02;

/**
 * El scroll que pide el gesto sobre el tramo `a → a+1`, visto con la cámara
 * girada `giro` grados. null si el tramo no acepta gestos horizontales.
 */
function sobreTramo(dx: number, dy: number, paradas: Parada[], a: number, giro: number, m: Momento): number | null {
  const desde = paradas[a];
  const hasta = paradas[a + 1];
  // El tramo en el mundo, en px, y después en pantalla: el mundo se pinta con
  // rotate(-giro) (useCamara), y la cámara se mueve en pantalla igual que su
  // punto en el mundo.
  const wx = (hasta.x - desde.x) * m.W;
  const wy = (hasta.y - desde.y) * m.H;
  const fi = (-giro * Math.PI) / 180;
  const sx = wx * Math.cos(fi) - wy * Math.sin(fi);
  const sy = wx * Math.sin(fi) + wy * Math.cos(fi);
  const largo = Math.hypot(sx, sy);
  if (largo === 0 || Math.abs(sx / largo) < HORIZONTAL_MINIMO) return null;
  const escala = ((hasta.t - desde.t) * m.scrollPorTiempo) / largo;
  return ((dx * sx + dy * sy) / largo) * escala;
}

/**
 * El delta de scroll vertical que vale el gesto `(dx, dy)`, o null si no hay
 * que tocarlo (es más vertical que horizontal, o no hay camino).
 */
export function scrollDelGesto(dx: number, dy: number, paradas: Parada[], m: Momento): number | null {
  if (Math.abs(dy) >= Math.abs(dx) || paradas.length < 2) return null;

  // La última parada que ya pasó.
  let i = 0;
  while (i < paradas.length - 1 && paradas[i + 1].t <= m.t) i++;
  // Quieta en una toma: la de atrás o la de adelante, si está a un pelo.
  let quieta: number | null = null;
  if (m.t - paradas[i].t < QUIETA) quieta = i;
  else if (i < paradas.length - 1 && paradas[i + 1].t - m.t < QUIETA) quieta = i + 1;

  if (quieta === null) return sobreTramo(dx, dy, paradas, i, m.giro, m) ?? 0;

  const giro = paradas[quieta].giro;
  const avanzar = quieta < paradas.length - 1 ? sobreTramo(dx, dy, paradas, quieta, giro, m) : null;
  if (avanzar !== null && avanzar > 0) return avanzar;
  const volver = quieta > 0 ? sobreTramo(dx, dy, paradas, quieta - 1, giro, m) : null;
  if (volver !== null && volver < 0) return volver;
  return 0;
}
