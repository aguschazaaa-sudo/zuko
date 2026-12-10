import styles from './Cota.module.css';

type Props = {
  tono?: 'tinta' | 'teal';
  /** Ancho del título medido en tamaños de título (TIENDA en Bagel: unos 3,6). */
  largo?: number;
};

/**
 * ORNAMENTO NUEVO (experimento): la cota de boceto que mide el título de la puerta.
 * Va adentro de la caja de la puerta. Decorativa.
 */
export default function Cota({ tono = 'tinta', largo }: Props) {
  // La de a pedido (teal) mide un título alineado a la derecha.
  return (
    <span
      className={[styles.cota, tono === 'teal' ? `${styles.teal} ${styles.fin}` : ''].join(' ')}
      style={largo ? ({ '--largo': largo } as React.CSSProperties) : undefined}
      aria-hidden
    >
      <span className={styles.linea} />
    </span>
  );
}
