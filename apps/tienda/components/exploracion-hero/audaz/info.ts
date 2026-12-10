import type { HeroExplorado } from '../tipos';

// Ronda 3 (2026-12-10): cuatro conceptos distintos, no ramas de uno. Agus pidió
// que alguien se atreva: sin pantalla partida obligatoria, sin fondo plano y sin
// el tope de recursos. Siguen la paleta, lo que Agus descartó explícitamente y
// los vicios de IA. Cada concepto lo asignó el hilo principal; la ficha la llena
// el hilo principal con lo que reporte cada agente.
export const heros: HeroExplorado[] = [
  {
    id: 'f1',
    nombre: 'El lugar de Zúko',
    idea:
      'Concepto: un lugar. Un paisaje de tarde en capas (sol, lomas, el arroyo y su dique de piedras, la casa con la figura girando en la ventana) donde Zúko te recibe; las dos acciones son un cartel de cruce de caminos. Con el mouse los planos se separan, y con el scroll cae la tarde.',
    rama: null,
  },
  {
    id: 'f2',
    nombre: 'La mesa del taller',
    idea:
      'Concepto: la mesa donde nacen las figuras, vista desde arriba. Bocetos a lápiz que se dibujan solos, la figura recién impresa con su etiqueta, regla, lápices y cinta; la luz sigue al mouse. La etiqueta lleva a la tienda y la hoja "Mandanos tu dibujo" a pedir un diseño.',
    rama: null,
  },
];
