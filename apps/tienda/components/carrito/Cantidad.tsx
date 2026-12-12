'use client';

import { useCarrito, type LineaCarrito } from './contexto';
import styles from './Cantidad.module.css';

// La cantidad en una pastilla: menos, cuántas, más. Con una sola, el menos la saca (y
// aparece "Deshacer"): no hay diálogo que confirme nada. El número salta al cambiar. En el
// tope, el más va `aria-disabled` y no `disabled`, que le sacaría el foco al teclado (y
// agregar() no suma de más).
export default function Cantidad({ linea: l }: { linea: LineaCarrito }) {
  const { agregar, restar } = useCarrito();
  return (
    <div className={styles.pastilla} role="group" aria-label={`Cantidad de ${l.nombre}`}>
      <button type="button" className={styles.boton} onClick={() => restar(l.id)} aria-label={l.cantidad > 1 ? 'Una menos' : `Sacar ${l.nombre}`}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="M5 12h14" />
        </svg>
      </button>
      <span className={styles.numero} aria-live="polite">
        <span key={l.cantidad}>{l.cantidad}</span>
      </span>
      <button type="button" className={styles.boton} onClick={() => agregar(l.id)} aria-disabled={!l.entraOtra || undefined} aria-label={l.entraOtra ? 'Una más' : 'No quedan más'}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
    </div>
  );
}
