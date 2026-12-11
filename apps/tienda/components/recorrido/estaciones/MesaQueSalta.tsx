'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useEscribirZuko } from '../useEscribirZuko';

/** Hasta cuándo dura el salto de la última, en ms (0,6 s + 5 × 0,09 s, y margen). */
const SALTO_MS = 1400;

/**
 * La mesa de la estación 2 (QueSeImprime), con su easter egg (ADR 012, tarea
 * 4): al escribir "zuko", JS prende `data-salto` y el CSS de la estación hace
 * saltar las cosas impresas una tras otra. Si se escribe de nuevo, arranca de
 * cero. Sólo es un div: lo de adentro lo arma la estación.
 */
export default function MesaQueSalta({ className, children }: { className: string; children: ReactNode }) {
  const mesa = useRef<HTMLDivElement>(null);
  const fin = useRef(0);
  useEffect(() => () => window.clearTimeout(fin.current), []);

  useEscribirZuko(() => {
    const el = mesa.current;
    if (!el) return;
    delete el.dataset.salto;
    void el.offsetWidth; // que el navegador note que se sacó, así la animación vuelve a empezar
    el.dataset.salto = '';
    window.clearTimeout(fin.current);
    fin.current = window.setTimeout(() => delete el.dataset.salto, SALTO_MS);
  });

  return (
    <div ref={mesa} className={className}>
      {children}
    </div>
  );
}
