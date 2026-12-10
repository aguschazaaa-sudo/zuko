'use client';

import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

type Opciones = {
  /** Si además publica `--sc` (0 a 1): cuánto se recorrió el contenedor con el scroll. */
  scroll?: boolean;
};

/**
 * La profundidad de F1 y F2, en tres variables CSS sobre el contenedor:
 * - `--mx` y `--my`, de -1 a 1: dónde está el mouse (0 es el centro), suavizado;
 * - `--sc`, de 0 a 1: el avance del scroll (sólo con `scroll: true`).
 * Cada capa las multiplica por su propia profundidad en el CSS, así que JS no
 * toca ningún elemento: sólo esas variables, y el CSS sólo mueve `transform` y
 * `opacity`.
 *
 * El mouse cuenta sólo con un puntero que flota (`hover: hover`): en el celular
 * no hay mouse. Con "reducir movimiento" no se engancha nada y las variables
 * quedan en 0: la escena está completa y quieta. Al desmontar, `mm.revert()`
 * saca los listeners y el ScrollTrigger.
 */
export function usarProfundidad(ref: RefObject<HTMLElement | null>, { scroll = false }: Opciones = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
      const punto = { x: 0, y: 0 };
      const pintar = () => {
        el.style.setProperty('--mx', punto.x.toFixed(4));
        el.style.setProperty('--my', punto.y.toFixed(4));
      };
      const aX = gsap.quickTo(punto, 'x', { duration: 1.1, ease: 'power3', onUpdate: pintar });
      const aY = gsap.quickTo(punto, 'y', { duration: 1.1, ease: 'power3', onUpdate: pintar });

      // Relativo a la ventana: las dos escenas miden una pantalla (F1 es sticky
      // dentro de un recorrido más alto, así que su caja no sirve de referencia).
      const mover = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        aX(gsap.utils.clamp(-1, 1, (e.clientX / window.innerWidth) * 2 - 1));
        aY(gsap.utils.clamp(-1, 1, (e.clientY / window.innerHeight) * 2 - 1));
      };
      // El mouse que sale de la ventana devuelve la escena al centro, despacio.
      const salir = () => {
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

    if (scroll) {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const avance = ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => el.style.setProperty('--sc', self.progress.toFixed(4)),
        });
        return () => {
          avance.kill();
          el.style.removeProperty('--sc');
        };
      });
    }

    return () => mm.revert();
  }, [ref, scroll]);
}
