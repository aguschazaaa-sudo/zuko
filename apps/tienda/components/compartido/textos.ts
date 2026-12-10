// Textos de las dos puertas de la home, y de lo que las repite (el taller y la tienda).
// Sólo afirman lo que el repo ya dice: figuras impresas en 3D, con diseño a pedido.
// Nada de precios, plazos, ciudad ni cantidades: TODO(dato) si algún día hacen falta.

export const puertaTienda = {
  tipo: 'tienda',
  titulo: 'TIENDA',
  // "en 3D" con espacio duro: que no quede "en" colgando al final de un renglón.
  linea: 'Figuras impresas en 3D, para elegir la tuya.',
  accion: 'Ver la tienda',
  // /tienda es, por ahora, la base naranja provisoria (app/tienda/page.tsx).
  href: '/tienda',
} as const;

export const puertaPedido = {
  tipo: 'pedido',
  titulo: 'A PEDIDO',
  // Texto decidido por Agus (2026-12-10).
  linea: 'Contanos qué figura querés y la diseñamos.',
  accion: 'Pedir un diseño',
  // /a-pedido es el taller (app/a-pedido/page.tsx).
  href: '/a-pedido',
} as const;
