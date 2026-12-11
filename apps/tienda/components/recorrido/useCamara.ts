'use client';

import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { VERTICAL, type Formato } from './camino';
import { scrollPorPaneo, scrollPorVuelo, tomasDelMundo, zoomMinimo, type TomaDelMundo } from './tomas';

gsap.registerPlugin(ScrollTrigger);

type Toma = { x: number; y: number; giro: number; zoom: number };

/**
 * La cámara armada: las tomas del formato de ahora y dónde se queda quieta en
 * cada una, en px de scroll de la ventana (`irA`, por el orden de las tomas).
 */
export type Camara = { tomas: TomaDelMundo[]; irA: (toma: number) => number };

/**
 * La cámara del recorrido (ADR 012 y 013): el marco queda fijo (pin) y el
 * scroll mueve el mundo entero, una sola capa con `transform`, de toma en
 * toma. Sin snap: si soltás a mitad de camino, queda ahí (R1).
 *
 * - El formato lo elige la forma de la pantalla (`VERTICAL`, camino.ts): la
 *   compu, la notebook y la tablet acostada hacen el camino `apaisada`; el
 *   celular y la tablet parada, el `vertical`. Girar el teléfono rearma todo.
 * - Una línea de tiempo con un tramo por toma (tomas.ts), guiada por el scroll
 *   (`scrub: true`: Lenis ya suaviza, y un segundo suavizado despegaría los
 *   tramos rectos del dedo). Los `recto` duran lo que bajan, así la mesa se
 *   corre a la par del scroll, como una página; los `paneo`, `scrollPorPaneo`
 *   pantallas a ritmo parejo; los `vuelo`, `scrollPorVuelo` pantallas.
 * - La línea de tiempo trabaja en unidades de pantalla y `pintar` las pasa a
 *   píxeles con el tamaño del marco, que se vuelve a medir en cada refresh
 *   (`invalidateOnRefresh`).
 * - Mientras la cámara no está quieta en la llegada, `lampara` vale false y la
 *   luz del mouse se congela (useProfundidad).
 * - `will-change: transform` sólo mientras se scrollea: el navegador pinta el
 *   mundo en su capa a escala 1 (el zoom nunca pasa de 1, así no se ve borroso)
 *   y, al frenar, lo repinta nítido a la escala en que quedó.
 * - Devuelve la cámara armada (`Camara`), o null mientras no hay: la usa
 *   useFocoALaVista.
 * Con "reducir movimiento" no se crea nada: el CSS apila las estaciones.
 */
export function useCamara(
  marcoRef: RefObject<HTMLElement | null>,
  mundoRef: RefObject<HTMLElement | null>,
  lampara: RefObject<boolean>,
): RefObject<Camara | null> {
  const armada = useRef<Camara | null>(null);

  useEffect(() => {
    const marco = marcoRef.current;
    const mundo = mundoRef.current;
    if (!marco || !mundo) return;
    const mm = gsap.matchMedia();

    mm.add({ vertical: VERTICAL, movimiento: '(prefers-reduced-motion: no-preference)' }, (contexto) => {
      if (!contexto.conditions?.movimiento) return;
      const formato: Formato = contexto.conditions.vertical ? 'vertical' : 'apaisada';
      const tomas = tomasDelMundo(formato);

      let W = 0;
      let H = 0;
      const medir = () => {
        W = marco.clientWidth;
        H = marco.clientHeight;
      };
      const cam: Toma = { x: tomas[0].x, y: tomas[0].y, giro: tomas[0].giro, zoom: 1 };

      // (x, y) es el punto del mundo que queda en el centro del marco. Primero
      // se lo lleva al origen, después se gira y se aleja, y al final se lo
      // pone en el centro (transform-origin: 0 0).
      const pintar = () => {
        const px = cam.x * W;
        const py = cam.y * H;
        mundo.style.transform =
          `translate3d(${(W / 2).toFixed(2)}px, ${(H / 2).toFixed(2)}px, 0) ` +
          `rotate(${(-cam.giro).toFixed(3)}deg) scale(${cam.zoom.toFixed(4)}) ` +
          `translate3d(${(-px).toFixed(2)}px, ${(-py).toFixed(2)}px, 0)`;
      };

      const camara = gsap.timeline({ paused: true, onUpdate: pintar });
      // fromTo con los valores del camino: cada tramo es el mismo aunque se
      // salte de golpe a la mitad (recargar scrolleado, arrastrar la barra).
      const tramo = (desde: Partial<Toma>, hasta: Partial<Toma>, duracion: number, ease: string, donde?: string) =>
        camara.fromTo(cam, desde, { ...hasta, duration: duracion, ease, immediateRender: false }, donde);

      // El tiempo de cada parada en la línea de tiempo: la primera en 0 y cada
      // toma donde termina su tramo.
      const tiempos = [0];
      tomas.slice(1).forEach((b, i) => {
        const a = tomas[i];
        const desde = { x: a.x, y: a.y, giro: a.giro };
        const hasta = { x: b.x, y: b.y, giro: b.giro };
        if (b.llegada === 'recto') {
          tramo(desde, hasta, Math.abs(b.y - a.y), 'none');
        } else if (b.llegada === 'paneo') {
          tramo(desde, hasta, scrollPorPaneo, 'none');
        } else {
          const d = scrollPorVuelo[formato];
          tramo(desde, hasta, d, 'power2.inOut');
          // Se aleja hasta la mitad del vuelo y vuelve a 1 al llegar (empieza
          // suave, así lo que se ve nunca sale de la plancha).
          tramo({ zoom: 1 }, { zoom: zoomMinimo[formato] }, d / 2, 'sine.inOut', '<');
          tramo({ zoom: zoomMinimo[formato] }, { zoom: 1 }, d / 2, 'sine.inOut', '>');
        }
        tiempos.push(camara.duration());
      });

      let moviendo = false;
      const frenar = () => {
        moviendo = false;
        mundo.style.willChange = '';
      };

      const pin = ScrollTrigger.create({
        trigger: marco,
        pin: marco,
        start: 'top top',
        end: () => {
          medir();
          return `+=${Math.round(camara.duration() * H)}`;
        },
        scrub: true,
        animation: camara,
        invalidateOnRefresh: true,
        onRefresh: () => {
          medir();
          pintar();
        },
        onUpdate: (self) => {
          lampara.current = self.progress < 0.001;
          if (!moviendo) {
            moviendo = true;
            mundo.style.willChange = 'transform';
          }
        },
      });
      ScrollTrigger.addEventListener('scrollEnd', frenar);
      // El scroll recorre la línea de tiempo de punta a punta, a ritmo parejo
      // (scrub): el tiempo de la parada, sobre el total, es su lugar en el pin.
      // Se lee en el momento: después de un refresh, start y end ya cambiaron.
      armada.current = {
        tomas,
        irA: (i) => pin.start + (tiempos[i] / camara.duration()) * (pin.end - pin.start),
      };

      medir();
      pintar();

      return () => {
        armada.current = null;
        ScrollTrigger.removeEventListener('scrollEnd', frenar);
        mundo.style.transform = '';
        mundo.style.willChange = '';
        lampara.current = true;
      };
    });

    return () => mm.revert();
  }, [marcoRef, mundoRef, lampara]);

  return armada;
}
