'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import styles from './Deslizable.module.css';

/** Cuánto hay que correrla (px) para que al soltar se vaya. */
const umbral = 90;
/** Menos que esto es un toque con pulso, no un arrastre. */
const arranque = 8;

function limpiar(hoja: HTMLElement) {
  for (const marca of ['data-arrastra', 'data-lado', 'data-listo']) hoja.removeAttribute(marca);
  hoja.style.removeProperty('translate');
}

// Correr algo de costado para sacarlo, con el dedo o con el mouse. Es un atajo: quien lo
// usa también pone un botón. Mueve el DOM directo, sin pasar por React en cada píxel.
export default function Deslizable({ alSacar, children }: { alSacar: () => void; children: ReactNode }) {
  const gesto = useRef<{ x: number; dx: number; corre: boolean } | null>(null);

  function apoyar(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
    gesto.current = { x: e.clientX, dx: 0, corre: false };
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g) return;
    if (e.buttons === 0) {
      gesto.current = null; // soltó afuera antes de empezar a correrla
      return;
    }
    const hoja = e.currentTarget;
    g.dx = e.clientX - g.x;
    if (!g.corre) {
      if (Math.abs(g.dx) < arranque) return;
      g.corre = true;
      hoja.setPointerCapture(e.pointerId);
      hoja.setAttribute('data-arrastra', '');
    }
    hoja.style.setProperty('translate', `${g.dx}px`);
    hoja.setAttribute('data-lado', g.dx < 0 ? 'izq' : 'der');
    hoja.toggleAttribute('data-listo', Math.abs(g.dx) >= umbral);
  }

  function soltar(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    gesto.current = null;
    if (!g?.corre) return;
    const hoja = e.currentTarget;
    if (Math.abs(g.dx) < umbral) {
      limpiar(hoja);
      return;
    }
    hoja.removeAttribute('data-arrastra');
    hoja.style.setProperty('translate', g.dx < 0 ? '-115%' : '115%');
    window.setTimeout(alSacar, 170); // un reloj y no transitionend: con movimiento reducido no hay
  }

  function cancelar(e: PointerEvent<HTMLDivElement>) {
    gesto.current = null;
    limpiar(e.currentTarget);
  }

  return (
    <div className={styles.hueco}>
      <div
        className={styles.hoja}
        onPointerDown={apoyar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={cancelar}
      >
        {children}
      </div>
      <div className={styles.detras} aria-hidden>
        <span>Sacar</span>
      </div>
    </div>
  );
}
