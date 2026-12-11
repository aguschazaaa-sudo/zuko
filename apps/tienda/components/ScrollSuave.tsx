'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
// CSS recomendado por el README de lenis (1.3.30): corrige la altura del html
// y apaga el scroll nativo suave mientras Lenis está activo.
import 'lenis/dist/lenis.css';
import { ponerLenis } from './lenisActual';

gsap.registerPlugin(ScrollTrigger);
// La barra de direcciones del celular cambia el alto de la ventana al
// aparecer y esconderse: sin esto, cada vez se recalcula todo (y salta). El
// marco del recorrido mide 100svh, que no cambia con la barra.
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Scroll suave global (zuco-paginas: "Lenis global"), enganchado al ticker de
 * GSAP para que ScrollTrigger y Lenis marchen con el mismo reloj.
 * No pinta nada. Con prefers-reduced-motion no se crea Lenis: el scroll queda nativo.
 */
export default function ScrollSuave() {
  useEffect(() => {
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (sinMovimiento.matches) return;

    // autoRaf apagado: el ticker de GSAP es quien llama a raf.
    const lenis = new Lenis({ autoRaf: false });

    const dejarDeEscuchar = lenis.on('scroll', ScrollTrigger.update);
    const alTick = (tiempo: number) => lenis.raf(tiempo * 1000); // GSAP da segundos, Lenis quiere ms
    gsap.ticker.add(alTick);
    gsap.ticker.lagSmoothing(0); // sin suavizado de lag, para no demorar el scroll
    ponerLenis(lenis);

    return () => {
      ponerLenis(null);
      dejarDeEscuchar();
      gsap.ticker.remove(alTick);
      gsap.ticker.lagSmoothing(500, 33); // valores por defecto de GSAP
      lenis.destroy();
    };
  }, []);

  return null;
}
