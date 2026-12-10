import { poseSegun, type ColorAnimado } from '@/marca';

/**
 * Las reglas del juguete de F4. Es un juego: no promete nada del negocio. En
 * particular, pintar a Zúko NO es elegir el color de impresión de una figura (eso
 * lo decide Agus: TODO(dato)). Por eso los textos hablan de Zúko, no de pedidos.
 */

/** Las poses por las que pasa al tocarlo, cada una con lo que significa (poseSegun). */
export const POSES = [poseSegun.bienvenida, poseSegun.recomienda, poseSegun.festeja] as const;
export type PoseJuego = (typeof POSES)[number];

/** Lo que dice Zúko en cada pose: saluda da la bienvenida, contento recomienda, se ríe festeja. */
export const DICE: Record<PoseJuego, string> = {
  saluda: '¡Hola! Soy Zúko.',
  contento: 'Pasá por la tienda, te va a gustar.',
  'se-rie': '¡Jajá! ¡Me hacés cosquillas!',
};

type Pintura = {
  /** Nombre para leer en voz alta y en el globo. */
  nombre: string;
  /** Lo que dice Zúko cuando lo pintan de este color. */
  dice: string;
  /** El disco de atrás: nunca del mismo color que Zúko (marca/LEEME.md). */
  disco: string;
};

export const PINTURAS: Record<ColorAnimado, Pintura> = {
  naranja: { nombre: 'naranja', dice: 'Naranja, como siempre.', disco: 'var(--crema)' },
  amarillo: { nombre: 'amarillo', dice: '¡Amarillo! ¿Qué tal me queda?', disco: 'var(--teal-oscuro)' },
  teal: { nombre: 'teal', dice: '¡Teal! Parezco del agua.', disco: 'var(--amarillo)' },
  'marron-claro': { nombre: 'marrón claro', dice: 'Marrón clarito, bien tranqui.', disco: 'var(--naranja-sombra)' },
};

export const COLORES = Object.keys(PINTURAS) as ColorAnimado[];

/** Cuántas jugadas llenan el rastro de huellas hasta las teclas. */
export const META = 5;

export const DICE_META = '¡Ya sos de la casa! ¿Vamos a la tienda?';
export const DICE_TODOS = '¡Me probaste todos los colores!';
export const DICE_INICIO = '¡Hola! Tocame.';
export const DICE_SIN_LUZ = '¡Eh! ¿Quién apagó la luz?';
export const DICE_CON_LUZ = 'Ah, ahora sí te veo.';
