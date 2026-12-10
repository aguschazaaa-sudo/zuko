import type { HeroExplorado } from '../tipos';

// Los 4 heros hechos con zuco-paginas. Lo llena el agente de esa skill.
export const heros: HeroExplorado[] = [
  {
    id: 'p0',
    nombre: 'Dos puertas',
    idea:
      'La pantalla partida: tienda en naranja, a pedido en teal, y Zúko saludando justo en el corte. Invita a quedarse porque te recibe alguien y en un vistazo ves las dos formas de tener tu figura.',
    rama: null,
  },
  {
    id: 'p1',
    nombre: 'La figura al medio',
    idea:
      'Empuja qué protagoniza: en el corte, en lugar del Zúko dibujado, se abre una franja crema con la figura 3D dando la vuelta. Lo primero que ves es el producto girando, no un dibujo.',
    rama: 'p0',
  },
  {
    id: 'p2',
    nombre: 'En diagonal',
    idea:
      'Empuja la composición: el corte se inclina, los títulos crecen hasta ser la forma de la pantalla y Zúko se apoya girado sobre la diagonal. La pantalla se lee de arriba a la izquierda hacia la acción, abajo a la derecha.',
    rama: 'p0',
  },
  {
    id: 'p3',
    nombre: '¿Qué figura buscás?',
    idea:
      'Empuja el mensaje y la acción: Zúko pregunta y las dos mitades son las respuestas ("una que ya existe" o "una que todavía no existe"), cada una entera es el botón, y Zúko se inclina hacia la que mirás.',
    rama: 'p0',
  },
];
