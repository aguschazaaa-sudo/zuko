import Image from 'next/image';
import { animados, type ColorAnimado } from '@/marca';
import { PINTURAS, type PoseJuego } from './juego';
import styles from './ZukoJuguete.module.css';

const QUE_HACE: Record<PoseJuego, string> = {
  saluda: 'saludando',
  contento: 'contento',
  'se-rie': 'riéndose',
};

type Props = {
  pose: PoseJuego;
  color: ColorAnimado;
  /** Cuenta las jugadas: cambia la key de la imagen y así se repite el rebote. */
  jugada: number;
  /** Lo que dice el globo (el lector de pantalla lo oye por la región viva de HeroJuguete). */
  dice: string;
  luz: boolean;
  alTocar: () => void;
};

/**
 * Zúko de juguete: un botón enorme. Al tocarlo (mouse, dedo, Enter o espacio)
 * cambia de pose y rebota; detrás tiene un disco que cambia de color cuando lo
 * pintan, para que Zúko nunca quede sobre su mismo color. Arriba, el globo con lo
 * que dice. `data-inclina` lo usa HeroJuguete para que Zúko mire hacia el mouse.
 */
export default function ZukoJuguete({ pose, color, jugada, dice, luz, alTocar }: Props) {
  const pintura = PINTURAS[color];
  return (
    <div className={`${styles.juguete} ${luz ? '' : styles.sinLuz}`}>
      <div className={styles.disco} style={{ '--disco': pintura.disco } as React.CSSProperties} aria-hidden>
        {/* Una onda del color nuevo, cada vez que lo pintan. */}
        <span key={color} className={styles.onda} />
      </div>
      <p key={`${dice}-${jugada}`} className={styles.globo} aria-hidden>
        {dice}
      </p>
      <button
        type="button"
        className={styles.zuko}
        onClick={alTocar}
        aria-label={`Tocar a Zúko (ahora está ${QUE_HACE[pose]}, pintado de ${pintura.nombre})`}
      >
        <span className={styles.inclina} data-inclina>
          <span className={styles.meneo}>
            <Image
              key={`${pose}-${color}-${jugada}`}
              src={animados[color][pose]}
              alt=""
              priority
              className={`${styles.img} ${jugada > 0 ? styles.rebota : ''}`}
            />
          </span>
        </span>
      </button>
    </div>
  );
}
