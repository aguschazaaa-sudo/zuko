import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import styles from './ZukoSaluda.module.css';

type Props = {
  className?: string;
  /** Ancho que ocupa en pantalla, para `sizes` (el SVG no se reescala, pero Next lo pide). */
  sizes?: string;
};

/**
 * Zúko saluda = bienvenida (marca/LEEME.md): el primer contacto de la home.
 * Es el SVG animado natural (naranja), con borde crema de troquel.
 */
export default function ZukoSaluda({ className, sizes = '30vw' }: Props) {
  return (
    <Image
      src={animados.naranja[poseSegun.bienvenida]}
      alt="Zúko, el castor de Zuco, te saluda"
      className={[styles.zuko, className ?? ''].filter(Boolean).join(' ')}
      sizes={sizes}
      loading="eager"
      fetchPriority="high"
    />
  );
}
