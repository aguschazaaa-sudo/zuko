import type { ColorAnimado } from '@/marca';
import { COLORES, PINTURAS } from './juego';
import styles from './Potes.module.css';

type Props = {
  color: ColorAnimado;
  alPintar: (c: ColorAnimado) => void;
  className?: string;
};

/**
 * Cuatro potes de pintura abiertos sobre el escritorio, uno por cada color en que
 * existe Zúko animado. Tocar uno pinta a Zúko: es juego, no un configurador (el
 * color de impresión de una figura es una decisión pendiente: TODO(dato)).
 * Son botones con aria-pressed, de 64 px: se juegan con el dedo y con el teclado.
 */
export default function Potes({ color, alPintar, className }: Props) {
  return (
    <div className={[styles.potes, className ?? ''].join(' ')} role="group" aria-label="Pintá a Zúko (es de juguete)">
      {COLORES.map((c) => (
        <button
          key={c}
          type="button"
          className={`${styles.pote} ${styles[c.replace('-', '')]}`}
          aria-pressed={c === color}
          aria-label={`Pintar a Zúko de ${PINTURAS[c].nombre}`}
          onClick={() => alPintar(c)}
        >
          <svg viewBox="0 0 64 74" className={styles.dibujo} aria-hidden focusable="false">
            <ellipse className={styles.sombra} cx="32" cy="66" rx="27" ry="6" />
            <path className={styles.lata} d="M8 18 V60 A24 7 0 0 0 56 60 V18 Z" />
            <path className={styles.etiqueta} d="M8 32 A24 7 0 0 0 56 32 V46 A24 7 0 0 1 8 46 Z" />
            <ellipse className={styles.borde} cx="32" cy="18" rx="24" ry="7" />
            <ellipse className={styles.pintura} cx="32" cy="18.5" rx="20.5" ry="5" />
            {/* Una gota que se escapó por el borde. */}
            <path className={styles.pintura} d="M45 20 C47 20 48 22 48 25 V30 A2.6 2.6 0 0 1 42.8 30 V24 C43 21.5 43.5 20 45 20 Z" />
          </svg>
        </button>
      ))}
    </div>
  );
}
