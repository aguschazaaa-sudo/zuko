'use client';

import { useEffect, type RefObject } from 'react';
import type { Camara } from './useCamara';

/**
 * El foco a la vista (zuco-refinar, Piso): si con Tab o Shift+Tab el foco cae
 * en algo que la cámara no está mirando (la Z escondida de "Cómo pedir", "Ver
 * la tienda" del cierre, los juegos de la llegada al volver), la página
 * scrollea hasta la toma que lo muestra y la cámara lo lleva a la vista.
 * - Un solo `focusin` en el mundo. La estación es la `section` hija directa del
 *   mundo que contiene lo enfocado; su lugar entre las secciones es su orden en
 *   camino.ts (Recorrido las pinta en ese orden).
 * - Si la estación tiene varias tomas (vertical, ADR 013), va a la más cercana
 *   a lo enfocado: su centro se pasa a coordenadas del mundo deshaciendo el
 *   `transform` de la cámara.
 * - Sólo con el foco del teclado (`:focus-visible`): un clic o un toque ya
 *   ocurren donde la cámara está mirando.
 * - Si lo enfocado ya está adentro de la pantalla, no se mueve nada.
 * - `window.scrollTo`, en el cuadro siguiente: Lenis sigue al scroll nativo, y
 *   así gana a cualquier scroll que haga el navegador por su cuenta al enfocar.
 * Con "reducir movimiento" no hay cámara (null): las estaciones están apiladas
 * y el navegador lleva el foco a la vista solo.
 */
export function useFocoALaVista(mundoRef: RefObject<HTMLElement | null>, camara: RefObject<Camara | null>) {
  useEffect(() => {
    const mundo = mundoRef.current;
    if (!mundo) return;
    let cuadro = 0;

    const alEnfocar = (e: FocusEvent) => {
      const cam = camara.current;
      const el = e.target;
      if (!cam || !(el instanceof Element) || !el.matches(':focus-visible')) return;

      // Se compara con el marco, no con la ventana: el marco mide 100svh y, con
      // la barra del navegador escondida, la ventana es más alta que él.
      const caja = el.getBoundingClientRect();
      const marco = mundo.parentElement!.getBoundingClientRect();
      const adentro =
        caja.top >= marco.top && caja.left >= marco.left && caja.bottom <= marco.bottom && caja.right <= marco.right;
      if (adentro) return;

      const secciones = Array.from(mundo.children).filter((hijo) => hijo.tagName === 'SECTION');
      const estacion = secciones.findIndex((s) => s.contains(el));
      if (estacion < 0) return;

      // El centro de lo enfocado, en el mundo (unidades de pantalla): se deshace
      // la cámara (el mundo arranca en la esquina del marco, origen 0 0).
      const camaraAhora = new DOMMatrix(getComputedStyle(mundo).transform);
      const punto = camaraAhora.inverse().transformPoint(
        new DOMPoint(caja.left + caja.width / 2 - marco.left, caja.top + caja.height / 2 - marco.top),
      );
      const wx = punto.x / marco.width;
      const wy = punto.y / marco.height;

      let mejor = -1;
      let distancia = Infinity;
      cam.tomas.forEach((toma, i) => {
        if (toma.estacion !== estacion) return;
        const d = Math.hypot((toma.x - wx) * marco.width, (toma.y - wy) * marco.height);
        if (d < distancia) {
          distancia = d;
          mejor = i;
        }
      });
      if (mejor < 0) return;

      const destino = Math.round(cam.irA(mejor));
      window.cancelAnimationFrame(cuadro);
      cuadro = window.requestAnimationFrame(() => window.scrollTo(0, destino));
    };

    mundo.addEventListener('focusin', alEnfocar);
    return () => {
      mundo.removeEventListener('focusin', alEnfocar);
      window.cancelAnimationFrame(cuadro);
    };
  }, [mundoRef, camara]);
}
