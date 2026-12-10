import Image from 'next/image';
import { animados, poseSegun, saluda3dTransparente } from '@/marca';
import Cartel from './Cartel';
import Piedra from './Piedra';
import styles from './Orilla.module.css';

/**
 * La orilla de acá (F1), el plano más cercano: el que más se mueve.
 * - La arena, amarilla donde le pega el sol, con la espuma del borde.
 * - Zúko saluda (bienvenida: es el primer contacto), parado en su lugar.
 * - El cartel con las dos acciones.
 * - La figura impresa sobre una piedra, a la izquierda: una cosa que encontrás
 *   en la orilla, no una vidriera. Delante de ella no hay patrón: atrás tiene
 *   arena (el banco de la izquierda es más alto).
 * La banda sigue por debajo de la pantalla: con el scroll sube, y no se ve el borde.
 */
export default function Orilla({ capa }: { capa: string }) {
  return (
    <div className={capa}>
      <div className={styles.arena} aria-hidden>
        <svg className={styles.suelo} viewBox="0 0 1440 400" preserveAspectRatio="none" focusable="false">
          <defs>
            <linearGradient id="f1-arena" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#EDC55B" />
              <stop offset="0.3" stopColor="#E8CCAD" />
              <stop offset="1" stopColor="#E8CCAD" />
            </linearGradient>
          </defs>
          <path
            d="M0 10 C120 0 260 22 360 50 C480 86 600 96 760 92 C940 88 1100 70 1260 74 C1360 76 1410 70 1440 66 L1440 400 L0 400 Z"
            fill="url(#f1-arena)"
          />
          <path
            d="M0 10 C120 0 260 22 360 50 C480 86 600 96 760 92 C940 88 1100 70 1260 74 C1360 76 1410 70 1440 66"
            fill="none"
            stroke="#FFFAF2"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.85"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* La sombra de la orilla hacia abajo: el plano de acá en penumbra. */}
        <span className={styles.penumbra} />
        <Piedra forma={1} tono="claro" className={`${styles.canto} ${styles.canto1}`} />
        <Piedra forma={2} tono="medio" className={`${styles.canto} ${styles.canto2}`} />
        <Piedra forma={0} tono="claro" className={`${styles.canto} ${styles.canto3}`} />
      </div>

      <div className={styles.hallazgo}>
        <Piedra forma={1} tono="claro" className={styles.base} />
        <Image
          src={saluda3dTransparente}
          alt="Una figura de Zúko impresa en 3D, apoyada en una piedra de la orilla"
          className={styles.figura}
          sizes="(max-width: 760px) 32vw, 16vw"
        />
        <Piedra forma={2} tono="claro" className={styles.delante} />
      </div>

      <Cartel />

      <div className={styles.zuko}>
        <span className={styles.sombraZuko} aria-hidden />
        <Image
          src={animados.naranja[poseSegun.bienvenida]}
          alt="Zúko, el castor de Zuco, te saluda desde la orilla"
          className={styles.zukoImg}
          sizes="(max-width: 760px) 44vw, 24vw"
          loading="eager"
          fetchPriority="high"
        />
      </div>
    </div>
  );
}
