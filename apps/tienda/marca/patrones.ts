/**
 * Los 4 patrones elegidos. Sólo en fondos de baja jerarquía y NUNCA detrás de un producto.
 * Animados siempre lentos y en un solo sentido.
 *
 * Cada uno viene en tres archivos:
 * - `quieto`: el patrón ya armado (un cuadrado de 4 × 4 baldosas).
 * - `animado`: el mismo, en movimiento.
 * - `baldosa`: una sola baldosa, para repetir de fondo: `background: url(…) 0 0 / 130px repeat`.
 *
 * ⚠️ Reducir movimiento: sólo el monograma se queda quieto solo. Huellas, colas tejidas y
 * ondas animan con SMIL y NO lo respetan: la tienda tiene que mostrar `quieto` (o la baldosa)
 * bajo `@media (prefers-reduced-motion: reduce)`.
 */
import type { StaticImageData } from 'next/image';

import huellas from './patrones/huellas.svg';
import huellasAnimado from './patrones/huellas-animado.svg';
import huellasBaldosa from './patrones/huellas-baldosa.svg';
import colasTejidas from './patrones/colas-tejidas.svg';
import colasTejidasAnimado from './patrones/colas-tejidas-animado.svg';
import colasTejidasBaldosa from './patrones/colas-tejidas-baldosa.svg';
import monogramaZ from './patrones/monograma-z.svg';
import monogramaZAnimado from './patrones/monograma-z-animado.svg';
import monogramaZBaldosa from './patrones/monograma-z-baldosa.svg';
import ondas from './patrones/ondas.svg';
import ondasAnimado from './patrones/ondas-animado.svg';
import ondasBaldosa from './patrones/ondas-baldosa.svg';

type Patron = {
  quieto: StaticImageData;
  animado: StaticImageData;
  baldosa: StaticImageData;
  /** Lado de la baldosa en px. */
  ladoBaldosa: number;
  /** Si el animado se frena solo con prefers-reduced-motion. */
  respetaReducirMovimiento: boolean;
};

export const patrones: Record<'huellas' | 'colasTejidas' | 'monogramaZ' | 'ondas', Patron> = {
  /** Naranja sombra sobre naranja. Diagonal, una baldosa cada 6 s. Envíos, progreso. */
  huellas: { quieto: huellas, animado: huellasAnimado, baldosa: huellasBaldosa, ladoBaldosa: 130, respetaReducirMovimiento: false },
  /** Marrón + naranja sombra sobre marrón claro. Diagonal, cada 10 s. Bolsa, packaging. */
  colasTejidas: { quieto: colasTejidas, animado: colasTejidasAnimado, baldosa: colasTejidasBaldosa, ladoBaldosa: 120, respetaReducirMovimiento: false },
  /** Naranja + naranja sombra sobre marrón, SIN mordida. Respira de 1 a 1,18 en 4 s. Espera, papel de seda. */
  monogramaZ: { quieto: monogramaZ, animado: monogramaZAnimado, baldosa: monogramaZBaldosa, ladoBaldosa: 90, respetaReducirMovimiento: true },
  /** Marrón claro + teal claro sobre teal. Anillos que crecen y se apagan en 3 s. Espera, secciones tranquilas. */
  ondas: { quieto: ondas, animado: ondasAnimado, baldosa: ondasBaldosa, ladoBaldosa: 160, respetaReducirMovimiento: false },
};
