import type { CSSProperties } from 'react';
import { patrones } from '@/marca';
import Piedra from './Piedra';
import styles from './Arroyo.module.css';

// El dique: piedras de la paleta, una al lado de la otra, cruzando el arroyo.
// Sin troncos (lista negra). [izquierda en %, ancho relativo, forma, tono]
// Se pisan un poco entre ellas, y una de cada dos queda apenas más atrás.
const dique: [number, number, 0 | 1 | 2, 'claro' | 'medio'][] = [
  [10, 0.9, 0, 'medio'],
  [13.5, 1.1, 1, 'claro'],
  [17.5, 0.85, 2, 'medio'],
  [21, 1.2, 0, 'claro'],
  [25.5, 0.9, 1, 'medio'],
  [29, 1.05, 2, 'claro'],
  [33, 1.15, 0, 'medio'],
  [37.5, 0.9, 1, 'claro'],
  [41, 1.1, 2, 'medio'],
  [45, 0.95, 0, 'claro'],
  [48.5, 1.2, 1, 'medio'],
  [53, 0.85, 2, 'claro'],
];

/**
 * El arroyo de F1: el agua es el patrón de ondas de la marca (las ondas del
 * dique), echado hacia atrás en perspectiva para que sea un plano de agua y no
 * una baldosa. Encima, el reflejo del sol y el reflejo del cielo; cruzándolo, el
 * dique de piedras, con espuma que cae del lado de acá.
 *
 * Con "reducir movimiento" el patrón animado (SMIL, no se frena solo) se cambia
 * por la baldosa quieta: lo hace el CSS con las dos variables de abajo.
 * Nada de producto delante del agua: la figura está en la orilla.
 */
export default function Arroyo({ capa }: { capa: string }) {
  const ondas = {
    '--ondas-animado': `url(${patrones.ondas.animado.src})`,
    '--ondas-quieto': `url(${patrones.ondas.baldosa.src})`,
  } as CSSProperties;

  return (
    <div className={capa} aria-hidden>
      <div className={styles.arroyo} style={ondas}>
        <div className={styles.agua} />
        <div className={styles.reflejoCielo} />
        <div className={styles.reflejoSol}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
      </div>
      <div className={styles.dique}>
        {dique.map(([izq, ancho, forma, tono], i) => (
          <div
            key={i}
            className={styles.piedra}
            style={{ '--izq': `${izq}%`, '--ancho': ancho, '--i': i } as CSSProperties}
          >
            <Piedra forma={forma} tono={tono} />
            <span className={styles.espuma} />
          </div>
        ))}
      </div>
    </div>
  );
}
