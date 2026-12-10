import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import styles from './PuertaGrande.module.css';

type Props = {
  tipo: 'tienda' | 'pedido';
  respuesta: string;
  linea: string;
  accion: string;
  href: string;
  className?: string;
  style?: React.CSSProperties;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};

/**
 * La puerta de P3: toda la mitad es el enlace (en el celular se toca con el pulgar
 * en cualquier parte). La "pastilla" se ve como botón pero es un span: adentro de
 * un enlace no puede ir otro.
 */
export default function PuertaGrande({ tipo, respuesta, linea, accion, href, className, style, onPointerEnter, onPointerLeave }: Props) {
  return (
    <Link
      href={href}
      className={[styles.puerta, styles[tipo], className ?? ''].filter(Boolean).join(' ')}
      style={style}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onPointerEnter}
      onBlur={onPointerLeave}
    >
      <span className={styles.contenido}>
        <span className={styles.respuesta}>{respuesta}</span>
        <span className={styles.linea}>{linea}</span>
        <span className={styles.pastilla}>
          {accion}
          <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
        </span>
      </span>
    </Link>
  );
}
