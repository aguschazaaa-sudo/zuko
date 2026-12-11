'use client';

import { useEffect, type RefObject } from 'react';
import type { Parada } from './useCamara';

/**
 * El foco a la vista (zuco-refinar, Piso): si con Tab o Shift+Tab el foco cae
 * en algo de una estación que la cámara no está mirando (la Z escondida de
 * "Cómo pedir", "Ver la tienda" del cierre, los juegos de la llegada al volver),
 * la página scrollea hasta la parada de esa estación (`parada`, de useCamara) y
 * la cámara la lleva a la vista.
 * - Un solo `focusin` en el mundo. La estación es la `section` hija directa del
 *   mundo que contiene lo enfocado; su lugar entre las secciones es su orden en
 *   camino.ts (Recorrido las pinta en ese orden).
 * - Sólo con el foco del teclado (`:focus-visible`): un clic o un toque ya
 *   ocurren donde la cámara está mirando.
 * - La estación actual (la de la parada más cercana al scroll de ahora) no se
 *   mueve si lo enfocado ya está adentro de la pantalla.
 * - `window.scrollTo`, en el cuadro siguiente: Lenis sigue al scroll nativo, y
 *   así gana a cualquier scroll que haga el navegador por su cuenta al enfocar.
 * Con "reducir movimiento" `parada` es null: las estaciones están apiladas y el
 * navegador lleva el foco a la vista solo.
 */
export function useFocoALaVista(mundoRef: RefObject<HTMLElement | null>, parada: RefObject<Parada | null>) {
  useEffect(() => {
    const mundo = mundoRef.current;
    if (!mundo) return;
    let cuadro = 0;

    const alEnfocar = (e: FocusEvent) => {
      const irA = parada.current;
      const el = e.target;
      if (!irA || !(el instanceof Element) || !el.matches(':focus-visible')) return;

      const secciones = Array.from(mundo.children).filter((hijo) => hijo.tagName === 'SECTION');
      const i = secciones.findIndex((s) => s.contains(el));
      if (i < 0) return;

      const paradas = secciones.map((_, k) => irA(k));
      const ahora = window.scrollY;
      const actual = paradas.reduce((cerca, p, k) => (Math.abs(p - ahora) < Math.abs(paradas[cerca] - ahora) ? k : cerca), 0);
      if (i === actual) {
        const caja = el.getBoundingClientRect();
        const adentro = caja.top >= 0 && caja.left >= 0 && caja.bottom <= window.innerHeight && caja.right <= window.innerWidth;
        if (adentro) return;
      }

      const destino = Math.round(paradas[i]);
      window.cancelAnimationFrame(cuadro);
      cuadro = window.requestAnimationFrame(() => window.scrollTo(0, destino));
    };

    mundo.addEventListener('focusin', alEnfocar);
    return () => {
      mundo.removeEventListener('focusin', alEnfocar);
      window.cancelAnimationFrame(cuadro);
    };
  }, [mundoRef, parada]);
}
