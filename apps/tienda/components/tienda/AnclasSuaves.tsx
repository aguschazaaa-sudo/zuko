'use client';

import type { MouseEvent, ReactNode } from 'react';
import { conLenis } from '@/components/lenisActual';

// Los "#…" de la tienda van deslizándose (con Lenis) en vez de saltar de golpe: así se
// entiende que la página sigue para abajo. Escucha en captura, antes que el <Link> de
// Next, y después le pasa el foco a la sección para que el teclado siga desde ahí. Sin
// Lenis ("reducir movimiento") no toca nada: salta el navegador, como siempre.
export default function AnclasSuaves({ className, children }: { className?: string; children: ReactNode }) {
  function alTocar(e: MouseEvent) {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const enlace = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const destino = enlace && document.getElementById(enlace.hash.slice(1));
    if (!destino) return;
    const soltar = conLenis((lenis) => {
      e.preventDefault();
      lenis.scrollTo(destino, { duration: 1.1 });
      destino.focus({ preventScroll: true });
      // El estante queda en la URL, para poder compartirlo.
      window.history.replaceState(null, '', enlace.hash);
    });
    soltar();
  }

  return (
    <main className={className} onClickCapture={alTocar}>
      {children}
    </main>
  );
}
