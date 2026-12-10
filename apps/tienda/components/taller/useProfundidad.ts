'use client';

import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

/**
 * La profundidad del taller, en dos variables CSS sobre el contenedor: `--mx` y
 * `--my`, de -1 a 1: dónde está el mouse (0 es el centro), suavizado. Cada
 * objeto las multiplica por su propia altura en el CSS, así que JS no toca
 * ningún elemento: sólo esas variables, y el CSS sólo mueve `transform` y
 * `opacity`.
 *
 * El mouse cuenta sólo con un puntero que flota (`hover: hover`): en el celular
 * no hay mouse. Con "reducir movimiento" no se engancha nada y las variables
 * quedan en 0: la escena está completa y quieta. Al desmontar, `mm.revert()`
 * saca los listeners.
 * Se llama `use…` (no `usar…`) porque React y su lint reconocen los hooks por
 * ese prefijo: es infraestructura, va en inglés.
 *
 * `activa` (el recorrido, ADR 012): mientras valga `false`, el mouse no mueve
 * nada y la luz queda congelada donde estaba (la cámara se fue de la llegada o
 * se está scrolleando). Sin `activa`, como siempre (/a-pedido).
 */
export function useProfundidad(ref: RefObject<HTMLElement | null>, activa?: RefObject<boolean>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
      const punto = { x: 0, y: 0 };
      const pintar = () => {
        if (activa?.current === false) return; // congelada: ni el último tramo del suavizado
        el.style.setProperty('--mx', punto.x.toFixed(4));
        el.style.setProperty('--my', punto.y.toFixed(4));
      };
      const aX = gsap.quickTo(punto, 'x', { duration: 1.1, ease: 'power3', onUpdate: pintar });
      const aY = gsap.quickTo(punto, 'y', { duration: 1.1, ease: 'power3', onUpdate: pintar });

      // Relativo a la ventana: la mesa mide una pantalla.
      const mover = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || activa?.current === false) return;
        aX(gsap.utils.clamp(-1, 1, (e.clientX / window.innerWidth) * 2 - 1));
        aY(gsap.utils.clamp(-1, 1, (e.clientY / window.innerHeight) * 2 - 1));
      };
      // El mouse que sale de la ventana devuelve la escena al centro, despacio.
      const salir = () => {
        if (activa?.current === false) return;
        aX(0);
        aY(0);
      };
      window.addEventListener('pointermove', mover);
      document.documentElement.addEventListener('pointerleave', salir);
      return () => {
        window.removeEventListener('pointermove', mover);
        document.documentElement.removeEventListener('pointerleave', salir);
        el.style.removeProperty('--mx');
        el.style.removeProperty('--my');
      };
    });

    return () => mm.revert();
  }, [ref, activa]);
}
