import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import styles from './BotonHuella.module.css';

type Props = {
  href: string;
  children: React.ReactNode;
  /** `tinta` va sobre naranja o crema; `teal` (teal oscuro) va sobre teal. */
  tono?: 'tinta' | 'teal';
  className?: string;
};

/**
 * La acción principal de cada puerta del hero: texto + una huella (avanzar) que da
 * pasos al hover. No es "agregar al carrito", así que no lleva mordida.
 */
export default function BotonHuella({ href, children, tono = 'tinta', className }: Props) {
  const clases = [styles.boton, tono === 'teal' ? styles.teal : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <Link href={href} className={clases}>
      {children}
      <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
    </Link>
  );
}
