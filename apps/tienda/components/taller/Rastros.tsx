// Los rastros de uso de la mesa del taller (variante "mesa usada", 2026-12-10):
// lo que deja una plancha de corte que se usa todos los días. Vistos desde
// arriba, dibujados a mano en SVG con colores planos de la paleta, como los
// útiles (Utiles.tsx). Son decorado: aria-hidden. Pocos y en los márgenes: la
// mesa tiene que verse usada, no sucia.
import Objeto from './Objeto';
import styles from './Rastros.module.css';

/**
 * Lo que quedó suelto sobre la mesa: migas de goma al lado de la hoja, y el
 * soporte y el filamento que se le sacaron a la figura recién impresa. Casi no
 * tienen altura (apenas se mueven con la luz) y llegan después que los útiles.
 */
export function RastrosSueltos() {
  return (
    <>
      <Objeto className={styles.migas} alto={0.05} desde={['-6vw', '4vh', 20]} demora={1.2}>
        <MigasDeGoma />
      </Objeto>
      {/* Sin sombra: la sombra de Objeto rellena los trazos, y un hilo así de fino casi no la tiene. */}
      <Objeto
        className={styles.filamento}
        alto={0.05}
        giro={-8}
        desde={['4vw', '8vh', 30]}
        demora={1.3}
        sombra={<></>}
      >
        <Filamento />
      </Objeto>
      <Objeto className={styles.soporte} alto={0.12} giro={14} desde={['6vw', '10vh', 60]} demora={1.35}>
        <SoporteArrancado />
      </Objeto>
    </>
  );
}

/**
 * Lo que queda marcado en la plancha misma: cortes de cúter y grafito.
 * Va adentro de lo impreso de la Plancha, así entra barriendo con la
 * cuadrícula y queda debajo de la penumbra y de todos los objetos.
 */
export function MarcasDePlancha() {
  return (
    <div className={styles.marcas}>
      {/* Al lado de donde se apoya la regla: dos cortes paralelos. */}
      <span className={`${styles.corte} ${styles.c1}`} />
      <span className={`${styles.corte} ${styles.c2}`} />
      {/* Uno largo sobre una línea de la cuadrícula, entre la ficha y la hoja. */}
      <span className={`${styles.corte} ${styles.c3}`} />
      {/* Unos cortos que se cruzan: ahí se recortó algo chico. */}
      <span className={`${styles.corte} ${styles.c4}`} />
      <span className={`${styles.corte} ${styles.c5}`} />
      <span className={`${styles.corte} ${styles.c6}`} />
      {/* Uno casi vertical, contra el borde derecho. */}
      <span className={`${styles.corte} ${styles.c7}`} />
      {/* Grafito: donde apoya la mano al dibujar (diestra: abajo a la derecha de la hoja). */}
      <span className={`${styles.grafito} ${styles.g1}`} />
      <span className={`${styles.grafito} ${styles.g2}`} />
    </div>
  );
}

/** Migas de goma de borrar, enruladas, al lado de la hoja (120 × 80). */
export function MigasDeGoma() {
  const migas = [
    { d: 'M14 20 C18 16 24 18 22 23 C20 27 14 26 14 20', c: '#E8CCAD' },
    { d: 'M38 12 C44 10 48 14 45 18', c: '#FFFAF2' },
    { d: 'M30 40 C34 34 42 36 40 42 C38 47 31 46 30 40', c: '#E8CCAD' },
    { d: 'M62 28 C66 24 72 27 70 31', c: '#E8CCAD' },
    { d: 'M54 58 C60 54 66 58 62 62 C59 65 54 63 54 58', c: '#FFFAF2' },
    { d: 'M84 46 C88 43 92 46 90 49', c: '#E8CCAD' },
    { d: 'M100 66 C104 63 108 66 105 69', c: '#FFFAF2' },
    { d: 'M20 62 C23 59 27 61 25 64', c: '#E8CCAD' },
  ];
  return (
    <svg viewBox="0 0 120 80" width="100%" height="100%" aria-hidden focusable="false">
      {migas.map(({ d, c }) => (
        <path key={d} d={d} fill={c} stroke={c} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/**
 * Un soporte arrancado de una figura recién impresa, con un pedazo de la base
 * (el brim) y su enrejado, del mismo naranja que la figura (140 × 100).
 */
export function SoporteArrancado() {
  return (
    <svg viewBox="0 0 140 100" width="100%" height="100%" aria-hidden focusable="false">
      {/* El pedazo de base: chato, con el borde de la rotura irregular a la derecha. */}
      <path
        d="M10 30 L84 18 L92 30 L86 38 L96 52 L88 62 L98 76 L22 88 Q8 90 6 76 L4 42 Q4 32 10 30 Z"
        fill="#EC802B"
      />
      {/* El enrejado del soporte, visto desde arriba. */}
      <g fill="none" stroke="#B8571A" strokeWidth="2.4" strokeLinejoin="round" opacity="0.75">
        <path d="M14 40 L26 34 L38 46 L50 32 L62 44 L74 30 L84 40" />
        <path d="M14 56 L26 48 L38 60 L50 46 L62 58 L74 44 L88 56" />
        <path d="M14 72 L26 64 L38 76 L50 62 L62 74 L74 60 L90 72" />
      </g>
      {/* El brillo del plástico. */}
      <path d="M12 36 L82 24" stroke="#FFFAF2" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      {/* Dos patitas del soporte que quedaron sueltas al lado. */}
      <rect x="108" y="28" width="22" height="6" rx="3" fill="#EC802B" transform="rotate(32 119 31)" />
      <rect x="112" y="62" width="16" height="6" rx="3" fill="#EC802B" transform="rotate(-18 120 65)" />
    </svg>
  );
}

/** Hilitos de filamento (el "stringing" de la impresión): naranja y uno blanco (160 × 100). */
export function Filamento() {
  const hilo = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 160 100" width="100%" height="100%" aria-hidden focusable="false">
      <path
        {...hilo}
        d="M6 70 C30 62 34 30 56 34 C78 38 62 66 84 64 C100 62 98 44 112 46 C128 48 126 70 152 60"
        stroke="#EC802B"
        strokeWidth="2"
      />
      <path {...hilo} d="M40 86 C52 74 66 92 80 80 C90 72 102 84 114 78" stroke="#EC802B" strokeWidth="1.6" />
      <path {...hilo} d="M70 16 C82 8 92 26 104 14 C110 8 118 12 122 18" stroke="#FFFAF2" strokeWidth="1.6" />
    </svg>
  );
}
