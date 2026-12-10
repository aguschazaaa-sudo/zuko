'use client';

import { useEffect, useRef } from 'react';
import { huella } from '@/marca';
import { caminoDePisadas, lugarDeGota } from './rastroSolo';
import { seguirPuntero } from './seguirPuntero';
import styles from './Rastros.module.css';

type Props = {
  /** `huellas`: pisadas de Zúko (naranja). `ondas`: anillos en el agua (teal). */
  que: 'huellas' | 'ondas';
};

const TOPE = 28;
/** Modo celular: cada cuánto pisa Zúko cuando camina solo (unas diez pisadas: ~2,4 s). */
const RITMO_PASO = 240;
/** Modo celular: el descanso entre un paseo y otro, si la puerta sigue llamando. */
const DESCANSO = 1600;
/** Modo celular: cada cuánto cae una gota, y cuánto tarda en tocar el agua. */
const RITMO_GOTA = 900;
const CAIDA = 300;

/**
 * Una capa que se pone adentro de una puerta y escucha el puntero sobre la puerta
 * entera (su padre). Lo que dibuja se crea y se borra solo, fuera de React: son
 * decenas de nodos efímeros y no tienen por qué volver a pintar el hero.
 *
 * Sin puntero (modo celular, `llamarSolo`): cuando la puerta tiene
 * `data-llamada="auto"`, dibuja un recorrido programado (Zúko camina, o caen
 * gotas) hasta que la puerta deja de llamar. Con `data-llamada="dedo"` no dibuja
 * solo: responde al dedo, como siempre.
 */
export default function Rastros({ que }: Props) {
  const capa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = capa.current;
    const puerta = c?.parentElement;
    if (!c || !puerta) return;
    let pie = 1;
    let gotas = 0; // qué lugar de la ronda le toca a la próxima gota

    const relojes = new Set<number>();
    const despues = (ms: number, hacer: () => void) => {
      const id = window.setTimeout(() => {
        relojes.delete(id);
        hacer();
      }, ms);
      relojes.add(id);
    };
    const callar = () => {
      relojes.forEach((id) => window.clearTimeout(id));
      relojes.clear();
    };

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

    // Una gota que cae y, al tocar el agua, abre las ondas (como un toque).
    const gotear = (x: number, y: number) => {
      const g = document.createElement('span');
      g.className = styles.gota;
      g.style.left = `${x}px`;
      g.style.top = `${y}px`;
      poner(g);
      despues(CAIDA, () => pisar(x, y, -90, true));
    };

    const angosto = () => window.matchMedia('(max-width: 760px)').matches;

    const pasear = () => {
      const pisadas = caminoDePisadas(c.clientWidth, c.clientHeight, angosto());
      pisadas.forEach((p, i) => despues(i * RITMO_PASO, () => pisar(p.x, p.y, p.angulo, false)));
      despues(pisadas.length * RITMO_PASO + DESCANSO, pasear);
    };

    const llover = () => {
      const { x, y } = lugarDeGota(gotas++, c.clientWidth, c.clientHeight, angosto());
      gotear(x, y);
      despues(RITMO_GOTA, llover);
    };

    // La puerta llama sola: arranca el recorrido; deja de llamar: se corta (lo ya
    // dibujado se borra solo).
    const escuchar = () => {
      callar();
      if (puerta.getAttribute('data-llamada') !== 'auto') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      despues(150, que === 'ondas' ? llover : pasear);
    };
    const observador = new MutationObserver(escuchar);
    observador.observe(puerta, { attributes: true, attributeFilter: ['data-llamada'] });

    const soltar = seguirPuntero(puerta, que === 'ondas' ? 90 : 44, pisar);
    return () => {
      observador.disconnect();
      callar();
      soltar();
    };
  }, [que]);

  return <div ref={capa} className={styles.capa} aria-hidden />;
}
