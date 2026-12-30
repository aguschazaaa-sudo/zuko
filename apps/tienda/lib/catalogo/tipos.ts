/**
 * Lo que dibuja la tienda de su catálogo (ADR 022). Sale del documento de Firestore
 * (`traducir.ts`) más la presentación que Firestore no guarda (`presentacion.ts`).
 * Estos tipos eran los del catálogo simulado; se ajustaron a lo que el backend sabe:
 * sin plazo de impresión, sin fecha de drop, sin material y sin el tamaño de la tirada.
 */
import type { StaticImageData } from 'next/image';
import type { Existencia } from '../carrito/cuentas.ts';

export type ColorPose = 'naranja' | 'amarillo' | 'teal' | 'marron-claro';

export type IdColeccion = 'zuko-serie-1' | 'bichos' | 'museo' | 'casa' | 'chiquitos' | 'series';

export type Disponibilidad =
  | { tipo: 'stock'; quedan: number }
  /** Sin stock y no es limitada: se imprime cuando alguien la pide, sin plazo prometido (ADR 011). */
  | { tipo: 'a-pedido' }
  /** `de`: el tamaño de la tirada, si se sabe. El backend todavía no lo guarda. */
  | { tipo: 'limitada'; quedan: number; de?: number }
  /** Ningún producto lo trae hoy: vuelve cuando el backend guarde la fecha de la preventa. */
  | { tipo: 'drop'; cuando: string };

/** Una string es una foto externa (Commons); StaticImageData, una propia de @/marca. */
export type Foto = string | StaticImageData;

export type Producto = {
  /** El slug: es también el id que guarda el carrito en el navegador. */
  id: string;
  nombre: string;
  coleccion: IdColeccion;
  /** Pesos, sin centavos. */
  precio: number;
  foto: Foto;
  /** Otras vistas para la ficha (sólo los renders propios tienen). */
  otras?: StaticImageData[];
  /** Fondo de la card (presentacion.ts). */
  color: ColorPose;
  disponibilidad: Disponibilidad;
  medida: string;
  /** El contrato no lo guarda: hoy siempre falta. */
  material?: string;
  /** La voz de Zúko recomendándolo: la descripción del producto. */
  nota?: string;
  elegido?: boolean;
  nuevo?: boolean;
};

export type Coleccion = {
  id: IdColeccion;
  nombre: string;
  bajada: string;
  color: ColorPose;
  limitada?: boolean;
};

/** La caja cerrada de la serie: se vende entera, nunca por pose. */
export type Caja = {
  /** El slug: el id de la caja en el carrito. */
  id: string;
  coleccion: IdColeccion;
  nombre: string;
  precio: number;
  /** Cuántas poses pueden salir, sin contar la secreta. */
  versiones: number;
  /** "1 cada 12 cajas", o null si no hay secreta. */
  chanceSecreta: string | null;
  poses: Producto[];
};

/** Algo que se puede agregar al carrito: una pieza suelta o una caja cerrada. */
export type Vendible = {
  /** El slug: lo que guarda el carrito. */
  id: string;
  /** Los ids de Firestore: con ellos se le pregunta al backend (el envío, el pedido). */
  productoId: string;
  varianteId: string;
  nombre: string;
  /** Pesos, sin centavos. */
  precio: number;
  foto: Foto;
  color: ColorPose;
  /** La línea chica debajo del nombre. */
  detalle: string;
  existencia: Existencia;
};

export type Catalogo = {
  /** Las figuras sueltas, en el orden en que llegan. */
  productos: Producto[];
  caja: Caja | null;
  vendibles: Vendible[];
};
