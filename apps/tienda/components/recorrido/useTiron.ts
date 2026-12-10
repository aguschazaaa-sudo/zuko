'use client';

import { useEffect, type RefObject } from 'react';

const PRIMERO_MS = 2500;
const ENTRE_MS = 6000;
const VECES = 2;

/**
 * El tirón del recorrido (ADR 012, R2): si a los 2,5 s la página sigue arriba
 * de todo y nadie scrolleó, la mesa da un tirón corto hacia arriba y vuelve,
 * como diciendo "hay más abajo". Se repite como mucho dos veces, separadas 6 s,
 * y se apaga para siempre al primer scroll.
 *
 * JS sólo prende el atributo `data-tiron` en el mundo; el movimiento es una
 * animación CSS sobre `translate` (Recorrido.module.css), que se suma al
 * `transform` de la cámara sin pisarlo. Con "reducir movimiento" no se arma
 * nada (y globals.css apaga la animación igual).
 */
export function useTiron(mundoRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const mundo = mundoRef.current;
    if (!mundo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (window.scrollY > 0) return; // llegó ya scrolleada (recarga): no hace falta

    let veces = 0;
    let espera = 0;
    // El primer scroll apaga los que faltan; si hay uno en el aire, termina solo.
    const apagar = () => {
      veces = VECES;
      window.clearTimeout(espera);
      window.removeEventListener('scroll', apagar);
    };
    const tirar = () => {
      if (window.scrollY > 0) return apagar();
      veces += 1;
      mundo.dataset.tiron = '';
    };
    // Al terminar, se saca el atributo (así puede volver a correr) y se agenda el próximo.
    // Las animaciones de adentro del mundo también avisan: sólo cuenta la suya.
    const termino = (e: AnimationEvent) => {
      if (e.target !== mundo) return;
      delete mundo.dataset.tiron;
      if (veces < VECES) espera = window.setTimeout(tirar, ENTRE_MS);
    };

    window.addEventListener('scroll', apagar, { passive: true });
    mundo.addEventListener('animationend', termino);
    espera = window.setTimeout(tirar, PRIMERO_MS);
    return () => {
      apagar();
      mundo.removeEventListener('animationend', termino);
      delete mundo.dataset.tiron;
    };
  }, [mundoRef]);
}
