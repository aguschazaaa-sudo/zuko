'use client';

import { useLayoutEffect, useRef } from 'react';
import type { ValorCarrito } from '../contexto';
import { animar, rebote } from './animar';

// Cuando una fila entra, sale o crece, las demás se corren con suavidad en vez de saltar.
// Es un FLIP: el navegador ya las puso en su lugar nuevo, y se las anima desde donde se las
// veía. Además, deja a la vista lo último que se agregó. Devuelve el ref de la zona que
// scrollea; cada fila lleva `data-clave`.
export function useAcomodo(abierto: boolean, ultimo: ValorCarrito['ultimo']) {
  const zona = useRef<HTMLDivElement>(null);
  const antes = useRef(new Map<string, number>());
  const visto = useRef(0);

  // Sin dependencias a propósito: cualquier cambio de la lista puede mover una fila.
  useLayoutEffect(() => {
    const caja = zona.current;
    if (!caja) return;
    const filas = [...caja.querySelectorAll<HTMLElement>('[data-clave]')];

    // El scroll salta de una (Vuelo mide el destino enseguida); si la fila es nueva, las
    // otras disimulan el salto con la misma animación.
    let scrolleado = 0;
    if (abierto && ultimo && ultimo.vez !== visto.current) {
      visto.current = ultimo.vez;
      const fila = filas.find((f) => f.dataset.clave === ultimo.id);
      if (fila) {
        const previo = caja.scrollTop;
        const aire = 14;
        const minimo = fila.offsetTop + fila.offsetHeight + aire - caja.clientHeight;
        const maximo = fila.offsetTop - aire;
        caja.scrollTo({ top: Math.min(Math.max(previo, minimo), maximo) });
        if (!antes.current.has(ultimo.id)) scrolleado = caja.scrollTop - previo;
      }
    }

    const ahora = new Map<string, number>();
    for (const fila of filas) {
      const clave = fila.dataset.clave ?? '';
      const lugar = fila.offsetTop;
      ahora.set(clave, lugar);
      const previo = antes.current.get(clave);
      if (previo === undefined || (previo === lugar && scrolleado === 0)) continue;
      // Si todavía se estaba corriendo, sigue desde donde se la ve.
      const enCurso = new DOMMatrix(getComputedStyle(fila).transform).m42;
      const desde = previo - lugar + scrolleado + enCurso;
      animar(fila, [{ transform: `translateY(${desde}px)` }, { transform: 'none' }], { duration: 420, easing: rebote });
    }
    antes.current = ahora;
  });

  return zona;
}
