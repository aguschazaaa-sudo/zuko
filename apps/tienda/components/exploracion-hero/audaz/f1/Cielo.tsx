import styles from './Cielo.module.css';

/** Una nube plana, blanco cálido con la panza teñida por el sol de la tarde. */
function Nube({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 220 80" focusable="false">
      <path
        d="M18 66 C4 66 2 48 16 44 C14 28 34 20 48 30 C54 12 82 6 96 22 C108 4 142 6 148 28 C166 20 190 30 186 46 C204 46 214 66 196 66 Z"
        fill="#FFFAF2"
      />
      <path d="M18 66 C40 58 170 58 196 66 Z" fill="#EDC55B" opacity="0.45" />
    </svg>
  );
}

/**
 * El cielo de la tarde de F1: crema arriba, amarillo hacia las lomas y naranja
 * en el horizonte (todo de la paleta). El sol está bajo, a la derecha del medio,
 * y se esconde detrás de las lomas; con el scroll baja un poco más (lo mueve
 * `--sc` en el CSS). Tres nubes que se corren despacio. Todo decorativo.
 */
export default function Cielo({ capa, capaSol }: { capa: string; capaSol: string }) {
  return (
    <>
      <div className={capa} aria-hidden>
        <div className={styles.cielo} />
        <Nube className={`${styles.nube} ${styles.nube1}`} />
        <Nube className={`${styles.nube} ${styles.nube2}`} />
        <Nube className={`${styles.nube} ${styles.nube3}`} />
      </div>
      <div className={capaSol} aria-hidden>
        <div className={styles.lugarSol}>
          <div className={styles.entraSol}>
            <span className={styles.rayos} />
            <span className={styles.halo} />
            <span className={styles.sol} />
          </div>
        </div>
      </div>
    </>
  );
}
