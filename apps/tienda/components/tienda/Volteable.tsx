'use client';

import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import styles from './Volteable.module.css';

// Algo que se da vuelta (receta "Card que se voltea" de zuco-paginas; Agus la pidió
// para todos los productos el 2026-12-11). Dos caras en la misma celda: el alto es el
// de la más alta, así la fila no salta al girar. Cada cara lleva un botón que la
// cubre entera (tocás donde quieras); lo que se puede tocar adentro del dorso (el
// botón de agregar) queda por encima. La cara que no se ve va `inert`: ni el foco
// ni un lector de pantalla entran ahí.
// `vaiven={false}`: la cara ya trae su propio loop de hover (el jiggle del ticket).
export default function Volteable({
  nombre,
  frente,
  dorso,
  vaiven = true,
}: {
  nombre: string;
  frente: ReactNode;
  dorso: ReactNode;
  vaiven?: boolean;
}) {
  const [vuelta, setVuelta] = useState(false);
  const botonFrente = useRef<HTMLButtonElement>(null);
  const botonDorso = useRef<HTMLButtonElement>(null);

  // El foco pasa al botón de la cara nueva (la vieja queda inert y lo perdería).
  function girar(aDorso: boolean) {
    flushSync(() => setVuelta(aDorso));
    (aDorso ? botonDorso : botonFrente).current?.focus({ preventScroll: true });
  }

  return (
    <div className={vaiven ? `${styles.caja} ${styles.vaiven}` : styles.caja} data-vuelta={vuelta}>
      <div className={styles.hoja}>
        <div className={styles.cara} inert={vuelta}>
          <div className={styles.contenido}>{frente}</div>
          <button
            ref={botonFrente}
            type="button"
            className={styles.girar}
            aria-label={`Dar vuelta: ${nombre}`}
            onClick={() => girar(true)}
          />
          <Flecha />
        </div>
        <div className={`${styles.cara} ${styles.dorso}`} inert={!vuelta}>
          <div className={styles.contenido}>{dorso}</div>
          <button
            ref={botonDorso}
            type="button"
            className={styles.girar}
            aria-label={`Volver al frente: ${nombre}`}
            onClick={() => girar(false)}
          />
          <Flecha />
        </div>
      </div>
    </div>
  );
}

/** La señal de que se da vuelta: una flecha que gira sobre sí misma. */
function Flecha() {
  return (
    <span className={styles.flecha} aria-hidden>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" />
        <path d="M19.8 3.2v4.4h-4.4" />
      </svg>
    </span>
  );
}
