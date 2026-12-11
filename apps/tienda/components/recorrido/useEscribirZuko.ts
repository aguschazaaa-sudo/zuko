'use client';

import { useEffect, useRef } from 'react';

const PALABRA = 'zuko';

/**
 * Easter egg del recorrido (ADR 012, tarea 4): escribir z-u-k-o con el teclado,
 * en cualquier momento, llama a `alEscribir`. Un solo listener de `keydown` en
 * la ventana, que se saca al desmontar. No cuenta lo que se escribe en un campo
 * de texto ni los atajos (con Ctrl, Alt o Cmd).
 * Se llama `use…` porque React reconoce los hooks por ese prefijo.
 */
export function useEscribirZuko(alEscribir: () => void) {
  // La última versión de la función, sin volver a enganchar el listener.
  const avisar = useRef(alEscribir);
  useEffect(() => {
    avisar.current = alEscribir;
  });

  useEffect(() => {
    let tecleado = '';
    const escuchar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1) return;
      const donde = e.target as HTMLElement | null;
      if (donde?.isContentEditable || donde?.closest?.('input, textarea, select')) return;
      tecleado = (tecleado + e.key.toLowerCase()).slice(-PALABRA.length);
      if (tecleado === PALABRA) {
        tecleado = '';
        avisar.current();
      }
    };
    window.addEventListener('keydown', escuchar);
    return () => window.removeEventListener('keydown', escuchar);
  }, []);
}
