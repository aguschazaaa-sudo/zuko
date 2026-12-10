import styles from './Barquito.module.css';

type Props = {
  className?: string;
};

/**
 * ORNAMENTO NUEVO (experimento): un barquito hecho con una hoja de boceto, flotando
 * en el agua del dique. Dibujado acá en SVG (no es un asset de @/marca). Decorativo.
 */
export default function Barquito({ className }: Props) {
  return (
    <div className={[styles.barquito, className ?? ''].join(' ')} aria-hidden>
      <div className={styles.lienzo}>
        <svg className={styles.svg} viewBox="0 0 160 110">
          <ellipse className={styles.agua} cx="80" cy="96" rx="74" ry="9" />
          <ellipse className={styles.agua} cx="80" cy="96" rx="74" ry="9" />
          <g className={styles.casco}>
            {/* La vela: el triángulo del medio, con sus renglones. */}
            <path className={styles.papel} d="M80 10 L46 62 L114 62 Z" />
            <path className={styles.renglon} d="M68 30 L92 30 M60 43 L100 43 M52 55 L108 55" />
            <path className={styles.pliegue} d="M80 12 L80 61" />
            {/* El casco, también rayado. */}
            <path className={styles.papel} d="M8 62 L152 62 L124 94 L36 94 Z" />
            <path className={styles.renglon} d="M18 71 L142 71 M26 80 L134 80 M33 88 L127 88" />
            <path className={styles.pliegue} d="M36 62 L50 94 M124 62 L110 94" />
          </g>
        </svg>
      </div>
    </div>
  );
}
