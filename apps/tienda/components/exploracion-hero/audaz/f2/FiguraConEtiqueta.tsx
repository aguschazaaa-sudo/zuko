import Image from 'next/image';
import Link from 'next/link';
import { huella, saluda3dTransparente } from '@/marca';
import styles from './FiguraConEtiqueta.module.css';

/**
 * La figura recién impresa sobre la mesa (F2), con su etiqueta colgante atada
 * con un hilo: la otra acción del hero. La etiqueta es la receta aprobada
 * "Etiqueta con hilo" (polígono, agujero crema, hilo marrón curvo; se hamaca con
 * el hover) y es entera un enlace a la tienda, con la pastilla "Ver la tienda".
 * TODO(ruta): /tienda todavía no existe.
 */
export default function FiguraConEtiqueta() {
  return (
    <div className={styles.conjunto}>
      <Image
        src={saluda3dTransparente}
        alt="Una figura de Zúko recién impresa en 3D, parada sobre la mesa"
        className={styles.figura}
        sizes="(max-width: 760px) 46vw, 22vw"
        loading="eager"
      />
      {/* El hilo: sale de la figura y llega al agujero de la etiqueta. */}
      <svg className={styles.hilo} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
        <path d="M6 97 C30 102 46 48 94 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <Link href="/tienda" className={styles.etiqueta}>
        <span className={styles.carton}>
          <span className={styles.agujero} aria-hidden />
          <span className={styles.nombre}>La tienda</span>
          <span className={styles.linea}>Figuras impresas en 3D, para elegir la tuya.</span>
          <span className={styles.boton}>
            Ver la tienda
            <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
          </span>
        </span>
      </Link>
    </div>
  );
}

/** La sombra del conjunto: el pie de la figura y la etiqueta. */
export function SombraFigura() {
  return (
    <>
      <span className={styles.sombraPie} />
      <span className={styles.sombraEtiqueta} />
    </>
  );
}
