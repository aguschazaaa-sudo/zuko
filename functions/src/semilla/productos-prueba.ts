// Productos DE PRUEBA para cargar en Firestore mientras no hay gestión
// (2026-12-17, carril D). Nada de esto es un dato.
//
// TODO(dato): inventado — es el catálogo simulado de la tienda
// (apps/tienda/lib/catalogo-simulado.ts) pasado a la forma del contrato, para que
// la tienda pueda leer productos de verdad sin cambiar lo que se ve. Precios,
// stock, medidas, chances y la secreta de la caja son inventados.
//
// Diferencias con el simulado, porque el contrato no tiene dónde guardarlo:
//  - El material no viaja (las variantes sólo tienen color y tamaño).
//  - "Se imprime en N días" y el "drop" con fecha quedan como stock 0.
//  - La Serie 1 de Zúko es UNA caja con sus cinco versiones (la tienda la vende
//    como caja, ADR 017), no cuatro figuras sueltas.
//  - Las fotos son texto. Las de Commons, su URL; los renders propios, una clave
//    `marca:vistas/{pose}/{vista}` que la tienda resuelve contra `@/marca`.
//    TODO(dato): cómo se guarda una foto propia se decide con las fotos reales.

import type {ProductoEntrada} from "../contratos/index.js";

/** Un producto de prueba: lo que se manda a `guardarProducto` y el stock que tiene que quedar. */
export interface ProductoDePrueba {
  /** Sin `productoId`: el producto se busca por slug (cargar.ts). */
  entrada: ProductoEntrada;
  /** Unidades por variante al terminar la carga. */
  stock: Record<string, number>;
}

