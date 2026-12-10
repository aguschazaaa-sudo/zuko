import Casa from './Casa';
import styles from './Lomas.module.css';

/**
 * Las lomas de F1, en dos planos que se mueven a distinta velocidad:
 * - lejos, marrón claro y lavadas por la luz de la tarde (aire entre medio);
 * - cerca, teal que se oscurece hacia abajo, con la casa encima.
 * Cada plano es un SVG que se estira al ancho (preserveAspectRatio="none"): una
 * silueta de loma aguanta el estiramiento; la casa va aparte, sin estirarse.
 * Recibe las clases de capa del hero (la profundidad del parallax es de él).
 */
type Props = {
  capaLejos: string;
  capaCerca: string;
};

export default function Lomas({ capaLejos, capaCerca }: Props) {
  return (
    <>
      <div className={capaLejos} aria-hidden>
        <div className={`${styles.banda} ${styles.lejos}`}>
          <svg viewBox="0 0 1440 300" preserveAspectRatio="none" focusable="false">
            {/* La bruma: lo lejano se lava con el amarillo del cielo hacia la cresta. */}
            <defs>
              <linearGradient id="f1-loma-lejos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.1" stopColor="#EDC55B" />
                <stop offset="0.5" stopColor="#E8CCAD" />
              </linearGradient>
            </defs>
            <path
              d="M0 128 C110 86 220 70 340 94 C460 118 540 52 700 58 C860 64 950 132 1080 116 C1210 100 1320 44 1440 72 L1440 300 L0 300 Z"
              fill="url(#f1-loma-lejos)"
            />
            {/* Filo iluminado: el sol de la tarde pega en la cresta. */}
            <path
              d="M0 128 C110 86 220 70 340 94 C460 118 540 52 700 58 C860 64 950 132 1080 116 C1210 100 1320 44 1440 72"
              fill="none"
              stroke="#FFFAF2"
              strokeWidth="3"
              opacity="0.7"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </div>

      <div className={capaCerca}>
        <div className={`${styles.banda} ${styles.cerca}`}>
          <svg viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden focusable="false">
            <defs>
              <linearGradient id="f1-loma-cerca" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#66BCB4" />
                <stop offset="0.55" stopColor="#66BCB4" />
                <stop offset="1" stopColor="#173B37" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <path
              d="M0 96 C140 60 300 40 460 70 C600 96 700 120 820 94 C960 64 1060 20 1200 30 C1320 38 1390 70 1440 86 L1440 300 L0 300 Z"
              fill="url(#f1-loma-cerca)"
            />
            <path
              d="M0 96 C140 60 300 40 460 70 C600 96 700 120 820 94 C960 64 1060 20 1200 30 C1320 38 1390 70 1440 86"
              fill="none"
              stroke="#EDC55B"
              strokeWidth="3"
              opacity="0.75"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <Casa className={styles.casa} />
        </div>
      </div>
    </>
  );
}
