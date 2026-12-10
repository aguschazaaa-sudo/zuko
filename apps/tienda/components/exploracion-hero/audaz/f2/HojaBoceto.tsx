import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import Boceto from './Boceto';
import styles from './HojaBoceto.module.css';

/**
 * La hoja con el boceto (F2): una de las dos acciones del hero. Toda la hoja es
 * el enlace a pedir un diseño, y abajo lleva la pastilla "Pedir un diseño" con la
 * huella (avanzar), para que se lea como botón sin buscarlo.
 * Al hover o con el foco, la hoja se levanta de la mesa (el Objeto aleja la
 * sombra) y la huella camina mientras dura.
 * TODO(ruta): /a-pedido todavía no existe.
 */
export default function HojaBoceto() {
  return (
    <Link href="/a-pedido" className={styles.hoja}>
      <span className={styles.papel}>
        <span className={`${styles.cinta} ${styles.cintaIzq}`} aria-hidden />
        <span className={`${styles.cinta} ${styles.cintaDer}`} aria-hidden />
        <span className={styles.titulo}>Mandanos tu dibujo</span>
        <Boceto className={styles.dibujo} />
        <span className={styles.boton}>
          Pedir un diseño
          <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
        </span>
      </span>
    </Link>
  );
}

/** La sombra de la hoja: un rectángulo con sus mismas puntas. */
export function SombraHoja() {
  return <span className={styles.sombra} />;
}
