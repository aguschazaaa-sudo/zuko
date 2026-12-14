/**
 * Las figuras 3D de la serie (contento, sentado, saluda, se ríe), como imagen.
 * Los modelos NO están en el repo: pesan mucho y la web no usa 3D en tiempo real.
 *
 * Hay dos castores. `saluda` es el NUEVO (2026-12-14, ADR 010, enmienda): el mismo modelo que
 * se imprime, renderizado en Blender con scripts/marca/. `contento`, `se-rie` y `sentado` son
 * del kit viejo (pipeline sdf3d) y no tienen modelo nuevo: fuera de la caja de la serie en
 * /tienda, que muestra las cuatro poses, usá `saluda`.
 *
 * PROVISORIO: son renders, no fotos de producto. Sirven para no dejar huecos tipo "[FOTO]"
 * hasta que haya fotos reales (TODO(dato)).
 */
import type { StaticImageData } from 'next/image';

import saludaFrente from './figuras/zuko-saluda-frente.webp';
import saludaTresCuartos from './figuras/zuko-saluda-tres-cuartos.webp';
import saludaCostado from './figuras/zuko-saluda-costado.webp';
import saludaEspalda from './figuras/zuko-saluda-espalda.webp';
import contentoFrente from './figuras/zuko-contento-frente.png';
import contentoTresCuartos from './figuras/zuko-contento-tres-cuartos.png';
import contentoCostado from './figuras/zuko-contento-costado.png';
import contentoEspalda from './figuras/zuko-contento-espalda.png';
import seRieFrente from './figuras/zuko-se-rie-frente.png';
import seRieTresCuartos from './figuras/zuko-se-rie-tres-cuartos.png';
import seRieCostado from './figuras/zuko-se-rie-costado.png';
import seRieEspalda from './figuras/zuko-se-rie-espalda.png';
import sentadoFrente from './figuras/zuko-sentado-frente.png';
import sentadoTresCuartos from './figuras/zuko-sentado-tres-cuartos.png';
import sentadoCostado from './figuras/zuko-sentado-costado.png';
import sentadoEspalda from './figuras/zuko-sentado-espalda.png';
import saluda3d from './figuras/zuko-saluda-3d-transparente.webp';

/** Las 4 poses que tienen figura 3D. `parado` no tiene. */
export type PoseFigura = 'saluda' | 'contento' | 'se-rie' | 'sentado';
export type Angulo = 'frente' | 'tres-cuartos' | 'costado' | 'espalda';

/**
 * 640 × 640 px las de saluda y 420 × 420 las otras. El fondo es #FFF7EE, que NO es de la
 * paleta (queda entre crema y blanco cálido): sobre crema o blanco cálido casi no se nota el
 * cuadrado; sobre un color, sí. Para apoyarla sobre color, usá `saluda3dTransparente`.
 */
export const vistas: Record<PoseFigura, Record<Angulo, StaticImageData>> = {
  saluda: { frente: saludaFrente, 'tres-cuartos': saludaTresCuartos, costado: saludaCostado, espalda: saludaEspalda },
  contento: { frente: contentoFrente, 'tres-cuartos': contentoTresCuartos, costado: contentoCostado, espalda: contentoEspalda },
  'se-rie': { frente: seRieFrente, 'tres-cuartos': seRieTresCuartos, costado: seRieCostado, espalda: seRieEspalda },
  sentado: { frente: sentadoFrente, 'tres-cuartos': sentadoTresCuartos, costado: sentadoCostado, espalda: sentadoEspalda },
};

/** Saluda en 3D, de frente, 640 × 640 con fondo transparente y sombra de piso (la misma toma que `vistas.saluda.frente`). */
export const saluda3dTransparente: StaticImageData = saluda3d;