const commons = (ruta: string) => `https://upload.wikimedia.org/wikipedia/commons/${ruta}`;
const thumb = (ruta: string, nombre: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${ruta}/${nombre}/960px-${nombre}`;
const marca = (pose: string) => `marca:vistas/${pose}/frente`;

/** Todas las figuras de prueba tienen una sola variante, con este id. */
export const VARIANTE_UNICA = "unica";

/**
 * TODO(dato): inventado — el mismo peso y las mismas medidas para todas, sólo para poder
 * probar la cotización de envío (Agus, 2026-12-30). Con el relleno estimado (2 cm por lado)
 * da la caja más común, 20 x 15 x 10 cm. Los reales salen del slicer.
 */
const PARA_EL_ENVIO = {pesoGramos: 200, medidasMm: {largo: 160, ancho: 110, alto: 60}};

interface Figura {
  slug: string;
  nombre: string;
  coleccion: string;
  /** Pesos, sin centavos, como el simulado. */
  pesos: number;
  foto: string;
  medida: string;
  stock: number;
  nota?: string;
  limitada?: boolean;
}

function figura(f: Figura): ProductoDePrueba {
  return {
    entrada: {
      tipo: "figura",
      nombre: f.nombre,
      slug: f.slug,
      ...(f.nota === undefined ? {} : {descripcion: f.nota}),
      coleccion: f.coleccion,
      activo: true,
      limitada: f.limitada ?? false,
      fotos: [f.foto],
      variantes: {
        [VARIANTE_UNICA]: {atributos: {tamano: f.medida}, activa: true, precio: f.pesos * 100, ...PARA_EL_ENVIO},
      },
    },
    stock: {[VARIANTE_UNICA]: f.stock},
  };
}

const cajaSerie1: ProductoDePrueba = {
  entrada: {
    tipo: "caja",
    nombre: "Zúko · Serie 1",
    slug: "caja-zuko-serie-1",
    descripcion: "Cuatro poses y una secreta. En caja cerrada: no sabés cuál te toca.",
    coleccion: "zuko-serie-1",
    activo: true,
    limitada: false,
    fotos: [marca("saluda")],
    variantes: {
      [VARIANTE_UNICA]: {atributos: {tamano: "5 cm"}, activa: true, precio: 12900 * 100, ...PARA_EL_ENVIO},
    },
    // Las chances suman 100 justo: 4 x 22,92 + 8,32 (la secreta, "1 cada 12 cajas").
    versiones: [
      {id: "saluda", nombre: "Zúko saluda", foto: marca("saluda"), chance: 22.92, secreta: false},
      {id: "contento", nombre: "Zúko contento", foto: marca("contento"), chance: 22.92, secreta: false},
      {id: "se-rie", nombre: "Zúko se ríe", foto: marca("se-rie"), chance: 22.92, secreta: false},
      {id: "sentado", nombre: "Zúko sentado", foto: marca("sentado"), chance: 22.92, secreta: false},
      {id: "secreta", nombre: "Zúko secreto", chance: 8.32, secreta: true},
    ],
  },
  stock: {[VARIANTE_UNICA]: 12},
};

export const productosDePrueba: readonly ProductoDePrueba[] = [
  cajaSerie1,

  // --- Bichos que se mueven ---
  figura({
    slug: "dragon", nombre: "Dragón articulado", coleccion: "bichos", pesos: 24500, stock: 1, medida: "22 cm de punta a cola",
    foto: thumb("7/7f", "CreativeTools.se_-_PackshotCreator_-_3D_printed_dragon_model.jpg"),
    nota: "Lo imprimimos entero de una. Mové la cola, dale.",
  }),
  figura({
    slug: "rana", nombre: "Rana de ojos rojos", coleccion: "bichos", pesos: 15900, stock: 0, medida: "9 cm",
    foto: commons("e/eb/3D_Red-Eyed_Tree_Frog.jpg"),
  }),
  figura({
    slug: "elefante", nombre: "Elefante", coleccion: "bichos", pesos: 17900, stock: 3, medida: "11 cm",
    foto: thumb("a/ab", "Impression_3D_d%27un_elephant_%281%29.JPG"),
  }),
  figura({
    slug: "lagarto", nombre: "Lagarto flexi", coleccion: "bichos", pesos: 11900, stock: 5, medida: "14 cm",
    foto: thumb("f/f1", "3D_PRINTED_CAT.jpg"),
    nota: "Te juzga en silencio desde la biblioteca.",
  }),

  // --- Museo de bolsillo (limitada: no se reimprime) ---
  figura({
    slug: "museo-1", nombre: "Escriba sentado", coleccion: "museo", pesos: 19900, stock: 7, medida: "10 cm", limitada: true,
    foto: commons("9/98/3D_Printed_Ancient_Egyptian_Figurine_1.png"),
    nota: "Treinta y nunca más. Cuando se terminan, se terminan.",
  }),
  figura({
    slug: "museo-2", nombre: "Portadora de ofrendas", coleccion: "museo", pesos: 19900, stock: 0, medida: "10 cm", limitada: true,
    foto: commons("c/cf/3D_Printed_Ancient_Egyptian_Figurine_2.png"),
  }),
  figura({
    slug: "museo-3", nombre: "Guardián", coleccion: "museo", pesos: 19900, stock: 12, medida: "10 cm", limitada: true,
    foto: commons("f/f7/3D_Printed_Ancient_Egyptian_Figurine_3.png"),
  }),

  // --- Para la casa ---
  figura({
    slug: "florero-espiral", nombre: "Florero espiral", coleccion: "casa", pesos: 16500, stock: 0, medida: "18 cm",
    foto: thumb("0/04", "3D_Printed_Vase.jpg"),
  }),
  figura({
    slug: "florero-naranja", nombre: "Florero naranja", coleccion: "casa", pesos: 14900, stock: 2, medida: "15 cm",
    foto: thumb("2/2c", "Orange_3D-printed_vase_with_wilted_flower.jpg"),
    nota: "La flor no viene. La flor se murió.",
  }),

  // --- Chiquitos ---
  figura({
    slug: "llavero", nombre: "Llavero robot", coleccion: "chiquitos", pesos: 4900, stock: 14, medida: "5 cm",
    foto: commons("4/45/Marvin_Keychain.jpeg"),
  }),
  figura({
    slug: "boomerang", nombre: "Boomerang de escritorio", coleccion: "chiquitos", pesos: 6900, stock: 8, medida: "12 cm",
    foto: thumb("6/69", "Red_Printed_Boomerang.jpg"),
    nota: "Vuelve. Probado en el living. Perdón, mamá.",
  }),

  // --- De series (TODO(dato): qué series) ---
  figura({
    slug: "serie-1", nombre: "Personaje de serie A", coleccion: "series", pesos: 21900, stock: 0, medida: "10 cm",
    foto: commons("3/31/Mirai_Suenaga_Nendoroid_-_7702866944.jpg"),
  }),
  figura({
    slug: "serie-2", nombre: "Personaje de serie B", coleccion: "series", pesos: 21900, stock: 0, medida: "10 cm",
    foto: thumb("5/59", "Non_Non_Biyori_Natsumi_Koshigaya_Nendoroid.jpg"),
  }),
];
