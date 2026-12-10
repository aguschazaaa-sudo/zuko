/**
 * Recursos del castor. Los adornos salen SOLO de Zúko, y cada recurso significa una
 * cosa y se usa sólo para eso. Como máximo uno grande y uno mediano por sección, siempre
 * anclados a algo (un borde, una card, un título), nunca sueltos de adorno.
 * Son decorativos: van con alt="" y aria-hidden.
 */
import type { StaticImageData } from 'next/image';

import huellaSvg from './iconos/huella.svg';
import huellaNaranjaSvg from './iconos/huella-naranja.svg';
import rastroHuellasSvg from './iconos/rastro-huellas.svg';
import colaSvg from './iconos/cola.svg';
import dientesSvg from './iconos/dientes.svg';
import dientesParSvg from './iconos/dientes-par.svg';
import mordidaRecorteSvg from './iconos/mordida-recorte.svg';
import cartSvg from './iconos/interfaz-en-prueba/cart.svg';
import userSvg from './iconos/interfaz-en-prueba/user.svg';
import searchSvg from './iconos/interfaz-en-prueba/search.svg';
import menuSvg from './iconos/interfaz-en-prueba/menu.svg';
import closeSvg from './iconos/interfaz-en-prueba/close.svg';

/** Huella = avanzar: progreso, pasos para comprar, seguimiento del envío. Las reseñas llevan 5 huellas en vez de estrellas. */
export const huella = { tinta: huellaSvg as StaticImageData, naranja: huellaNaranjaSvg as StaticImageData };

/** El rastro de huellas (avanzar), para una fila de pasos o un progreso. */
export const rastroHuellas: StaticImageData = rastroHuellasSvg;

/** Cola = deslizá: filas horizontales y feed. */
export const cola: StaticImageData = colaSvg;

/** Dientes = sorpresa: la caja sorpresa y la figura secreta, nada más. */
export const dientes = { solos: dientesSvg as StaticImageData, par: dientesParSvg as StaticImageData };

/**
 * Mordida = comprar. Es la FORMA del recorte del botón de agregar al carrito (pierde dos
 * mordiscos al pasar el mouse): no va en cards, bordes, miniaturas ni en ningún otro lado.
 * La receta del botón está en la skill zuco-paginas ("Botón mordida").
 */
export const mordidaRecorte: StaticImageData = mordidaRecorteSvg;

/**
 * ⚠️ EN PRUEBA: la sección "Íconos y detalles" todavía no está elegida. No usarlos sin
 * preguntarle a Agus. Pintan con currentColor: cargados como imagen (<img>, next/image)
 * salen NEGROS, que no está en la paleta. Para que tomen un color hay que usarlos como
 * máscara (`mask: url(…) center/contain no-repeat; background: var(--tinta)`).
 */
export const interfazEnPrueba: Record<'carrito' | 'usuario' | 'buscar' | 'menu' | 'cerrar', StaticImageData> = {
  carrito: cartSvg,
  usuario: userSvg,
  buscar: searchSvg,
  menu: menuSvg,
  cerrar: closeSvg,
};
