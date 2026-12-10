import type { HeroExplorado } from '../tipos';

// Los 4 heros hechos con zuco-refinar. Lo llena el agente de esa skill.
export const heros: HeroExplorado[] = [
  {
    id: 'r0',
    nombre: 'Del dibujo a la figura',
    idea: 'Zúko dibujado saluda apoyado en el plato donde gira su figura 3D: lo que ves dibujado lo tenés en la mano, y la figura girando invita a quedarse mirándola.',
    rama: null,
  },
  {
    id: 'r1',
    nombre: 'Pantalla partida',
    idea: 'Eje: composición. El dibujo en teal y la figura en crema, uno al lado del otro, y el título cruza la costura: la comparación se entiende sin leer y dan ganas de ir de un lado al otro.',
    rama: 'r0',
  },
  {
    id: 'r2',
    nombre: 'La tarjeta que se da vuelta',
    idea: 'Eje: entrada y movimiento. Una tarjeta cae y se da vuelta sola del dibujo a la figura, y después se da vuelta cada vez que la tocás: el primer gesto ya es jugar con la marca.',
    rama: 'r0',
  },
  {
    id: 'r3',
    nombre: 'Zúko te habla',
    idea: 'Eje: mensaje y acción principal. Zúko saluda en primera persona y en su globo muestra cómo quedó en 3D; los botones son respuestas a su pregunta, así que la acción se siente una charla.',
    rama: 'r0',
  },
];
