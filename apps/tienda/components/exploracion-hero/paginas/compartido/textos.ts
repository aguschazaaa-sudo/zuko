// Textos de las dos puertas, iguales en P0, P1 y P2 (P3 empuja justamente el mensaje).
// Sólo afirman lo que el repo ya dice: figuras impresas en 3D, con diseño a pedido.
// Nada de precios, plazos, ciudad ni cantidades: TODO(dato) si algún día hacen falta.

export const puertaTienda = {
  tipo: 'tienda',
  titulo: 'TIENDA',
  // "en 3D" con espacio duro: que no quede "en" colgando al final de un renglón.
  linea: 'Figuras impresas en 3D, para elegir la tuya.',
  accion: 'Ver la tienda',
  // TODO(ruta): /tienda todavía no existe.
  href: '/tienda',
} as const;

export const puertaPedido = {
  tipo: 'pedido',
  titulo: 'A PEDIDO',
  linea: 'Contanos qué figura querés y la diseñamos.',
  accion: 'Pedir un diseño',
  // TODO(ruta): /a-pedido todavía no existe.
  href: '/a-pedido',
} as const;
