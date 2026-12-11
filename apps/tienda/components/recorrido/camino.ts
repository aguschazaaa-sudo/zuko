/**
 * El camino del recorrido del taller (ADR 012, con el ADR 013): dónde está cada
 * estación en el mundo y por dónde pasa la cámara. Datos puros: los leen la
 * cámara (useCamara), las estaciones, las huellas y el foco del teclado.
 *
 * Unidades de pantalla: x en anchos (W) y y en altos (H) de la ventana, desde
 * la esquina de arriba a la izquierda del mundo.
 *
 * ## Dos formatos, por la forma de la pantalla (ADR 013)
 * - `apaisada` (más ancha que alta): compu, notebook, tablet acostada. Es el
 *   camino del ADR 012, con los mismos números: cada estación mide una pantalla
 *   y la cámara la visita en una sola toma.
 * - `vertical` (más alta que ancha): celular y tablet parada. Cada estación es
 *   un pedazo de mesa de varias pantallas y la cámara la recorre en varias
 *   tomas, una idea por pantalla: de costado por la fila de cosas impresas, se
 *   abre en dos hacia "Ya existe" y "Lo diseñamos", camina de paso en paso
 *   hacia la izquierda y da un cuarto de vuelta alrededor del plano.
 * El corte es `(orientation: portrait)`, no un ancho: una tablet parada tiene
 * la forma de un celular, no la de una compu.
 *
 * ## Estación y tomas
 * - `lugar`: la caja de la estación en el mundo (esquina de arriba a la
 *   izquierda, ancho y alto en pantallas) y su giro, alrededor de su centro.
 * - `tomas`: dónde se queda quieta la cámara, por el **centro** de la pantalla,
 *   en coordenadas de la estación (desde la esquina de su caja) y con su giro
 *   propio, que se suma al de la estación. Lo que se lee en una toma girada se
 *   dibuja girado igual (en el CSS de la estación), así queda derecho.
 * - Una estación girada sólo tiene tomas en su centro (el giro de la caja y
 *   el de la cámara coinciden); las de varias tomas van derechas y giran la
 *   cámara toma por toma. Así la cuenta no depende de la forma de la pantalla.
 */

/** La pantalla parada: celular y tablet parada (ADR 013). */
export const VERTICAL = '(orientation: portrait)';

export type Formato = 'apaisada' | 'vertical';

export const formatos: Formato[] = ['apaisada', 'vertical'];

/**
 * Cómo llega la cámara a una toma desde la anterior.
 * - `recto`: sólo vertical, sin zoom y al mismo ritmo que el dedo (parece
 *   scroll normal).
 * - `paneo`: de costado (o en diagonal), sin zoom y a ritmo parejo, como
 *   deslizar la mirada por la mesa.
 * - `vuelo`: gira, se aleja y vuelve a 1 al llegar.
 */
export type Llegada = 'recto' | 'paneo' | 'vuelo';

type Lugar = { x: number; y: number; giro: number; ancho: number; alto: number };

type Toma = { x: number; y: number; giro: number; llegada: Llegada };

/**
 * La hoja que asoma hacia la estación anterior: su esquina (en pantallas,
 * desde la esquina de la caja de la estación) y su giro.
 */
type Asoma = { x: number; y: number; giro: number };

type Plano = { lugar: Lugar; tomas: Toma[]; asoma?: Asoma };

export type Estacion = {
  id: string;
  /** Su título: el h2 de la estación (estaciones/), o el nombre de la llegada. */
  nombre: string;
  plano: Record<Formato, Plano>;
};

/** Una estación del ADR 012: una pantalla, una toma en su centro. */
function pantalla(x: number, y: number, giro: number, llegada: Llegada, asoma?: Asoma): Plano {
  return { lugar: { x, y, giro, ancho: 1, alto: 1 }, tomas: [{ x: 0.5, y: 0.5, giro: 0, llegada }], asoma };
}

