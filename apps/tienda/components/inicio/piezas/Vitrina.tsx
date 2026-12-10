import Image from 'next/image';
import { vistas, type Angulo, type PoseFigura } from '@/marca';
import styles from './Vitrina.module.css';

type Props = {
  poses: PoseFigura[];
  className?: string;
  /** Lo que se le pone encima a cada baldosa (por ejemplo, una cinta). */
  encima?: React.ReactNode;
};

const nombres: Record<PoseFigura, string> = {
  saluda: 'saludando',
  contento: 'contento',
  'se-rie': 'riéndose',
  sentado: 'sentado',
};

// El orden en que da la vuelta, y cuánto espera cada cuadro (ciclo de 2,4 s).
const cuadros: { angulo: Angulo; demora: string }[] = [
  { angulo: 'tres-cuartos', demora: '0s' },
  { angulo: 'costado', demora: '0.6s' },
  { angulo: 'espalda', demora: '1.2s' },
  { angulo: 'frente', demora: '1.8s' },
];

const giros = ['-4deg', '3deg', '-2deg', '5deg'];

/**
 * La vitrina de la tienda: figuras de la serie que dan la vuelta cuando pasás por
 * la puerta. Muestra producto (lo que a P0 le faltaba), no un dibujo.
 */
export default function Vitrina({ poses, className, encima }: Props) {
  return (
    <ul className={[styles.vitrina, className ?? ''].join(' ')}>
      {poses.map((pose, i) => (
        <li
          key={pose}
          className={styles.baldosa}
          style={{ '--i': i, '--giro': giros[i % giros.length] } as React.CSSProperties}
        >
          {cuadros.map(({ angulo, demora }, f) => (
            <Image
              key={angulo}
              src={vistas[pose][angulo]}
              alt={f === 0 ? `La figura de Zúko ${nombres[pose]}, impresa en 3D` : ''}
              aria-hidden={f === 0 ? undefined : true}
              data-base={f === 0 ? '' : undefined}
              className={styles.cuadro}
              style={{ '--d': demora } as React.CSSProperties}
              sizes="(max-width: 760px) 110px, 250px"
            />
          ))}
          {encima}
        </li>
      ))}
    </ul>
  );
}
