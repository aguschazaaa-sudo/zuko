'use client';

import { useEffect, type RefObject } from 'react';
import Snap from 'lenis/snap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { conLenis } from '@/components/lenisActual';
import type { Camara } from './useCamara';
import { iman } from './tomas';

/**
 * El gesto en dos ejes y los imanes del recorrido (enmienda del ADR 012),
 * ajustando el Lenis de la página mientras el recorrido está montado:
 *
 * - `syncTouch`: Lenis toma el dedo (con su inercia) en vez del navegador, así
 *   el dedo y la cámara marchan con el mismo reloj (el del ticker de GSAP). Sin
 *   eso, el navegador mueve la página por su cuenta y la cámara se acomoda un
 *   cuadro después: los saltitos de algunos celulares.
 * - `virtualScroll`: cada gesto pasa por la cámara (`gesto`, gesto.ts). Si es
 *   horizontal y va hacia donde se mueve la cámara, se reescribe como scroll
 *   vertical. Lenis lee los deltas después de este callback.
 * - `lenis/snap` en modo proximidad, con un punto en cada toma (`irA`): atrae
 *   sólo si soltaste cerca. Los puntos se rehacen en cada refresh de
 *   ScrollTrigger (cambia el tamaño, se gira el teléfono).
 *
 * Al desmontar, Lenis vuelve a como estaba. Con "reducir movimiento" no hay
 * Lenis ni cámara, y esto no hace nada.
 */
export function useGestoEImanes(camara: RefObject<Camara | null>) {
  useEffect(
    () =>
      conLenis((lenis) => {
        const antes = { syncTouch: lenis.options.syncTouch, virtualScroll: lenis.options.virtualScroll };
        lenis.options.syncTouch = true;
        lenis.options.virtualScroll = (datos) => {
          const nuevo = camara.current?.gesto(datos.deltaX, datos.deltaY, lenis.scroll) ?? null;
          if (nuevo !== null) {
            datos.deltaX = 0;
            datos.deltaY = nuevo;
          }
          return antes.virtualScroll ? antes.virtualScroll(datos) : true;
        };

        const imanes = new Snap(lenis, {
          type: 'proximity',
          distanceThreshold: iman.radio,
          duration: iman.duracion,
          debounce: iman.espera,
        });
        let quitar: (() => void)[] = [];
        const poner = () => {
          quitar.forEach((q) => q());
          const cam = camara.current;
          quitar = cam ? cam.tomas.map((_, i) => imanes.add(Math.round(cam.irA(i)))) : [];
        };
        poner();
        ScrollTrigger.addEventListener('refresh', poner);

        return () => {
          ScrollTrigger.removeEventListener('refresh', poner);
          imanes.destroy();
          lenis.options.syncTouch = antes.syncTouch;
          lenis.options.virtualScroll = antes.virtualScroll;
        };
      }),
    [camara],
  );
}