export const estaciones: Estacion[] = [
  {
    id: 'llegada',
    nombre: 'La mesa del taller',
    plano: {
      apaisada: pantalla(0, 0, 0, 'recto'),
      vertical: pantalla(0, 0, 0, 'recto'),
    },
  },
  {
    // Vertical: una fila de tres pantallas. La primera, derecho desde la
    // llegada (el título y la figura); las otras dos, de costado (las cosas
    // impresas, de a dos o tres).
    id: 'que-se-imprime',
    nombre: '¿Qué se puede imprimir?',
    plano: {
      apaisada: pantalla(0, 1.1, 0, 'recto', { x: 0.44, y: -0.18, giro: 3 }),
      vertical: {
        lugar: { x: 0, y: 1.05, giro: 0, ancho: 3, alto: 1 },
        tomas: [
          { x: 0.5, y: 0.5, giro: 0, llegada: 'recto' },
          { x: 1.5, y: 0.5, giro: 0, llegada: 'paneo' },
          { x: 2.5, y: 0.5, giro: 0, llegada: 'paneo' },
        ],
        // Asoma por la franja de abajo de la llegada, entre la hoja y las huellas.
        asoma: { x: 0.14, y: -0.155, giro: 3 },
      },
    },
  },
  {
    // Vertical: el título arriba, donde el camino se abre en dos; después la
    // cámara baja en diagonal a "Ya existe" y cruza a "Lo diseñamos".
    id: 'existe-o-se-disena',
    nombre: '¿Ya existe o hay que diseñarlo?',
    plano: {
      apaisada: pantalla(0, 2.2, 0, 'recto', { x: 0.12, y: -0.18, giro: -4 }),
      vertical: {
        lugar: { x: 1.3, y: 2.2, giro: 0, ancho: 2.2, alto: 2 },
        tomas: [
          { x: 1.2, y: 0.5, giro: 0, llegada: 'vuelo' },
          { x: 0.55, y: 1.18, giro: -5, llegada: 'vuelo' },
          { x: 1.6, y: 1.42, giro: 5, llegada: 'vuelo' },
        ],
        // Asoma por abajo de la última toma de la fila de la E2.
        asoma: { x: 1.0, y: -0.22, giro: 3 },
      },
    },
  },
  {
    // Vertical: cuatro pantallas de costado; la cámara entra por la derecha
    // (el título y el paso 1) y camina hacia la izquierda, un paso por toma,
    // bajando apenas.
    id: 'como-pedir',
    nombre: 'Cómo pedir',
    plano: {
      apaisada: pantalla(1.25, 2.6, -8, 'vuelo', { x: -0.3, y: 0.05, giro: 5 }),
      vertical: {
        // Corrida 0,25 a la derecha (igual que Aclaraciones y el cierre): con
        // la cámara alejada en x 0,5, se veía la izquierda de la plancha.
        lugar: { x: 0.25, y: 4.35, giro: 0, ancho: 4, alto: 1.2 },
        tomas: [
          { x: 3.5, y: 0.5, giro: 0, llegada: 'vuelo' },
          { x: 2.5, y: 0.55, giro: 0, llegada: 'paneo' },
          { x: 1.5, y: 0.6, giro: 0, llegada: 'paneo' },
          { x: 0.5, y: 0.65, giro: 0, llegada: 'paneo' },
        ],
        // Asoma por abajo de "Lo diseñamos" (que se ve girado 5°).
        asoma: { x: 2.45, y: -0.33, giro: -3 },
      },
    },
  },
  {
    // La sorpresa de la compu: se scrollea hacia abajo y la cámara sube.
    // Vertical: el plano derecho, y después la cámara da un cuarto de vuelta
    // y se va a la hoja de especificaciones, que está acostada en la mesa.
    id: 'aclaraciones',
    nombre: 'Aclaraciones',
    plano: {
      apaisada: pantalla(2.4, 2.0, 6, 'vuelo', { x: -0.27, y: 0.68, giro: -6 }),
      vertical: {
        lugar: { x: 0.25, y: 5.65, giro: 0, ancho: 2.7, alto: 1.2 },
        tomas: [
          { x: 0.5, y: 0.5, giro: 0, llegada: 'vuelo' },
          { x: 1.6, y: 0.6, giro: -90, llegada: 'vuelo' },
        ],
        // Asoma por abajo del último paso de "Cómo pedir".
        asoma: { x: 0.4, y: -0.22, giro: 4 },
      },
    },
  },
  {
    // Vertical: la cámara vuelve a quedar derecha para el cierre.
    id: 'pedi-tu-diseno',
    nombre: 'Pedí tu diseño',
    plano: {
      apaisada: pantalla(2.6, 3.3, 0, 'vuelo', { x: 0.5, y: -0.4, giro: 4 }),
      vertical: {
        lugar: { x: 2.45, y: 6.75, giro: 0, ancho: 1, alto: 1 },
        tomas: [{ x: 0.5, y: 0.5, giro: 0, llegada: 'vuelo' }],
        // Se ve desde la hoja de especificaciones, con la cámara girada: la
        // hoja va girada igual, así asoma derecha por el borde de abajo (el
        // de la derecha del mundo). En el celular se ve entera; en la tablet
        // parada, cortada por el borde.
        asoma: { x: -0.19, y: -0.59, giro: -87 },
      },
    },
  },
];
