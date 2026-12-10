import Image from 'next/image';
import Link from 'next/link';
import { logo } from '@/marca';
import styles from './LogoEsquina.module.css';

type Props = {
  /** `crema` sobre fondos oscuros (teal oscuro, 10:1 o más); `marron` sobre teal, crema o amarillo. */
  color: 'crema' | 'marron';
  className?: string;
};

/**
 * El logo de la esquina, como h1 de la home (F3 y F4 de la ronda 3). Horizontal,
 * siempre a 120 px o más. El enlace mide 44 px de alto como mínimo (objetivo
 * táctil) y su foco se ve del color del texto que lo rodea.
 */
export default function LogoEsquina({ color, className }: Props) {
  return (
    <h1 className={[styles.h1, className ?? ''].join(' ')}>
      <Link
        href="/"
        aria-label="Zuco: figuras impresas en 3D, con diseño a pedido"
        className={`${styles.enlace} ${color === 'crema' ? styles.claro : ''}`}
      >
        <Image src={logo.horizontal[color]} alt="Zuco" loading="eager" className={styles.logo} />
      </Link>
    </h1>
  );
}
