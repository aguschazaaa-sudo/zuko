'use client';

import { useEffect, useRef } from 'react';
import { huella } from '@/marca';
import { seguirPuntero } from '../comun/seguirPuntero';
import styles from './Rastros.module.css';

type Props = {
  /** `huellas`: pisadas de Zúko (naranja). `ondas`: anillos en el agua (teal). */
  que: 'huellas' | 'ondas';
};

const TOPE = 28;

/**
 * Una capa que se pone adentro de una puerta y escucha el puntero sobre la puerta
 * entera (su padre). Lo que dibuja se crea y se borra solo, fuera de React: son
 * decenas de nodos efímeros y no tienen por qué volver a pintar el hero.
 */
export default function Rastros({ que }: Props) {
  const capa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = capa.current;
    const puerta = c?.parentElement;
    if (!c || !puerta) return;
    let pie = 1;

    const poner = (el: HTMLElement) => {
      if (c.childElementCount >= TOPE) c.firstElementChild?.remove();
      el.addEventListener('animationend', () => el.remove(), { once: true });
      c.appendChild(el);
    };

    const pisar = (x: number, y: number, angulo: number, toque: boolean) => {
      if (que === 'ondas') {
        const veces = toque ? 3 : 1;
        for (let i = 0; i < veces; i++) {
          const o = document.createElement('span');
          o.className = styles.onda;
          o.style.left = `${x}px`;
          o.style.top = `${y}px`;
          o.style.animationDelay = `${i * 0.22}s`;
          poner(o);
        }
        return;
      }
      // Una pisada por paso, alternando pie izquierdo y derecho; con un toque, un par.
      const pasos = toque ? [-1, 1] : [(pie = -pie)];
      for (const lado of pasos) {
        const rad = ((angulo + 90) * Math.PI) / 180;
        const img = document.createElement('img');
        img.src = huella.tinta.src;
        img.alt = '';
        img.className = styles.pisada;
        img.style.left = `${x + Math.cos(rad) * lado * 11 - 13}px`;
        img.style.top = `${y + Math.sin(rad) * lado * 11 - 17}px`;
        img.style.transform = `rotate(${angulo + 90}deg)`;
        poner(img);
      }
    };

    return seguirPuntero(puerta, que === 'ondas' ? 90 : 44, pisar);
  }, [que]);

  return <div ref={capa} className={styles.capa} aria-hidden />;
}
