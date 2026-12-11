import Image from 'next/image';
import { cola } from '@/marca';
import styles from './Cola.module.css';

// La cola (= deslizá) del estante: sale del extremo de la tabla y es un botón que
// corre la fila. La abre Estante, que lleva la cuenta: `golpes` cambia en cada
// "¡Plaf!" (el easter egg, cuando la fila ya estaba al final) y `salpica` muestra
// el cartel. `deNoche`: sobre teal oscuro la cola va en una pastilla blanca.
export default function Cola({
  titulo,
  golpes,
  salpica,
  deNoche,
  onClick,
}: {
  titulo: string;
  golpes: number;
  salpica: boolean;
  deNoche: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={deNoche ? `${styles.cola} ${styles.noche}` : styles.cola}
      onClick={onClick}
      aria-label={`Deslizá: más de ${titulo}`}
    >
      <span key={golpes} className={golpes > 0 ? styles.golpe : undefined}>
        <Image src={cola} alt="" aria-hidden className={styles.colaImg} />
      </span>
      {salpica && (
        <span key={`p${golpes}`} className={styles.plaf} aria-hidden>
          ¡Plaf!
        </span>
      )}
    </button>
  );
}
