import Image from 'next/image';
import { poseSegun, saluda3dTransparente, stickers } from '@/marca';
import styles from './DibujoAFigura.module.css';

type Props = {
  className?: string;
};

/**
 * "Mandanos tu dibujo": lo que alguien dibuja a mano se vuelve una figura impresa.
 * El dibujo y la figura son el mismo Zúko (saluda), para que se lea el paso de uno
 * a otro. Decorativo: la acción es el botón de la puerta.
 */
export default function DibujoAFigura({ className }: Props) {
  return (
    <div className={[styles.escena, className ?? ''].join(' ')} aria-hidden>
      <div className={styles.lienzo}>
        <div className={styles.hoja}>
          <span className={styles.cinta} />
          <Image
            src={stickers['mono-naranja'][poseSegun.bienvenida]}
            alt=""
            className={styles.dibujo}
            sizes="(max-width: 760px) 80px, 180px"
          />
          <p className={styles.nota}>tu dibujo</p>
        </div>
        <svg className={styles.flecha} viewBox="0 0 100 96" preserveAspectRatio="none">
          <g className={styles.horizontal}>
            <path className={styles.trazo} d="M49 16 C64 8 77 22 72 41" vectorEffect="non-scaling-stroke" />
            <path className={styles.punta} d="M67 36 L72 42 L76 35" vectorEffect="non-scaling-stroke" />
          </g>
          <g className={styles.vertical}>
            <path className={styles.trazo} d="M82 36 C96 42 96 52 86 57" vectorEffect="non-scaling-stroke" />
            <path className={styles.punta} d="M87 53 L85 57.5 L92 58" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <div className={styles.figura}>
          <Image src={saluda3dTransparente} alt="" sizes="(max-width: 760px) 110px, 240px" />
        </div>
      </div>
    </div>
  );
}
