import type { CSSProperties, ReactNode } from 'react';
import styles from './Objeto.module.css';

type Props = {
  /** Dónde está y cuánto mide (lo pone el hero). */
  className: string;
  /** Qué tan alto está sobre la mesa: mueve más el cuerpo y aleja más la sombra. */
  alto?: number;
  /** Giro final sobre la mesa, en grados. */
  giro?: number;
  /** De dónde llega al entrar: desplazamiento x, y (CSS) y giro inicial. */
  desde: [string, string, number];
  /** Cuándo llega, en segundos. */
  demora: number;
  /**
   * La forma de la sombra. Sin esto, la sombra es el mismo dibujo (`children`),
   * teñido y difuminado: sólo para objetos que no tienen enlaces adentro.
   */
  sombra?: ReactNode;
  children: ReactNode;
};

/** Dónde y cómo apoya un objeto, sin su dibujo: lo que pasan los juegos (juegos/). */
export type PropsDeObjeto = Omit<Props, 'children' | 'sombra'>;

/**
 * Un objeto sobre la mesa de F2, visto desde arriba.
 * - Entra (CSS, primer pintado) desde afuera de la mesa y se acomoda con rebote;
 *   la sombra aparece cuando apoya.
 * - Con el mouse (variables --mx y --my del hero) el cuerpo se corre hacia el
 *   mouse y la sombra hacia el otro lado: la lámpara sigue al mouse. Cuanto más
 *   alto está el objeto, más se corre todo.
 * Sólo transform y opacity. Con "reducir movimiento" queda en su lugar final.
 */
export default function Objeto({ className, alto = 1, giro = 0, desde, demora, sombra, children }: Props) {
  const vars = {
    '--alto': alto,
    '--giro': `${giro}deg`,
    '--dx': desde[0],
    '--dy': desde[1],
    '--dr': `${desde[2]}deg`,
    '--demora': `${demora}s`,
  } as CSSProperties;

  return (
    <div className={`${styles.objeto} ${className}`} style={vars}>
      <div className={styles.entra}>
        <div className={styles.sombra} aria-hidden inert>
          {sombra ?? children}
        </div>
        <div className={styles.cuerpo}>{children}</div>
      </div>
    </div>
  );
}
