/**
 * Zúko, la mascota: la voz de la marca. Stickers (PNG con troquel) y animados (SVG).
 * Fuente: kit de marca del 2026-12-09. Cuándo usar cada cosa: marca/LEEME.md.
 *
 * Reglas que no se negocian:
 * - Cada pose tiene un trabajo fijo: elegila con `poseSegun`, no por gusto.
 * - Zúko nunca va sobre un fondo de su mismo color (mono naranja sobre naranja, teal sobre teal).
 * - Nunca huecos tipo "[FOTO]": si falta una imagen, va el Zúko real.
 */
import type { StaticImageData } from 'next/image';

import saludaColor from './zuko/stickers/color/zuko-saluda-color.png';
import contentoColor from './zuko/stickers/color/zuko-contento-color.png';
import seRieColor from './zuko/stickers/color/zuko-se-rie-color.png';
import sentadoColor from './zuko/stickers/color/zuko-sentado-color.png';
import paradoColor from './zuko/stickers/color/zuko-parado-color.png';
import saludaMonoNaranja from './zuko/stickers/mono-naranja/zuko-saluda-mono-naranja.png';
import contentoMonoNaranja from './zuko/stickers/mono-naranja/zuko-contento-mono-naranja.png';
import seRieMonoNaranja from './zuko/stickers/mono-naranja/zuko-se-rie-mono-naranja.png';
import sentadoMonoNaranja from './zuko/stickers/mono-naranja/zuko-sentado-mono-naranja.png';
import paradoMonoNaranja from './zuko/stickers/mono-naranja/zuko-parado-mono-naranja.png';
import saludaMonoAmarillo from './zuko/stickers/mono-amarillo/zuko-saluda-mono-amarillo.png';
import contentoMonoAmarillo from './zuko/stickers/mono-amarillo/zuko-contento-mono-amarillo.png';
import seRieMonoAmarillo from './zuko/stickers/mono-amarillo/zuko-se-rie-mono-amarillo.png';
import sentadoMonoAmarillo from './zuko/stickers/mono-amarillo/zuko-sentado-mono-amarillo.png';
import paradoMonoAmarillo from './zuko/stickers/mono-amarillo/zuko-parado-mono-amarillo.png';
import saludaMonoTeal from './zuko/stickers/mono-teal/zuko-saluda-mono-teal.png';
import contentoMonoTeal from './zuko/stickers/mono-teal/zuko-contento-mono-teal.png';
import seRieMonoTeal from './zuko/stickers/mono-teal/zuko-se-rie-mono-teal.png';
import sentadoMonoTeal from './zuko/stickers/mono-teal/zuko-sentado-mono-teal.png';
import paradoMonoTeal from './zuko/stickers/mono-teal/zuko-parado-mono-teal.png';
import saludaMonoMarronClaro from './zuko/stickers/mono-marron-claro/zuko-saluda-mono-marron-claro.png';
import contentoMonoMarronClaro from './zuko/stickers/mono-marron-claro/zuko-contento-mono-marron-claro.png';
import seRieMonoMarronClaro from './zuko/stickers/mono-marron-claro/zuko-se-rie-mono-marron-claro.png';
import sentadoMonoMarronClaro from './zuko/stickers/mono-marron-claro/zuko-sentado-mono-marron-claro.png';
import paradoMonoMarronClaro from './zuko/stickers/mono-marron-claro/zuko-parado-mono-marron-claro.png';
import asomadoPng from './zuko/stickers/zuko-asomado.png';

import saludaNaranja from './zuko/animado/zuko-saluda-naranja.svg';
import contentoNaranja from './zuko/animado/zuko-contento-naranja.svg';
import seRieNaranja from './zuko/animado/zuko-se-rie-naranja.svg';
import sentadoNaranja from './zuko/animado/zuko-sentado-naranja.svg';
import paradoNaranja from './zuko/animado/zuko-parado-naranja.svg';
import saludaAmarillo from './zuko/animado/zuko-saluda-amarillo.svg';
import contentoAmarillo from './zuko/animado/zuko-contento-amarillo.svg';
import seRieAmarillo from './zuko/animado/zuko-se-rie-amarillo.svg';
import sentadoAmarillo from './zuko/animado/zuko-sentado-amarillo.svg';
import paradoAmarillo from './zuko/animado/zuko-parado-amarillo.svg';
import saludaTeal from './zuko/animado/zuko-saluda-teal.svg';
import contentoTeal from './zuko/animado/zuko-contento-teal.svg';
import seRieTeal from './zuko/animado/zuko-se-rie-teal.svg';
import sentadoTeal from './zuko/animado/zuko-sentado-teal.svg';
import paradoTeal from './zuko/animado/zuko-parado-teal.svg';
import saludaMarronClaro from './zuko/animado/zuko-saluda-marron-claro.svg';
import contentoMarronClaro from './zuko/animado/zuko-contento-marron-claro.svg';
import seRieMarronClaro from './zuko/animado/zuko-se-rie-marron-claro.svg';
import sentadoMarronClaro from './zuko/animado/zuko-sentado-marron-claro.svg';
import paradoMarronClaro from './zuko/animado/zuko-parado-marron-claro.svg';

