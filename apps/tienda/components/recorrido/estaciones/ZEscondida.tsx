'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './ZEscondida.module.css';

/** Cuánto dura el brillo, en ms. */
const BRILLA_MS = 1200;

// Los tres cortes: el de arriba, la diagonal y el de abajo, un poco torcidos,
// como hechos a mano con el cúter (30 × 30).
const cortes = ['M5 6.5 L25 5.5', 'M24 7.5 L7 24', 'M6 25 L26 24'];

/**
 * Easter egg del recorrido (ADR 012, tarea 4): tres cortes de cúter que forman
 * una Z, en un rincón de "Cómo pedir". Mientras el mouse o el foco del teclado
 * siguen encima, titila en loop (CSS); al tocarla, brilla un momento. Que se
 * descubra, no que se anuncie: el nombre dice lo que es a la vista (unos
 * cortes), no que es una Z.
 */
export default function ZEscondida({ className }: { className?: string }) {
  const [brilla, setBrilla] = useState(false);
  const apagar = useRef(0);
  useEffect(() => () => window.clearTimeout(apagar.current), []);

  const brillar = () => {
    setBrilla(true);
    window.clearTimeout(apagar.current);
    apagar.current = window.setTimeout(() => setBrilla(false), BRILLA_MS);
  };

  const clases = [styles.z, brilla ? styles.brilla : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={clases}
      aria-label="Unos cortes de cúter en la plancha"
      onClick={brillar}
    >
      <svg viewBox="0 0 30 30" className={styles.dibujo} aria-hidden focusable="false">
        {cortes.map((d) => (
          <g key={d}>
            <path className={styles.filo} d={d} />
            <path className={styles.linea} d={d} />
            <path className={styles.luz} d={d} />
          </g>
        ))}
      </svg>
    </button>
  );
}
