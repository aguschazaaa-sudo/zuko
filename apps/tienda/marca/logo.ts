/**
 * El logo: dice ZUKO (con K y sin tilde), es Modak sin redibujar con una mordida de dos
 * dientes en la O. Son SVG en paths: no hace falta cargar Modak. No se deforma, no se le
 * cambia la mordida, y alrededor queda libre la mitad del alto de una letra.
 * Qué versión y qué color van en cada lugar: marca/LEEME.md ("Logo").
 *
 * Los favicons ya están conectados por convención de Next: app/favicon.ico, app/icon.svg
 * y app/apple-icon.png. No se vuelven a declarar.
 */
import type { StaticImageData } from 'next/image';

import horizontalNaranja from './logo/zuko-horizontal-naranja.svg';
import horizontalMarron from './logo/zuko-horizontal-marron.svg';
import horizontalCrema from './logo/zuko-horizontal-crema.svg';
import horizontalNegro from './logo/zuko-horizontal-negro.svg';
import horizontalBlanco from './logo/zuko-horizontal-blanco.svg';
import chicaNaranja from './logo/zuko-horizontal-chica-naranja.svg';
import chicaMarron from './logo/zuko-horizontal-chica-marron.svg';
import chicaCrema from './logo/zuko-horizontal-chica-crema.svg';
import chicaNegro from './logo/zuko-horizontal-chica-negro.svg';
import chicaBlanco from './logo/zuko-horizontal-chica-blanco.svg';
import apiladoNaranja from './logo/zuko-apilado-naranja.svg';
import apiladoMarron from './logo/zuko-apilado-marron.svg';
import apiladoCrema from './logo/zuko-apilado-crema.svg';
import apiladoNegro from './logo/zuko-apilado-negro.svg';
import apiladoBlanco from './logo/zuko-apilado-blanco.svg';
import isotipoNaranja from './logo/zuko-isotipo-O-naranja.svg';
import isotipoMarron from './logo/zuko-isotipo-O-marron.svg';
import isotipoCrema from './logo/zuko-isotipo-O-crema.svg';
import isotipoNegro from './logo/zuko-isotipo-O-negro.svg';
import isotipoBlanco from './logo/zuko-isotipo-O-blanco.svg';
import iconoAppSvg from './logo/zuko-icono-app.svg';

/**
 * `marron` es la tinta (#5A2E0E). `negro` y `blanco` son para piezas de una sola tinta
 * (sello, grabado, impresión): en la web no va negro puro.
 */
export type ColorLogo = 'naranja' | 'marron' | 'crema' | 'negro' | 'blanco';

/**
 * Las cuatro versiones, según el ancho en pantalla:
 * - `horizontal`: desde 120 px. Header, etiquetas, cajas. Naranja sobre crema o crema sobre marrón.
 * - `horizontalChica`: de 80 a 120 px, más aire entre letras y mordida un 20 % más grande. En grande se ve floja.
 * - `apilado` (ZU / KO): stickers redondos o cuadrados, desde unos 56 px.
 * - `isotipo` (la O mordida): debajo de 80 px, avatares de 32 a 48 px.
 *
 * Naranja sobre crema da 2,5:1: sólo en grande. En chico, naranja o crema sobre marrón.
 */
export const logo: Record<'horizontal' | 'horizontalChica' | 'apilado' | 'isotipo', Record<ColorLogo, StaticImageData>> = {
  horizontal: { naranja: horizontalNaranja, marron: horizontalMarron, crema: horizontalCrema, negro: horizontalNegro, blanco: horizontalBlanco },
  horizontalChica: { naranja: chicaNaranja, marron: chicaMarron, crema: chicaCrema, negro: chicaNegro, blanco: chicaBlanco },
  apilado: { naranja: apiladoNaranja, marron: apiladoMarron, crema: apiladoCrema, negro: apiladoNegro, blanco: apiladoBlanco },
  isotipo: { naranja: isotipoNaranja, marron: isotipoMarron, crema: isotipoCrema, negro: isotipoNegro, blanco: isotipoBlanco },
};

/** El apilado en negativo, crema sobre naranja con su fondo: avatar de Instagram, WhatsApp y TikTok. */
export const iconoApp: StaticImageData = iconoAppSvg;