/** `parado` existe como sticker y animado, pero no tiene rol asignado ni figura 3D: preguntá antes de usarlo. */
export type Pose = 'saluda' | 'contento' | 'se-rie' | 'sentado' | 'parado';

/** Qué pose dice cada cosa. La sección elige el significado; la pose sale de acá. */
export const poseSegun = {
  /** Inicio, primer contacto, mensajes de hola. */
  bienvenida: 'saluda',
  /** Destacados, "te va a gustar". */
  recomienda: 'contento',
  /** Compra hecha, gracias. */
  festeja: 'se-rie',
  /** Carrito vacío, cargando, sin resultados. */
  espera: 'sentado',
} as const satisfies Record<string, Pose>;

/** `color` es el sticker principal (va bien sobre teal, amarillo, marrón claro y crema). Los mono, para variar dentro de la paleta. */
export type ColorSticker = 'color' | 'mono-naranja' | 'mono-amarillo' | 'mono-teal' | 'mono-marron-claro';

/** Stickers en PNG con troquel. Se usan con next/image: `<Image src={stickers.color.saluda} alt="…" />`. */
export const stickers: Record<ColorSticker, Record<Pose, StaticImageData>> = {
  color: { saluda: saludaColor, contento: contentoColor, 'se-rie': seRieColor, sentado: sentadoColor, parado: paradoColor },
  'mono-naranja': { saluda: saludaMonoNaranja, contento: contentoMonoNaranja, 'se-rie': seRieMonoNaranja, sentado: sentadoMonoNaranja, parado: paradoMonoNaranja },
  'mono-amarillo': { saluda: saludaMonoAmarillo, contento: contentoMonoAmarillo, 'se-rie': seRieMonoAmarillo, sentado: sentadoMonoAmarillo, parado: paradoMonoAmarillo },
  'mono-teal': { saluda: saludaMonoTeal, contento: contentoMonoTeal, 'se-rie': seRieMonoTeal, sentado: sentadoMonoTeal, parado: paradoMonoTeal },
  'mono-marron-claro': { saluda: saludaMonoMarronClaro, contento: contentoMonoMarronClaro, 'se-rie': seRieMonoMarronClaro, sentado: sentadoMonoMarronClaro, parado: paradoMonoMarronClaro },
};

/** Cada animado es Zúko entero teñido de ese color: `naranja` es el Zúko natural. */
export type ColorAnimado = 'naranja' | 'amarillo' | 'teal' | 'marron-claro';

/**
 * Zúko animado en SVG (patita, cola, boca, ojos y bigotes). Se usa como imagen común,
 * `<Image src={animados.naranja.saluda} alt="…" />` o `<img>`, y la animación corre sola.
 * Con "reducir movimiento" se queda quieto solo (lo trae cada SVG adentro).
 */
export const animados: Record<ColorAnimado, Record<Pose, StaticImageData>> = {
  naranja: { saluda: saludaNaranja, contento: contentoNaranja, 'se-rie': seRieNaranja, sentado: sentadoNaranja, parado: paradoNaranja },
  amarillo: { saluda: saludaAmarillo, contento: contentoAmarillo, 'se-rie': seRieAmarillo, sentado: sentadoAmarillo, parado: paradoAmarillo },
  teal: { saluda: saludaTeal, contento: contentoTeal, 'se-rie': seRieTeal, sentado: sentadoTeal, parado: paradoTeal },
  'marron-claro': { saluda: saludaMarronClaro, contento: contentoMarronClaro, 'se-rie': seRieMarronClaro, sentado: sentadoMarronClaro, parado: paradoMarronClaro },
};

/**
 * ⚠️ NO USAR TODAVÍA. Zúko asomado significa "algo termina" (footer, fin de sección, vacío),
 * pero este PNG está mal hecho: a una patita le falta el color y quedó sólo el contorno.
 * Para usarlo hay que arreglarlo antes, a partir de la imagen original (la padre), no
 * retocando este PNG (Agus, 2026-12-09). Mientras tanto, la regla de guardia `asomado-roto`
 * frena su uso en app/ y components/. Cuando esté arreglado: se reemplaza el archivo, se
 * renombra a `asomado` y se borra la regla.
 * @deprecated Roto: le falta el color a una patita. Ver marca/LEEME.md.
 */
export const asomadoRoto: StaticImageData = asomadoPng;
