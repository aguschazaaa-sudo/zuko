import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import { puertaTienda } from '@/components/compartido/textos';
import FiguraApoyada, { SombraFiguraApoyada } from './FiguraApoyada';
import styles from './FiguraConEtiqueta.module.css';

/**
 * La figura recién impresa sobre la mesa, con su etiqueta colgante atada con un
 * hilo: lleva a la tienda. La etiqueta es la receta aprobada "Etiqueta con hilo"
 * (polígono, agujero crema, hilo marrón curvo; se hamaca con el hover) y es
 * entera un enlace a /tienda, con la pastilla "Ver la tienda".
 * La figura y sus sombras (la de contacto y la larga) están en FiguraApoyada.
 * En pantallas paradas (celular y tablet parada) la etiqueta y su hilo no se
 * muestran, con o sin movimiento: "Ver la tienda" queda en el cierre del
 * recorrido (ADR 013).
 */
export default function FiguraConEtiqueta() {
  return (
    <div className={styles.conjunto}>
      <FiguraApoyada />
      {/* El hilo: sale de la figura y llega al agujero de la etiqueta. */}
      <svg className={styles.hilo} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
        <path d="M6 97 C30 102 46 48 94 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <Link href={puertaTienda.href} className={styles.etiqueta}>
        <span className={styles.carton}>
          <span className={styles.agujero} aria-hidden />
          <span className={styles.nombre}>La tienda</span>
          <span className={styles.linea}>{puertaTienda.linea}</span>
          <span className={styles.boton}>
            {puertaTienda.accion}
            <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
          </span>
        </span>
      </Link>
    </div>
  );
}

/** La sombra del conjunto: la de la figura (desde las patas) y la de la etiqueta. */
export function SombraFigura() {
  return (
    <>
      <SombraFiguraApoyada />
      <span className={styles.sombraEtiqueta} />
    </>
  );
}
