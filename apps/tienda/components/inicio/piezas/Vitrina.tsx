import Image from 'next/image';
import { vistas, type Angulo, type PoseFigura } from '@/marca';
import styles from './Vitrina.module.css';

/** Una baldosa: qué figura, y desde qué ángulo se la ve quieta. */
type Toma = { pose: PoseFigura; angulo: Angulo };

type Props = {
  tomas: Toma[];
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

const desde: Record<Angulo, string> = {
  'tres-cuartos': '',
  costado: ', de costado',
  espalda: ', de espaldas',
  frente: ', de frente',
};

// El orden en que da la vuelta. Cada cuadro espera 0,6 s (ciclo de 2,4 s).
const vuelta: Angulo[] = ['tres-cuartos', 'costado', 'espalda', 'frente'];

const giros = ['-4deg', '3deg', '-2deg', '5deg'];

/**
 * La vitrina de la tienda: figuras que dan la vuelta cuando pasás por la puerta.
 * Muestra producto (lo que a P0 le faltaba), no un dibujo. La vuelta arranca en
 * el ángulo en que cada una está quieta, así al entrar no pega un salto.
 */
export default function Vitrina({ tomas, className, encima }: Props) {
  return (
    <ul className={[styles.vitrina, className ?? ''].join(' ')}>
      {tomas.map(({ pose, angulo: quieta }, i) => {
        const primero = vuelta.indexOf(quieta);
        return (
          <li
            key={`${pose}-${quieta}`}
            className={styles.baldosa}
            style={{ '--i': i, '--giro': giros[i % giros.length] } as React.CSSProperties}
          >
            {vuelta.map((angulo, f) => {
              const turno = (f - primero + vuelta.length) % vuelta.length;
              const base = turno === 0;
              return (
                <Image
                  key={angulo}
                  src={vistas[pose][angulo]}
                  alt={base ? `La figura de Zúko ${nombres[pose]}, impresa en 3D${desde[angulo]}` : ''}
                  aria-hidden={base ? undefined : true}
                  data-base={base ? '' : undefined}
                  className={styles.cuadro}
                  style={{ '--d': `${turno * 0.6}s` } as React.CSSProperties}
                  sizes="(max-width: 760px) 110px, 250px"
                />
              );
            })}
            {encima}
          </li>
        );
      })}
    </ul>
  );
}
