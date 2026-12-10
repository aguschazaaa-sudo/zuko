import OrbitaVideo from '../../paginas/compartido/OrbitaVideo';
import styles from './PlatoOrbita.module.css';

type Props = {
  className?: string;
};

/**
 * La figura de verdad, dando la vuelta sobre un plato: el producto de la tienda.
 * El video lo maneja OrbitaVideo (sin autoplay con "reducir movimiento", y sólo
 * mientras está en pantalla).
 */
export default function PlatoOrbita({ className }: Props) {
  return (
    <div className={[styles.plato, className ?? ''].join(' ')}>
      <div className={styles.lienzo}>
        <svg className={styles.anillo} viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="48" />
        </svg>
        <div className={styles.disco}>
          <OrbitaVideo className={styles.video} />
        </div>
      </div>
    </div>
  );
}
