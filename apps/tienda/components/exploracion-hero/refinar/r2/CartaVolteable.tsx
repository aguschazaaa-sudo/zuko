'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { poseSegun, stickers } from '@/marca';
import Orbita from '../comun/Orbita';
import styles from './CartaVolteable.module.css';

/**
 * La tarjeta que se da vuelta (receta "Card que se voltea"): de frente, el dibujo
 * (Zúko saluda, el sticker); de dorso, la figura (la órbita). Al rato de entrar se
 * da vuelta sola, una vez: ése es el "del dibujo a la figura" contado con movimiento.
 * Después, se da vuelta cuando la tocás. Al hover se hamaca (receta "Hamaca").
 * Con "reducir movimiento" no hay vuelta automática: queda mostrando la figura.
 */
export default function CartaVolteable() {
  const [volteada, setVolteada] = useState(false);
  const tocada = useRef(false);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Apenas termina de caer (animación `cae`, 0,1 s + 1,1 s); el título rebota después (HeroR2).
      const vuelta = gsap.delayedCall(1.3, () => {
        if (!tocada.current) setVolteada(true);
      });
      return () => vuelta.kill();
    });
    mm.add('(prefers-reduced-motion: reduce)', () => {
      if (!tocada.current) setVolteada(true);
    });
    return () => mm.revert();
  }, []);

  const darVuelta = () => {
    tocada.current = true;
    setVolteada((antes) => !antes);
  };

  return (
    <div className={styles.colgante}>
      <button
        type="button"
        className={styles.carta}
        onClick={darVuelta}
        aria-pressed={volteada}
        aria-label="Dar vuelta la tarjeta: el dibujo de Zúko de un lado, la figura en 3D del otro"
      >
        <span className={`${styles.giro} ${volteada ? styles.volteada : ''}`}>
          <span className={`${styles.cara} ${styles.frente}`}>
            <span className={`${styles.foto} ${styles.fotoDibujo}`}>
              <Image
                src={stickers.color[poseSegun.bienvenida]}
                alt=""
                className={styles.sticker}
                loading="eager"
              />
            </span>
            <span className={styles.leyenda}>El dibujo</span>
          </span>
          <span className={`${styles.cara} ${styles.dorso}`}>
            <span className={styles.foto}>
              <Orbita className={styles.orbita} etiqueta="Zúko en 3D, dando una vuelta" />
            </span>
            <span className={styles.leyenda}>La figura</span>
          </span>
        </span>
      </button>
      <p className={styles.pista}>Tocala para darla vuelta.</p>
    </div>
  );
}
