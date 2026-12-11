// Los rastros de uso de la mesa del taller (la "mesa usada", 2026-12-10, la
// llegada del recorrido de /a-pedido): lo que deja una plancha de corte que se
// usa todos los días. Vistos desde arriba, dibujados a mano en SVG con colores
// planos de la paleta, como los útiles (Utiles.tsx). Son decorado: aria-hidden.
// Pocos y en los márgenes: la mesa tiene que verse usada, no sucia.
import Objeto, { type PropsDeObjeto } from './Objeto';
import styles from './Rastros.module.css';

/** Dónde están las migas de goma: las usa su easter egg (juegos/MigasQueSeSoplan). */
export const lugarMigas: PropsDeObjeto = { className: styles.migas, alto: 0.05, desde: ['-6vw', '4vh', 20], demora: 1.2 };

/**
 * Lo que quedó suelto sobre la mesa: el soporte y el filamento que se le
 * sacaron a la figura recién impresa. Casi no tienen altura (apenas se mueven
 * con la luz) y llegan después que los útiles. Las migas de goma, al lado de la
 * hoja, son un easter egg (juegos/MigasQueSeSoplan) y van justo antes.
 */
export function RastrosSueltos() {
  return (
    <>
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
      <Objeto
        className={styles.soporte}
        alto={0.12}
        giro={-6}
        desde={['6vw', '10vh', 40]}
        demora={1.35}
        sombra={<SombraSoporte />}
      >
        <SoporteArrancado />
      </Objeto>
    </>
  );
}

/**
 * Lo que queda marcado en la plancha misma: cortes de cúter y grafito.
 * Va en la llegada del recorrido, debajo de todos los objetos, y entra
 * barriendo con la cuadrícula (lo barre la llegada, Recorrido.module.css).
 */
export function MarcasDePlancha() {
  return (
    <div className={styles.marcas} aria-hidden>
      {/* Al lado de donde se apoya la regla: uno pegado a su borde y dos paralelos. */}
      <span className={`${styles.corte} ${styles.c9}`} />
      <span className={`${styles.corte} ${styles.c1}`} />
      <span className={`${styles.corte} ${styles.c2}`} />
      {/* Uno largo sobre una línea de la cuadrícula, entre la ficha y la hoja, y
          otro en escuadra que lo cruza: ahí se cortó un rectángulo. */}
      <span className={`${styles.corte} ${styles.c3}`} />
      <span className={`${styles.corte} ${styles.c10}`} />
      {/* Unos cortos que se cruzan, abajo a la izquierda: ahí se recortó algo chico. */}
      <span className={`${styles.corte} ${styles.c4}`} />
      <span className={`${styles.corte} ${styles.c5}`} />
      <span className={`${styles.corte} ${styles.c6}`} />
      {/* Uno casi vertical, contra el borde derecho, y uno sobre una línea, arriba a la derecha. */}
      <span className={`${styles.corte} ${styles.c7}`} />
      <span className={`${styles.corte} ${styles.c8}`} />
      {/* Grafito: donde apoya la mano al dibujar (diestra: abajo a la derecha de la hoja). */}
      <span className={`${styles.grafito} ${styles.g1}`} />
      <span className={`${styles.grafito} ${styles.g3}`} />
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

// El contorno del soporte acostado: la base abajo y el borde de arriba roto.
const contornoSoporte =
  'M6 70 L10 29 L22 26 L31 29 L44 24 L55 28 L66 25 L78 29 L90 23 L101 27 L113 24 L124 29 L137 24 L149 27 L160 23 L172 28 L184 26 L186 67 L190 67 Q195 67 195 72 L194 80 Q193 83 187 83 L10 85 Q4 85 4 80 L4 75 Q4 70 6 70 Z';

/**
 * Un soporte arrancado de una figura recién impresa, acostado y visto de
 * costado (200 × 90): abajo la base finita (el raft), arriba las paredecitas en
 * rejilla y el borde de arriba roto, con las marquitas de donde se despegó de la
 * figura. Del naranja de la figura, con el brillo y la sombra de los útiles, y
 * un hilito de filamento que le quedó colgando de una punta.
 */
function SoporteArrancado() {
  const linea = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 200 90" width="100%" height="100%" aria-hidden focusable="false">
      {/* La rejilla: dos zigzags corridos medio paso (el de atrás, en sombra). */}
      <path
        {...linea}
        d="M8 69 L20 29 L32 69 L44 27 L56 69 L68 28 L80 69 L92 26 L104 69 L116 27 L128 69 L140 26 L152 69 L164 26 L176 69 L184 30"
        stroke="#B8571A"
        strokeWidth="3"
        opacity="0.8"
      />
      <path
        {...linea}
        d="M10 32 L14 69 L26 28 L38 69 L50 27 L62 69 L74 28 L86 69 L98 25 L110 69 L122 27 L134 69 L146 25 L158 69 L170 26 L182 69"
        stroke="#EC802B"
        strokeWidth="3.6"
      />
      {/* El borde de arriba, roto donde se despegó de la figura. */}
      <path
        {...linea}
        d="M10 30 L22 27 L31 30 L44 25 L55 29 L66 26 L78 30 L90 24 L101 28 L113 25 L124 30 L137 25 L149 28 L160 24 L172 29 L184 27"
        stroke="#EC802B"
        strokeWidth="5"
      />
      {/* Las marquitas: puntitas que quedaron paradas y mordiscos más claros. */}
      <path {...linea} d="M24 26 V21 M57 28 V23 M92 23 V18 M126 29 V24 M162 23 V18" stroke="#EC802B" strokeWidth="2.6" />
      <path
        {...linea}
        d="M37 27 H42 M71 28 H76 M106 26 H111 M142 26 H147 M176 28 H180"
        stroke="#FFFAF2"
        strokeWidth="1.6"
        opacity="0.55"
      />
      {/* La base: chata y larga, con el brillo arriba y la sombra abajo. */}
      <path d="M6 70 L188 67 Q195 67 195 72 L194 80 Q193 83 187 83 L10 85 Q4 85 4 80 L4 75 Q4 70 6 70 Z" fill="#EC802B" />
      <path d="M4 79 L194 76 L194 80 Q193 83 187 83 L10 85 Q4 85 4 80 Z" fill="#B8571A" opacity="0.45" />
      <path {...linea} d="M10 72 L186 69" stroke="#FFFAF2" strokeWidth="1.6" opacity="0.45" />
      {/* El hilito de filamento que sale de la punta. */}
      <path {...linea} d="M184 27 C193 19 186 9 197 3" stroke="#EC802B" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * La sombra del soporte: su contorno, sin los huecos de la rejilla (con el
 * desenfoque no se verían) y sin el hilito, que no hace sombra.
 */
function SombraSoporte() {
  return (
    <svg viewBox="0 0 200 90" width="100%" height="100%" aria-hidden focusable="false">
      <path d={contornoSoporte} />
    </svg>
  );
}

/** Hilitos de filamento (el "stringing" de la impresión): naranja y uno blanco (160 × 100). */
function Filamento() {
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
