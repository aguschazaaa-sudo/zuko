import Image from 'next/image';
import Link from 'next/link';
import { logo } from '@/marca';
import styles from './Marca.module.css';

type Props = {
  /** `marron` (tinta) sobre naranja o crema chico; `naranja` sólo en grande sobre crema. */
  color: 'marron' | 'naranja';
  className?: string;
};

/**
 * El logo arriba del hero, como h1 de la home. Horizontal: siempre se muestra a
 * 120 px o más (la versión chica es para 80 a 120 px). La zona de respeto (media
 * letra alrededor) la da el padding de quien lo ubica. El enlace mide 44 px de alto
 * como mínimo (objetivo táctil), aunque el logo mida menos.
 */
export default function Marca({ color, className }: Props) {
  return (
    <h1 className={className} style={{ margin: 0 }}>
      <Link href="/" aria-label="Zuco: figuras impresas en 3D, con diseño a pedido" className={styles.enlace}>
        <Image src={logo.horizontal[color]} alt="Zuco" loading="eager" className={styles.logo} />
      </Link>
    </h1>
  );
}
