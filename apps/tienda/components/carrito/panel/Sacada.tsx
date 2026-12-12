'use client';

import { useCarrito } from '../contexto';
import styles from './Lista.module.css';

// En el lugar de la fila que se fue, la forma de traerla de vuelta. No hay diálogo que
// confirme nada: sacar es gratis porque deshacer también.
export default function Sacada({ id }: { id: string }) {
  const { buscar, deshacer } = useCarrito();
  const nombre = buscar(id)?.nombre;
  return (
    <div className={styles.sacada}>
      <p role="status">Sacaste {nombre}</p>
      <button type="button" className={styles.boton} onClick={deshacer} aria-label={`Deshacer: vuelve ${nombre}`} data-deshacer>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" />
        </svg>
        Deshacer
      </button>
    </div>
  );
}
