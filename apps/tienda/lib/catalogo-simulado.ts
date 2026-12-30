/**
 * Catálogo SIMULADO (2026-12-11, ADR 016). Nada de esto es un dato.
 *
 * Desde el ADR 022 (2026-12-17) /tienda y el carrito leen el catálogo de Firestore
 * (lib/server/catalogo.ts). Esto queda SÓLO para el laboratorio (components/experimentos/
 * Calibre.tsx), y se borra con él cuando Agus elija entre las propuestas del taller
 * experimental (pendiente del índice).
 *
 * TODO(dato): inventado — nombres, colecciones, precios, medidas, cuántas quedan y
 * fechas. Agus todavía no tiene la impresora ni el catálogo; esto existe para
 * diseñar la tienda con un catálogo chico. Lo reemplaza el catálogo real (Firestore,
 * ADR 011), y entonces este archivo se borra.
 *
 * Fotos: las de la serie de Zúko son los renders del kit (`@/marca`). Las demás
 * salen de Wikimedia Commons POR URL (no se bajan ni se commitean: el repo es
 * público y son de terceros). Son de prueba: antes de que la tienda se publique con
 * ellas, Agus decide (ADR 016, "Abierto").
 */
import type { StaticImageData } from 'next/image';
import { vistas } from '@/marca';

export type ColorPose = 'naranja' | 'amarillo' | 'teal' | 'marron-claro';

export type Disponibilidad =
  | { tipo: 'stock'; quedan: number }
  | { tipo: 'a-pedido'; dias: number }
  | { tipo: 'limitada'; de: number; quedan: number }
  | { tipo: 'drop'; cuando: string };

export type IdColeccion = 'zuko-serie-1' | 'bichos' | 'museo' | 'casa' | 'chiquitos' | 'series';

export type Producto = {
  id: string;
  nombre: string;
  coleccion: IdColeccion;
  /** ARS, sin centavos. TODO(dato): inventado. */
  precio: number;
  /** Una string es una foto externa (Commons); StaticImageData, una propia de @/marca. */
  foto: string | StaticImageData;
  /** Otras vistas para la ficha (sólo las propias tienen). */
  otras?: StaticImageData[];
  /** Fondo de la card: el color de la pose. Distinto del de la franja de su estante (components/tienda/datos.ts), o se funden. */
  color: ColorPose;
  disponibilidad: Disponibilidad;
  medida: string;
  material: string;
  /** La voz de Zúko recomendándolo. Corta. */
  nota?: string;
  /** Para "Elegidos por Zúko". */
  elegido?: boolean;
  nuevo?: boolean;
};

export type Coleccion = {
  id: IdColeccion;
  nombre: string;
  bajada: string;
  color: ColorPose;
  /** Si se vende como caja cerrada. */
  caja?: { precio: number; versiones: number; secreta: { chance: string } | null };
  /** Edición que nunca se reimprime. */
  limitada?: boolean;
};

