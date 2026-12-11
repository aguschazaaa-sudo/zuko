import type { CSSProperties, ReactNode } from 'react';
import styles from './Etiquetita.module.css';

type Props = {
  /** Dónde va (lo pone la estación). */
  className?: string;
  /** Giro sobre la mesa, en grados. */
  giro?: number;
  children: ReactNode;
};

/**
 * La etiquetita escrita que acompaña a cada cosa impresa (estación 2): un
 * cartoncito marrón claro liso con punta y agujero, la forma de la "Etiqueta con
 * hilo" acostada. No es interactiva. Tinta sobre marrón claro: ~7,5:1.
 */
export default function Etiquetita({ className, giro = 0, children }: Props) {
  return (
    <span
      className={className ? `${styles.etiqueta} ${className}` : styles.etiqueta}
      style={{ '--giro': `${giro}deg` } as CSSProperties}
    >
      <span className={styles.sombra} aria-hidden />
      <span className={styles.carton}>
        <span className={styles.agujero} aria-hidden />
        {children}
      </span>
    </span>
  );
}
