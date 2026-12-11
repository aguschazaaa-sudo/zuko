'use client';

import { useRef, type CSSProperties } from 'react';
import ObjetosDeLaMesa from '@/components/taller/ObjetosDeLaMesa';
import Plancha, { Penumbra } from '@/components/taller/Plancha';
import { MarcasDePlancha } from '@/components/taller/Rastros';
import { useProfundidad } from '@/components/taller/useProfundidad';
import Estacion from './Estacion';
import Huellas from './Huellas';
import { contenidos } from './estaciones';
import { estaciones } from './camino';
import { tamanoDelMundo } from './tomas';
import { useCamara } from './useCamara';
import { useFocoALaVista } from './useFocoALaVista';
import { useGestoEImanes } from './useGestoEImanes';
import { useTiron } from './useTiron';
import styles from './Recorrido.module.css';

const mundoApaisado = tamanoDelMundo('apaisada');
const mundoVertical = tamanoDelMundo('vertical');

/**
 * El recorrido del taller (ADR 012): la página /a-pedido. Trabajo del
 * visitante: entender qué se puede pedir y cómo, bajando con el scroll; la
 * página termina en "Pedí tu diseño".
 *
 * Un marco fijo de una pantalla (con la penumbra del borde, que no se mueve) y
 * adentro el mundo: la plancha de corte entera, las huellas entre estaciones y
 * las seis estaciones. La cámara (useCamara) mueve sólo el mundo.
 * - Llegada desde la home: "Pedir un diseño" decanta la pantalla al teal
 *   (inicio/piezas/Decantado.module.css) y el recorrido arranca de ese mismo
 *   teal liso (el marco): lo impreso de la plancha entra barriendo y después
 *   llegan los objetos, uno por uno (CSS, en el primer pintado; ver `.llegada`
 *   en Recorrido.module.css). Cargada directo, hace lo mismo.
 * - La llegada es la mesa usada: los objetos de la mesa (ObjetosDeLaMesa), con
 *   las marcas de la plancha, sobre la plancha del mundo, cuyas reglas
 *   empiezan en su esquina.
 * - La luz de la lámpara sigue al mouse sólo con la cámara quieta en la
 *   llegada (`lampara`).
 * - Si nadie scrollea, la mesa da un tirón (useTiron).
 * - Si el teclado lleva el foco a otra estación, la cámara va a buscarla
 *   (useFocoALaVista, con las tomas de useCamara).
 * - Compu y tablet acostada hacen el camino `apaisada`; celular y tablet
 *   parada, el `vertical`, con varias tomas por estación (camino.ts, ADR 013).
 * - Las estaciones 2 a 6 (tarea 3): su contenido y su hoja que asoma están en
 *   estaciones/ (`contenidos`, por el id de camino.ts).
 * Recursos del castor: Zúko saluda en la llegada (bienvenida), Zúko contento
 * en el cierre (recomienda) y las huellas (avanzar) llevan de una estación a la
 * otra y unen los pasos de "Cómo pedir".
 * Easter eggs (tarea 4): en la llegada, los de ObjetosDeLaMesa
 * (taller/juegos/); en Cómo pedir, la Z escondida; y escribir "zuko" hace saltar
 * las cosas impresas de la estación 2 (estaciones/MesaQueSalta).
 * Con "reducir movimiento": sin cámara ni tirón, las estaciones se apilan como
 * una página que baja (CSS).
 */
export default function Recorrido() {
  const marco = useRef<HTMLDivElement>(null);
  const mundo = useRef<HTMLDivElement>(null);
  const llegada = useRef<HTMLElement>(null);
  const lampara = useRef(true);
  const camara = useCamara(marco, mundo, lampara);
  useFocoALaVista(mundo, camara);
  useGestoEImanes(camara);
  useTiron(mundo);
  useProfundidad(llegada, lampara);

  const tamano = {
    '--mundo-ancho': mundoApaisado.ancho,
    '--mundo-alto': mundoApaisado.alto,
    '--mundo-ancho-v': mundoVertical.ancho,
    '--mundo-alto-v': mundoVertical.alto,
  } as CSSProperties;

  return (
    <div className={styles.recorrido}>
      <div ref={marco} className={styles.marco}>
        <Penumbra className={styles.penumbra} />
        <div ref={mundo} className={styles.mundo} style={tamano}>
          <div className={styles.plancha}>
            <Plancha />
          </div>
          <Huellas />
          {estaciones.map((estacion, i) =>
            i === 0 ? (
              <Estacion key={estacion.id} estacion={estacion} orden={i} ref={llegada} className={styles.llegada}>
                <MarcasDePlancha />
                <ObjetosDeLaMesa />
              </Estacion>
            ) : (
              <Estacion key={estacion.id} estacion={estacion} orden={i} asoma={contenidos[estacion.id]?.asoma}>
                {contenidos[estacion.id]?.cuerpo}
              </Estacion>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
