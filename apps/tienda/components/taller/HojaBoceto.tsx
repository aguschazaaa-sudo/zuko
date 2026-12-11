import Image from 'next/image';
import { huella } from '@/marca';
import { puertaPedido } from '@/components/compartido/textos';
import BocetoQueSeRedibuja from './juegos/BocetoQueSeRedibuja';
import styles from './HojaBoceto.module.css';

/**
 * La hoja con el boceto, en el taller (/a-pedido): lo que se hace acá. Lleva la
 * línea de A PEDIDO ("Contanos qué figura querés y la diseñamos.", decidida por
 * Agus) y la pastilla "Pedir un diseño" con la huella (avanzar).
 *
 * Ya no es un enlace: estamos en /a-pedido, y el formulario todavía no existe.
 * TODO(ruta): formulario de pedido. Cuando exista, la hoja (o la pastilla) pasa a
 * ser el enlace o el botón que lo abre, y vuelve el hover (se levanta de la mesa
 * y la huella camina). Mientras tanto no hace nada, así que tampoco lo promete.
 *
 * El boceto lleva por debajo un primer intento borrado (la mesa usada) y es un
 * easter egg (ADR 012, tarea 4): se borra y se redibuja al tocarlo.
 */
export default function HojaBoceto() {
  return (
    <div className={styles.hoja}>
      <span className={styles.papel}>
        <span className={`${styles.cinta} ${styles.cintaIzq}`} aria-hidden />
        <span className={`${styles.cinta} ${styles.cintaDer}`} aria-hidden />
        <span className={styles.titulo}>{puertaPedido.linea}</span>
        <BocetoQueSeRedibuja className={styles.dibujo} />
        <span className={styles.boton}>
          {puertaPedido.accion}
          <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
        </span>
      </span>
    </div>
  );
}

/** La sombra de la hoja: un rectángulo con sus mismas puntas. */
export function SombraHoja() {
  return <span className={styles.sombra} />;
}
