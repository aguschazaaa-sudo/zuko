'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './BotonMordida.module.css';

// El botón de agregar, con la receta "Botón mordida" de zuco-paginas: al pasar el
// mouse pierde dos mordiscos arriba a la derecha y los recupera, en loop. La
// mordida vive SÓLO acá. Todavía no hay carrito: el clic lo dice tal cual, en vez
// de fingir que agregó algo. `fondo` es el color de lo que hay detrás (los
// mordiscos se pintan de ese color). `nombre` completa lo que oye un lector de
// pantalla ("Agregar Zúko saluda").
export default function BotonMordida({
  fondo = 'var(--crema)',
  agotado = false,
  texto = 'Agregar',
  nombre,
  className,
}: {
  fondo?: string;
  agotado?: boolean;
  texto?: string;
  nombre?: string;
  className?: string;
}) {
  const [aviso, setAviso] = useState(false);
  const reloj = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(reloj.current), []);

  return (
    <>
      <button
        type="button"
        className={[styles.boton, className].filter(Boolean).join(' ')}
        style={{ ['--detras' as string]: fondo }}
        disabled={agotado}
        onClick={() => {
          setAviso(true);
          window.clearTimeout(reloj.current);
          reloj.current = window.setTimeout(() => setAviso(false), 1800);
        }}
      >
        <span>
          {agotado ? 'Agotado' : aviso ? 'Sin carrito todavía' : texto}
          {nombre && <span className={styles.oculto}> {nombre}</span>}
        </span>
        <span className={styles.mordisco} aria-hidden />
        <span className={styles.mordisco} aria-hidden />
      </button>
      <span className={styles.oculto} aria-live="polite">
        {aviso ? 'El carrito todavía no existe: esto es una maqueta.' : ''}
      </span>
    </>
  );
}
