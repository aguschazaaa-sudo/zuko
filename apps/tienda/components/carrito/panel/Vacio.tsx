import Image from 'next/image';
import { poseSegun, stickers } from '@/marca';
import styles from './Lista.module.css';

// El carrito abierto y sin nada: Zúko espera sentado, y la puerta para volver a mirar.
export default function Vacio({ alCerrar }: { alCerrar: () => void }) {
  return (
    <div className={styles.vacio}>
      <Image src={stickers.color[poseSegun.espera]} alt="Zúko, sentado esperando" className={styles.zuko} sizes="150px" />
      {/* TODO(dato): inventado — la frase. */}
      <p>Todavía no hay nada. Zúko no tiene apuro: se trajo algo para roer.</p>
      <button type="button" className={styles.boton} onClick={alCerrar}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
        Volver a mirar
      </button>
    </div>
  );
}
