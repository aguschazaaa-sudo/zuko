'use client';

import { useRef, type CSSProperties } from 'react';
import ObjetosDeLaMesa from '@/components/taller/ObjetosDeLaMesa';
import Plancha, { Penumbra } from '@/components/taller/Plancha';
import { MarcasDePlancha } from '@/components/taller/Rastros';
import { useProfundidad } from '@/components/taller/useProfundidad';
import Estacion from './Estacion';
import Huellas from './Huellas';
import { estaciones, tamanoDelMundo } from './camino';
import { useCamara } from './useCamara';
import { useTiron } from './useTiron';
import styles from './Recorrido.module.css';

const mundoCompu = tamanoDelMundo('compu');
const mundoCelu = tamanoDelMundo('celu');

// Números de las reglas: alcanzan para el mundo más grande que se espera (11 000
// px de ancho en una pantalla de 2560; las estaciones apiladas de "reducir
// movimiento" en una de 1440 de alto). Lo que sobra lo recorta la regla.
const NUMEROS = { x: 120, y: 100 };

/**
 * El recorrido del taller (ADR 012, tarea 1: el motor), en /exploracion/recorrido
 * mientras se arma. Trabajo del visitante: entender qué se puede pedir y cómo,
 * bajando con el scroll; la página termina en "Pedí tu diseño".
 *
 * Un marco fijo de una pantalla (con la penumbra del borde, que no se mueve) y
 * adentro el mundo: la plancha de corte entera, las huellas entre estaciones y
 * las seis estaciones. La cámara (useCamara) mueve sólo el mundo.
 * - La llegada es la mesa usada (lo de /exploracion/mesa-usada): los mismos
 *   objetos que HeroMesa (ObjetosDeLaMesa), con sus marcas, sobre la plancha
 *   del mundo. Las reglas de la plancha empiezan en su esquina, como allá.
 * - La luz de la lámpara sigue al mouse sólo con la cámara quieta en la
 *   llegada (`lampara`).
 * - Si nadie scrollea, la mesa da un tirón (useTiron).
 * Recursos del castor: Zúko saluda en la llegada (bienvenida) y las huellas
 * (avanzar) llevan de una estación a la otra.
 * Con "reducir movimiento": sin cámara ni tirón, las estaciones se apilan como
 * una página que baja (CSS).
 */
export default function Recorrido() {
  const marco = useRef<HTMLDivElement>(null);
  const mundo = useRef<HTMLDivElement>(null);
  const llegada = useRef<HTMLElement>(null);
  const lampara = useRef(true);
  useCamara(marco, mundo, lampara);
  useTiron(mundo);
  useProfundidad(llegada, lampara);

  const tamano = {
    '--ancho': mundoCompu.ancho,
    '--alto': mundoCompu.alto,
    '--ancho-celu': mundoCelu.ancho,
    '--alto-celu': mundoCelu.alto,
  } as CSSProperties;

  return (
    <div className={styles.recorrido}>
      <div ref={marco} className={styles.marco}>
        <Penumbra className={styles.penumbra} />
        <div ref={mundo} className={styles.mundo} style={tamano}>
          <div className={styles.plancha}>
            <Plancha numeros={NUMEROS} penumbra={false} />
          </div>
          <Huellas />
          {estaciones.map((estacion, i) =>
            i === 0 ? (
              <Estacion key={estacion.id} estacion={estacion} orden={i} ref={llegada} className={styles.llegada}>
                <MarcasDePlancha />
                <ObjetosDeLaMesa conRastros />
              </Estacion>
            ) : (
              <Estacion key={estacion.id} estacion={estacion} orden={i} />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