const commons = (ruta: string) => `https://upload.wikimedia.org/wikipedia/commons/${ruta}`;
const thumb = (ruta: string, nombre: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${ruta}/${nombre}/960px-${nombre}`;

/** La Serie 1 se agrega como caja, no por pieza: éste es su id en el carrito (ADR 017). */
export const idCajaSerie1 = 'caja-zuko-serie-1';

const colecciones: Coleccion[] = [
  {
    id: 'zuko-serie-1',
    nombre: 'Zúko · Serie 1',
    bajada: 'Cuatro poses y una secreta. En caja cerrada: no sabés cuál te toca.',
    color: 'naranja',
    caja: { precio: 12900, versiones: 4, secreta: { chance: '1 cada 12 cajas' } },
  },
  {
    id: 'bichos',
    nombre: 'Bichos que se mueven',
    bajada: 'Articulados de una sola impresión. Salen de la cama ya moviéndose.',
    color: 'teal',
  },
  {
    id: 'museo',
    nombre: 'Museo de bolsillo',
    bajada: 'Piezas de museo escaneadas, en chiquito. Tirada única: no se reimprime.',
    color: 'amarillo',
    limitada: true,
  },
  {
    id: 'casa',
    nombre: 'Para la casa',
    bajada: 'Floreros y cosas que sirven para algo.',
    color: 'marron-claro',
  },
  {
    id: 'chiquitos',
    nombre: 'Chiquitos',
    bajada: 'Para la mochila, las llaves o para regalar de pasada.',
    color: 'amarillo',
  },
  {
    id: 'series',
    nombre: 'De series',
    // TODO(dato): qué series y qué se dice de la licencia.
    bajada: 'Personajes que ya querés, impresos y pintados a mano.',
    color: 'teal',
  },
];

export const productos: Producto[] = [
  // --- Zúko · Serie 1 (renders propios) ---
  {
    id: 'zuko-saluda', nombre: 'Zúko saluda', coleccion: 'zuko-serie-1', precio: 12900,
    foto: vistas.saluda.frente, otras: [vistas.saluda['tres-cuartos'], vistas.saluda.costado, vistas.saluda.espalda],
    color: 'teal', disponibilidad: { tipo: 'stock', quedan: 6 }, medida: '5 cm', material: 'PLA',
    nota: 'El primero que hicimos. Saluda a todo el que pasa.', elegido: true,
  },
  {
    id: 'zuko-contento', nombre: 'Zúko contento', coleccion: 'zuko-serie-1', precio: 12900,
    foto: vistas.contento.frente, otras: [vistas.contento['tres-cuartos'], vistas.contento.costado, vistas.contento.espalda],
    color: 'amarillo', disponibilidad: { tipo: 'stock', quedan: 2 }, medida: '5 cm', material: 'PLA',
  },
  {
    id: 'zuko-se-rie', nombre: 'Zúko se ríe', coleccion: 'zuko-serie-1', precio: 12900,
    foto: vistas['se-rie'].frente, otras: [vistas['se-rie']['tres-cuartos'], vistas['se-rie'].costado, vistas['se-rie'].espalda],
    color: 'marron-claro', disponibilidad: { tipo: 'a-pedido', dias: 5 }, medida: '5 cm', material: 'PLA',
  },
  {
    id: 'zuko-sentado', nombre: 'Zúko sentado', coleccion: 'zuko-serie-1', precio: 12900,
    foto: vistas.sentado.frente, otras: [vistas.sentado['tres-cuartos'], vistas.sentado.costado, vistas.sentado.espalda],
    color: 'teal', disponibilidad: { tipo: 'stock', quedan: 4 }, medida: '5 cm', material: 'PLA',
    nota: 'Espera tranquilo arriba del monitor.',
  },

  // --- Bichos que se mueven ---
  {
    id: 'dragon', nombre: 'Dragón articulado', coleccion: 'bichos', precio: 24500,
    foto: thumb('7/7f', 'CreativeTools.se_-_PackshotCreator_-_3D_printed_dragon_model.jpg'),
    color: 'marron-claro', disponibilidad: { tipo: 'stock', quedan: 1 }, medida: '22 cm de punta a cola', material: 'PLA seda',
    nota: 'Lo imprimimos entero de una. Mové la cola, dale.', elegido: true, nuevo: true,
  },
  {
    id: 'rana', nombre: 'Rana de ojos rojos', coleccion: 'bichos', precio: 15900,
    foto: commons('e/eb/3D_Red-Eyed_Tree_Frog.jpg'),
    color: 'amarillo', disponibilidad: { tipo: 'a-pedido', dias: 4 }, medida: '9 cm', material: 'PLA multicolor',
  },
  {
    id: 'elefante', nombre: 'Elefante', coleccion: 'bichos', precio: 17900,
    foto: thumb('a/ab', 'Impression_3D_d%27un_elephant_%281%29.JPG'),
    color: 'marron-claro', disponibilidad: { tipo: 'stock', quedan: 3 }, medida: '11 cm', material: 'PLA',
  },
  {
    id: 'lagarto', nombre: 'Lagarto flexi', coleccion: 'bichos', precio: 11900,
    foto: thumb('f/f1', '3D_PRINTED_CAT.jpg'),
    color: 'naranja', disponibilidad: { tipo: 'stock', quedan: 5 }, medida: '14 cm', material: 'PLA',
    nota: 'Te juzga en silencio desde la biblioteca.',
  },

  // --- Museo de bolsillo (limitada) ---
  {
    id: 'museo-1', nombre: 'Escriba sentado', coleccion: 'museo', precio: 19900,
    foto: commons('9/98/3D_Printed_Ancient_Egyptian_Figurine_1.png'),
    color: 'naranja', disponibilidad: { tipo: 'limitada', de: 30, quedan: 7 }, medida: '10 cm', material: 'PLA piedra',
    nota: 'Treinta y nunca más. Cuando se terminan, se terminan.', elegido: true,
  },
  {
    id: 'museo-2', nombre: 'Portadora de ofrendas', coleccion: 'museo', precio: 19900,
    foto: commons('c/cf/3D_Printed_Ancient_Egyptian_Figurine_2.png'),
    color: 'marron-claro', disponibilidad: { tipo: 'limitada', de: 30, quedan: 0 }, medida: '10 cm', material: 'PLA piedra',
  },
  {
    id: 'museo-3', nombre: 'Guardián', coleccion: 'museo', precio: 19900,
    foto: commons('f/f7/3D_Printed_Ancient_Egyptian_Figurine_3.png'),
    color: 'teal', disponibilidad: { tipo: 'limitada', de: 30, quedan: 12 }, medida: '10 cm', material: 'PLA piedra',
  },

  // --- Para la casa ---
  {
    id: 'florero-espiral', nombre: 'Florero espiral', coleccion: 'casa', precio: 16500,
    foto: thumb('0/04', '3D_Printed_Vase.jpg'),
    color: 'teal', disponibilidad: { tipo: 'a-pedido', dias: 3 }, medida: '18 cm', material: 'PETG',
  },
  {
    id: 'florero-naranja', nombre: 'Florero naranja', coleccion: 'casa', precio: 14900,
    foto: thumb('2/2c', 'Orange_3D-printed_vase_with_wilted_flower.jpg'),
    color: 'amarillo', disponibilidad: { tipo: 'stock', quedan: 2 }, medida: '15 cm', material: 'PETG',
    nota: 'La flor no viene. La flor se murió.',
  },

  // --- Chiquitos ---
  {
    id: 'llavero', nombre: 'Llavero robot', coleccion: 'chiquitos', precio: 4900,
    foto: commons('4/45/Marvin_Keychain.jpeg'),
    color: 'amarillo', disponibilidad: { tipo: 'stock', quedan: 14 }, medida: '5 cm', material: 'PLA',
  },
  {
    id: 'boomerang', nombre: 'Boomerang de escritorio', coleccion: 'chiquitos', precio: 6900,
    foto: thumb('6/69', 'Red_Printed_Boomerang.jpg'),
    color: 'teal', disponibilidad: { tipo: 'stock', quedan: 8 }, medida: '12 cm', material: 'PLA',
    nota: 'Vuelve. Probado en el living. Perdón, mamá.', nuevo: true,
  },

  // --- De series (stand-ins: TODO(dato) qué series) ---
  {
    id: 'serie-1', nombre: 'Personaje de serie A', coleccion: 'series', precio: 21900,
    foto: commons('3/31/Mirai_Suenaga_Nendoroid_-_7702866944.jpg'),
    color: 'marron-claro', disponibilidad: { tipo: 'drop', cuando: 'VIE 19 · 20H' }, medida: '10 cm', material: 'PLA pintado a mano',
  },
  {
    id: 'serie-2', nombre: 'Personaje de serie B', coleccion: 'series', precio: 21900,
    foto: thumb('5/59', 'Non_Non_Biyori_Natsumi_Koshigaya_Nendoroid.jpg'),
    color: 'amarillo', disponibilidad: { tipo: 'drop', cuando: 'VIE 19 · 20H' }, medida: '10 cm', material: 'PLA pintado a mano',
  },
];

export const coleccionDe = (id: IdColeccion) => colecciones.find((c) => c.id === id)!;
export const productosDe = (id: IdColeccion) => productos.filter((p) => p.coleccion === id);

const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
/** "$14.900", sin el espacio que mete es-AR (zuco-refinar, "Terminación"). */
export const formatearPrecio = (n: number) => pesos.format(n).replace(/\s/g, '');

/** Cómo se dice la disponibilidad, en una línea. */
export function decirDisponibilidad(d: Disponibilidad): string {
  switch (d.tipo) {
    case 'stock':
      if (d.quedan === 1) return '¡Queda 1!';
      return d.quedan <= 2 ? `¡Quedan ${d.quedan}!` : `Quedan ${d.quedan}`;
    case 'a-pedido':
      return `Se imprime en ${d.dias} días`;
    case 'limitada':
      return d.quedan === 0 ? `Agotada · eran ${d.de}` : `Quedan ${d.quedan} de ${d.de}`;
    case 'drop':
      return `Sale el ${d.cuando}`;
  }
}

/** Para el fondo de una card: la variable de la paleta. */
export const fondo = (c: ColorPose) => `var(--${c})`;
