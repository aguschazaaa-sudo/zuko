import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import { puertaTienda } from '@/components/compartido/textos';
import styles from './EtiquetaTienda.module.css';

/**
 * La etiqueta que lleva a la tienda, al final del recorrido (estación 6): la
 * receta "Etiqueta con hilo" (polígono, agujero crema, hilo marrón curvo), como
 * la de la figura del taller, colgada de una chinche. Es entera un enlace a
 * /tienda, con la pastilla "Ver la tienda". Hover y foco: se hamaca y la huella
 * camina, en loop mientras sigue encima.
 */
export default function EtiquetaTienda({ className }: { className?: string }) {
  return (
    <div className={className ? `${styles.colgada} ${className}` : styles.colgada}>
      <svg className={styles.hilo} viewBox="0 0 40 40" aria-hidden focusable="false">
        <path d="M20 4 C30 14 12 24 20 38" />
        <circle className={styles.chinche} cx="20" cy="6" r="6" />
      </svg>
      <Link href={puertaTienda.href} className={styles.etiqueta}>
        <span className={styles.sombra} aria-hidden />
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
