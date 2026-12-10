import Image from 'next/image';
import { huella } from '@/marca';
import { META } from './juego';
import styles from './Rastro.module.css';

/**
 * El rastro de huellas (avanzar) que va de Zúko a las teclas: cada jugada marca
 * una huella, y con la última el juego desemboca en las acciones. Las que faltan
 * se ven apenas, para que se entienda que hay un camino. Decorativo: el globo de
 * Zúko dice en voz alta cuando se completa.
 */
export default function Rastro({ llenas, className }: { llenas: number; className?: string }) {
  return (
    <div className={[styles.rastro, className ?? ''].join(' ')} aria-hidden>
      {Array.from({ length: META }, (_, i) => (
        <span key={i} className={`${styles.paso} ${i < llenas ? styles.marcada : ''}`}>
          <Image src={huella.tinta} alt="" className={styles.huella} />
        </span>
      ))}
    </div>
  );
}
