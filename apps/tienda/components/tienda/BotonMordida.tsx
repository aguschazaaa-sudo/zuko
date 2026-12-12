import type { MouseEventHandler } from 'react';
import styles from './BotonMordida.module.css';

// El botón de agregar, con la receta "Botón mordida" de zuco-paginas: al pasar el
// mouse pierde dos mordiscos arriba a la derecha y los recupera, en loop. La
// mordida significa comprar (la otra es la de la secreta: Mordisco). Es sólo la forma:
// qué pasa al tocarlo lo pone components/carrito/BotonAgregar. `fondo` es el color de lo
// que hay detrás (los mordiscos se pintan de ese color). `nombre` completa lo que oye un
// lector de pantalla ("Agregar Dragón articulado").
export default function BotonMordida({
  fondo,
  texto,
  nombre,
  className,
  lleno = false,
  onClick,
}: {
  fondo: string;
  texto: string;
  nombre?: string;
  className?: string;
  /** No entra otra: se sigue pudiendo enfocar y leer, pero no hace nada. */
  lleno?: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      className={[styles.boton, className].filter(Boolean).join(' ')}
      style={{ ['--detras' as string]: fondo }}
      aria-disabled={lleno || undefined}
      onClick={lleno ? undefined : onClick}
    >
      <span>
        {texto}
        {nombre && <span className={styles.oculto}> {nombre}</span>}
      </span>
      <span className={styles.mordisco} aria-hidden />
      <span className={styles.mordisco} aria-hidden />
    </button>
  );
}
