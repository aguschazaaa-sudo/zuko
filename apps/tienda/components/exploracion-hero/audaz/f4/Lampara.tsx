import styles from './Lampara.module.css';

type Props = {
  luz: boolean;
  alTocar: () => void;
  className?: string;
};

/**
 * La lámpara colgante del taller, sobre Zúko. Es un botón (otro juguete): prende y
 * apaga la luz, y Zúko se queja. El cono de luz es decorativo.
 * Dibujada acá (ilustración propia de la ronda 3), con colores de la paleta.
 */
export default function Lampara({ luz, alTocar, className }: Props) {
  return (
    <div className={[styles.lampara, luz ? '' : styles.apagada, className ?? ''].join(' ')}>
      <div className={styles.cono} aria-hidden />
      <span className={styles.cuerda} aria-hidden />
      <button
        type="button"
        className={styles.boton}
        aria-pressed={luz}
        aria-label={luz ? 'Apagar la lámpara' : 'Prender la lámpara'}
        onClick={alTocar}
      >
        <svg viewBox="0 0 120 100" className={styles.dibujo} aria-hidden focusable="false">
          <rect x="52" y="0" width="16" height="16" rx="4" className={styles.tapa} />
          <path d="M8 80 Q12 20 60 16 Q108 20 112 80 Z" className={styles.pantalla} />
          <path d="M22 70 Q24 34 52 26" className={styles.brillo} />
          <ellipse cx="60" cy="80" rx="52" ry="9" className={styles.boca} />
          <circle cx="60" cy="84" r="12" className={styles.foco} />
        </svg>
      </button>
    </div>
  );
}
