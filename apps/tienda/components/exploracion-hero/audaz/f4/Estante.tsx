import Image from 'next/image';
import { saluda3dTransparente } from '@/marca';
import styles from './Estante.module.css';

/**
 * Un estante en la pared del taller con la figura impresa de verdad: mientras el
 * visitante juega con el Zúko de juguete, el de verdad lo mira desde arriba. Es el
 * producto, así que lleva alt. El estante (tabla y ménsulas) es ilustración propia,
 * en colores lisos de la paleta, sin veta ni textura de madera.
 */
export default function Estante({ className }: { className?: string }) {
  return (
    <div className={[styles.estante, className ?? ''].join(' ')}>
      <Image
        src={saluda3dTransparente}
        alt="La figura de Zúko impresa en 3D, en un estante"
        sizes="200px"
        className={styles.figura}
      />
      <div className={styles.tabla} aria-hidden />
      <div className={styles.mensulas} aria-hidden>
        <span />
        <span />
      </div>
    </div>
  );
}
