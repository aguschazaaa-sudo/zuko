'use client';

import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CORTE_CELU, estaciones, scrollPorVuelo, zoomMinimo, type Modo } from './camino';

gsap.registerPlugin(ScrollTrigger);

type Toma = { x: number; y: number; giro: number; zoom: number };

/** Dónde queda la cámara quieta en la estación `i` (orden de camino.ts), en px de scroll de la ventana. */
export type Parada = (i: number) => number;

/**
 * La cámara del recorrido (ADR 012): el marco queda fijo (pin) y el scroll
 * mueve el mundo entero, una sola capa con `transform`, de estación en
 * estación. Sin snap: si soltás a mitad de camino, queda ahí (R1).
 *
 * - Una línea de tiempo con un tramo por estación, guiada por el scroll
 *   (`scrub: true`: Lenis ya suaviza, y un segundo suavizado despegaría los
 *   tramos rectos del dedo). Los tramos `recto` duran lo que bajan, así la
 *   mesa se corre a la par del scroll, como una página; los `vuelo` duran
 *   `scrollPorVuelo` pantallas.
 * - La línea de tiempo trabaja en unidades de pantalla (las de camino.ts) y
 *   `pintar` las pasa a píxeles con el tamaño del marco, que se vuelve a medir
 *   en cada refresh (`invalidateOnRefresh`): girar el teléfono no rompe nada.
 * - Mientras la cámara no está quieta en la llegada, `lampara` vale false y la
 *   luz del mouse se congela (useProfundidad).
 * - `will-change: transform` sólo mientras se scrollea: el navegador pinta el
 *   mundo en su capa a escala 1 (el zoom nunca pasa de 1, así no se ve borroso)
 *   y, al frenar, lo repinta nítido a la escala en que quedó.
 * - Devuelve `parada`: dónde se queda quieta la cámara en cada estación, en
 *   scroll de la ventana (el `start` del pin más el tiempo de la parada en la
 *   línea de tiempo, pasado a scroll). Lo usa useFocoALaVista. Vale `null`
 *   mientras no hay cámara.
 * Con "reducir movimiento" no se crea nada: el CSS apila las estaciones.
 */
export function useCamara(
  marcoRef: RefObject<HTMLElement | null>,
  mundoRef: RefObject<HTMLElement | null>,
  lampara: RefObject<boolean>,
): RefObject<Parada | null> {
  const parada = useRef<Parada | null>(null);

  useEffect(() => {
    const marco = marcoRef.current;
    const mundo = mundoRef.current;
    if (!marco || !mundo) return;
    const mm = gsap.matchMedia();

    mm.add({ celu: CORTE_CELU, movimiento: '(prefers-reduced-motion: no-preference)' }, (contexto) => {
      if (!contexto.conditions?.movimiento) return;
      const modo: Modo = contexto.conditions.celu ? 'celu' : 'compu';

      let W = 0;
      let H = 0;
      const medir = () => {
        W = marco.clientWidth;
        H = marco.clientHeight;
      };
      const inicio = estaciones[0].camara[modo];
      const cam: Toma = { ...inicio, zoom: 1 };

      // Primero se lleva el punto mirado al origen, después se gira y se aleja,
      // y al final se lo pone en el centro del marco (transform-origin: 0 0).
      const pintar = () => {
        const px = (cam.x + 0.5) * W;
        const py = (cam.y + 0.5) * H;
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

      // El tiempo de cada parada en la línea de tiempo: la llegada en 0 y cada
      // estación donde termina su tramo.
      const tiempos = [0];
      estaciones.slice(1).forEach((estacion, i) => {
        const a = estaciones[i].camara[modo];
        const b = estacion.camara[modo];
        if (estacion.llegada === 'recto') {
          tramo({ x: a.x, y: a.y, giro: a.giro }, { x: b.x, y: b.y, giro: b.giro }, Math.abs(b.y - a.y), 'none');
          tiempos.push(camara.duration());
          return;
        }
        const d = scrollPorVuelo[modo];
        tramo({ x: a.x, y: a.y, giro: a.giro }, { x: b.x, y: b.y, giro: b.giro }, d, 'power2.inOut');
        // Se aleja hasta la mitad del vuelo y vuelve a 1 al llegar (empieza
        // suave, así lo que se ve nunca sale de la plancha).
        tramo({ zoom: 1 }, { zoom: zoomMinimo[modo] }, d / 2, 'sine.inOut', '<');
        tramo({ zoom: zoomMinimo[modo] }, { zoom: 1 }, d / 2, 'sine.inOut', '>');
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
      parada.current = (i) => pin.start + (tiempos[i] / camara.duration()) * (pin.end - pin.start);

      medir();
      pintar();

      return () => {
        parada.current = null;
        ScrollTrigger.removeEventListener('scrollEnd', frenar);
        mundo.style.transform = '';
        mundo.style.willChange = '';
        lampara.current = true;
      };
    });

    return () => mm.revert();
  }, [marcoRef, mundoRef, lampara]);

  return parada;
}
