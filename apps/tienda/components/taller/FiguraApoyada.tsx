import Image from 'next/image';
import { saluda3dTransparente } from '@/marca';
import styles from './FiguraApoyada.module.css';

/**
 * La figura recién impresa, parada sobre la mesa del taller, con su sombra de
 * contacto debajo de las patas (va en el cuerpo del Objeto: se mueve con ella).
 * La caja mide lo que la imagen; quien la usa la ubica dentro de su conjunto.
 */
export default function FiguraApoyada() {
  return (
    <div className={styles.pie}>
      <span className={styles.contacto} aria-hidden />
      <Image
        src={saluda3dTransparente}
        alt="Una figura de Zúko recién impresa en 3D, parada sobre la mesa"
        className={styles.figura}
        sizes="(orientation: portrait) 60vw, 22vw"
        loading="eager"
      />
    </div>
  );
}

/** La sombra larga de la lámpara, que arranca en las patas (va en la sombra del Objeto). */
export function SombraFiguraApoyada() {
  return (
    <span className={styles.pie}>
      <span className={styles.sombraLarga} />
    </span>
  );
}
