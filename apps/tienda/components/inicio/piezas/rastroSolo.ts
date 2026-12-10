/**
 * El rastro sin puntero (modo celular): por dónde camina Zúko solo en la mitad de
 * la tienda, y dónde caen las gotas en la mitad de a pedido. Todo en fracciones de
 * la puerta (0 a 1), elegido mirando el layout de `Escenario` y `HeroInicio`:
 * los caminos y las gotas pasan por donde no hay texto (igual van detrás, y la
 * vitrina, el plano y Zúko los tapan si se cruzan).
 */

type Pisada ={ x: number; y: number; angulo: number };

type Punto = readonly [number, number];
type Curva = readonly [Punto, Punto, Punto];
type Forma = 'ancho' | 'angosto';

/**
 * Una curva por layout (inicio, control y fin).
 * - ancho: arranca debajo de Zúko, junto al corte, y baja hacia la vitrina, como
 *   si Zúko fuera a mostrarte las figuras.
 * - angosto (celular, la tienda arriba): cruza la franja de abajo de punta a
 *   punta, pasando por debajo de Zúko.
 */
const CAMINOS: Record<Forma, Curva> = {
  ancho: [
    [0.9, 0.7],
    [0.72, 0.97],
    [0.42, 0.88],
  ],
  angosto: [
    [0.03, 0.9],
    [0.5, 0.68],
    [0.97, 0.92],
  ],
};

/** Lugares de las gotas, en el orden en que caen (se recorren en ronda). */
const GOTAS: Record<Forma, readonly Punto[]> = {
  ancho: [
    [0.2, 0.1],
    [0.62, 0.58],
    [0.12, 0.82],
    [0.86, 0.56],
    [0.34, 0.14],
    [0.42, 0.6],
  ],
  angosto: [
    [0.12, 0.22],
    [0.86, 0.16],
    [0.2, 0.46],
    [0.9, 0.34],
    [0.5, 0.33],
    [0.1, 0.06],
  ],
};

const forma = (angosto: boolean): Forma => (angosto ? 'angosto' : 'ancho');

/**
 * Las pisadas de un paseo: puntos a la misma distancia sobre la curva, cada uno con
 * la dirección de la marcha (como `seguirPuntero`). El pie izquierdo y el derecho
 * los alterna quien pisa.
 */
export function caminoDePisadas(ancho: number, alto: number, angosto: boolean): Pisada[] {
  const [a, b, c] = CAMINOS[forma(angosto)];
  // Cada paseo, un poco más arriba o más abajo: que no sea siempre el mismo.
  const corrida = (Math.random() - 0.5) * 0.06;
  const punto = (t: number) => {
    const u = 1 - t;
    return {
      x: (u * u * a[0] + 2 * u * t * b[0] + t * t * c[0]) * ancho,
      y: (u * u * a[1] + 2 * u * t * b[1] + t * t * c[1] + corrida) * alto,
    };
  };

  // La curva medida en tramos cortos.
  const TRAMOS = 80;
  const muestras = Array.from({ length: TRAMOS + 1 }, (_, i) => punto(i / TRAMOS));
  let largo = 0;
  for (let i = 1; i < muestras.length; i++) {
    largo += Math.hypot(muestras[i].x - muestras[i - 1].x, muestras[i].y - muestras[i - 1].y);
  }

  // Unas diez pisadas por paseo: pasos de 28 a 44 px (44 es el paso del puntero).
  const paso = Math.min(44, Math.max(28, largo / 10));
  const pisadas: Pisada[] = [];
  let recorrido = 0;
  let proxima = 0;
  for (let i = 1; i < muestras.length; i++) {
    const p = muestras[i - 1];
    const q = muestras[i];
    const tramo = Math.hypot(q.x - p.x, q.y - p.y);
    const angulo = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    while (tramo > 0 && proxima <= recorrido + tramo) {
      const f = (proxima - recorrido) / tramo;
      pisadas.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, angulo });
      proxima += paso;
    }
    recorrido += tramo;
  }
  return pisadas;
}

/** Dónde cae la gota número `n` (en px), con un leve corrimiento para que no se repita igual. */
export function lugarDeGota(n: number, ancho: number, alto: number, angosto: boolean): { x: number; y: number } {
  const lista = GOTAS[forma(angosto)];
  const [fx, fy] = lista[n % lista.length];
  const temblor = () => (Math.random() - 0.5) * 0.06;
  return { x: (fx + temblor()) * ancho, y: (fy + temblor()) * alto };
}
