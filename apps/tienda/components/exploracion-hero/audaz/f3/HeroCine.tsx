'use client';

import { useLayoutEffect, useRef } from 'react';
import LogoEsquina from '../f34-comun/LogoEsquina';
import { armarCamara } from './camara';
import Creditos from './Creditos';
import Entradas from './Entradas';
import FiguraEnEscena from './FiguraEnEscena';
import Sala from './Sala';
import styles from './HeroCine.module.css';

/**
 * F3 · La figura de cine (ronda 3 del hero, 2026-12-10).
 *
 * Trabajo del visitante: entender en un golpe de vista que esto es una figura
 * impresa de verdad, y entrar a la tienda o pedir la suya.
 * El hero es el producto en escala de cine: la figura enorme en su pedestal, bajo
 * el haz del proyector, con el título al costado (nunca detrás de la figura),
 * las acciones como entradas y los créditos al pie, como un póster.
 * Recursos: la figura 3D (saluda = bienvenida) y la huella (avanzar) en los
 * talones de las entradas. Lo demás es ilustración propia: sala, haz, pedestal,
 * candilejas.
 */
export default function HeroCine() {
  const hero = useRef<HTMLElement>(null);

  // useLayoutEffect y no useEffect: el pin de ScrollTrigger envuelve la sección en
  // un div propio. Si React la desmonta (un hot reload, un cambio de página) con el
  // envoltorio puesto, falla el removeChild. La limpieza de un layout effect corre
  // antes de que React saque los nodos, así el pin ya se deshizo.
  useLayoutEffect(() => {
    if (!hero.current) return;
    return armarCamara(hero.current);
  }, []);

  return (
    <>
      <section ref={hero} className={styles.hero} aria-label="Bienvenida">
        <Sala />
        <div className={styles.marco}>
          <LogoEsquina color="crema" className={styles.logo} />
          <div className={styles.cabeza} data-cabeza>
            <h2 className={styles.titulo}>
              <span>La estrella</span> <span>de tu</span> <span>estante.</span>
            </h2>
            <p className={styles.bajada}>Figuras impresas en 3D, con diseño a pedido.</p>
          </div>
          <div className={styles.lugarFigura}>
            <FiguraEnEscena />
          </div>
          <Entradas className={styles.acciones} />
          <Creditos className={styles.creditos} />
        </div>
      </section>
      {/* Lo que sigue al soltar la página (en la home, el resto de la tienda). */}
      <div className={styles.despues}>
        <p>Acá sigue la home.</p>
      </div>
    </>
  );
}
