import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import EnlaceQueDecanta from './EnlaceQueDecanta';
import styles from './BotonHuella.module.css';

type Props = {
  href: string;
  children: React.ReactNode;
  /** `tinta` va sobre naranja o crema; `teal` (teal oscuro) va sobre teal. */
  tono?: 'tinta' | 'teal';
  /**
   * Sólo en la home: la mitad que se decanta al tocarlo antes de navegar
   * (EnlaceQueDecanta). Sin valor, es un enlace común.
   */
  decanta?: 'tienda' | 'pedido';
  className?: string;
};

/**
 * La acción principal de cada puerta del hero: texto + una huella (avanzar) que da
 * pasos al hover. No es "agregar al carrito", así que no lleva mordida.
 */
export default function BotonHuella({ href, children, tono = 'tinta', decanta, className }: Props) {
  const clases = [styles.boton, tono === 'teal' ? styles.teal : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  const contenido = (
    <>
      {children}
      <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
    </>
  );
  if (decanta) {
    return (
      <EnlaceQueDecanta href={href} lado={decanta} className={clases}>
        {contenido}
      </EnlaceQueDecanta>
    );
  }
  return (
    <Link href={href} className={clases}>
      {contenido}
    </Link>
  );
}
