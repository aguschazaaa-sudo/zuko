'use client';

import { useEffect, useRef, useState } from 'react';
import { useCarrito } from '../contexto';
import { duracionVuelo } from '../Vuelo';

/** Cuánto queda a la vista "Dragón articulado, adentro". */
const asomo = 1800;

// Cuándo aterriza lo que se agregó: el botón salta y la etiqueta asoma recién ahí, no al
// tocar. Son relojes y no eventos de animación, así anda igual con "reducir movimiento".
export function useLlegada() {
  const { ultimo } = useCarrito();
  // Lo que ya estaba al montar no llega de nuevo.
  const [alMontar] = useState(ultimo?.vez ?? 0);
  const [llegada, setLlegada] = useState({ id: '', vez: alMontar });
  const [asoma, setAsoma] = useState(false);
  // Al volver desde otra página los efectos corren de nuevo: lo ya contado no se repite.
  const contada = useRef(alMontar);

  useEffect(() => {
    if (!ultimo || ultimo.vez === contada.current) return;
    const { id, vez, desde } = ultimo;
    contada.current = vez;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Sin limpiar a propósito: si tocás tres veces seguidas, las tres aterrizan.
    window.setTimeout(
      () => {
        setLlegada({ id, vez });
        setAsoma(true);
      },
      desde && !quieto ? duracionVuelo * 1000 : 0,
    );
  }, [ultimo]);

  useEffect(() => {
    if (llegada.vez === alMontar) return;
    const reloj = window.setTimeout(() => setAsoma(false), asomo);
    return () => window.clearTimeout(reloj);
  }, [llegada, alMontar]);

  return {
    /** Lo último que aterrizó. `id` vacío: todavía nada. */
    llegada,
    /** La etiqueta está a la vista. Si mientras tanto salió algo, ya no corresponde. */
    asoma: asoma && ultimo !== null,
    /** Hay una pieza en el aire: todavía no se cuenta. */
    enVuelo: Boolean(ultimo?.desde) && ultimo !== null && ultimo.vez > llegada.vez,
  };
}
