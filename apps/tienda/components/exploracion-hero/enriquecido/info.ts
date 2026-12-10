import type { HeroExplorado } from '../tipos';

// Ronda 2 (2026-12-10): P0 "Dos puertas" enriquecido, con zuco-paginas.
// E1 y E2, con piezas aprobadas que P0 no usó; E3 y E4, con ornamentos nuevos
// como experimento (cada uno marcado "ORNAMENTO NUEVO (experimento)" en su pieza).
export const heros: HeroExplorado[] = [
  {
    id: 'e1',
    nombre: 'La vidriera',
    idea:
      'Camino: el producto. Abajo a la izquierda, cuatro figuras de la serie que dan la vuelta cuando pasás por la tienda; arriba a la derecha, el plano punteado de la figura que todavía no existe; Zúko se inclina hacia la puerta que mirás. Dan ganas de entrar porque lo primero que ves es lo que te llevás.',
    rama: 'p0',
  },
  {
    id: 'e2',
    nombre: 'El taller',
    idea:
      'Camino: cómo se hace y el "a pedido". Un dibujo a mano en hoja rayada se vuelve, flecha punteada mediante, la figura 3D flotando; del otro lado, la figura de verdad gira en su plato y un rastro de huellas baja del botón hasta ella. Dan ganas de entrar porque se entiende que tu idea puede terminar en tu mano.',
    rama: 'p0',
  },
  {
    id: 'e3',
    nombre: 'Lo que se descubre',
    idea:
      'Camino: los detalles que aparecen al moverte. Las pisadas de Zúko siguen tu mouse, la figura gira para mirarte según de qué lado estés y el agua del dique hace anillos donde pasás o tocás. Ornamentos nuevos: la cota de boceto que mide los títulos, las ondas al tocar y el barquito hecho con una hoja de boceto.',
    rama: 'p0',
  },
  {
    id: 'e4',
    nombre: 'Con todo el cariño',
    idea:
      'Camino: todo junto, al máximo. La vitrina con cinta, el dibujo que se vuelve figura, las pisadas y las ondas que siguen al puntero, y el corte convertido en el marco de la puerta con la marca de altura de Zúko. Ornamentos nuevos: las marcas de altura en el marco, la cota de boceto y las ondas al tocar.',
    rama: 'p0',
  },
];
