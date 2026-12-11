import type { ReactNode } from 'react';
import styles from './Hoja.module.css';

type Props = {
  /** Dónde va, cuánto mide y cuánto se inclina (lo pone la estación). */
  className?: string;
  /** Cómo está pegada: una cinta arriba al medio, o dos en las esquinas. */
  cinta?: 'arriba' | 'esquinas';
  children: ReactNode;
};

/**
 * Una hoja sobre la mesa del recorrido: papel blanco cálido liso (nada de grano
 * ni renglones: lista negra, texturas), pegada con cinta de papel amarilla (la
 * receta de la polaroid) y con la sombra teal oscuro de los papeles del taller.
 * Texto tinta sobre blanco cálido: ~12:1.
 */
export default function Hoja({ className, cinta = 'arriba', children }: Props) {
  return (
    <div className={className ? `${styles.hoja} ${className}` : styles.hoja}>
      {cinta === 'arriba' ? (
        <span className={styles.cinta} aria-hidden />
      ) : (
        <>
          <span className={`${styles.cinta} ${styles.izq}`} aria-hidden />
          <span className={`${styles.cinta} ${styles.der}`} aria-hidden />
        </>
      )}
      {children}
    </div>
  );
}
