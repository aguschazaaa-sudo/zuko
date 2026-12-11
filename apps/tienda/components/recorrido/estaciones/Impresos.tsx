// Cosas impresas en 3D, vistas desde arriba sobre la mesa (estación 2 del
// recorrido): un llavero, una maceta, un engranaje, un organizador y un bicho
// articulado. Dibujo plano, como los útiles del taller (Utiles.tsx): colores
// sólo de la paleta, sin grano ni líneas de impresión (lista negra: texturas).
// Son decorado (el nombre va en su etiqueta): aria-hidden. Cada uno llena la
// caja que le da su Objeto; su sombra es el mismo dibujo teñido (Objeto).
// TODO(dato): inventado — los ejemplos de lo que se imprime (Agus los cambia).

const c = {
  tinta: '#5A2E0E',
  naranja: '#EC802B',
  sombra: '#B8571A',
  amarillo: '#EDC55B',
  teal: '#66BCB4',
  marron: '#E8CCAD',
  blanco: '#FFFAF2',
} as const;

const svg = { width: '100%', height: '100%', 'aria-hidden': true, focusable: 'false' } as const;

/** Un llavero con forma de casita, con su argolla (120 × 150). */
export function Llavero() {
  return (
    <svg viewBox="0 0 120 150" {...svg}>
      <path d="M18 78 L60 44 L102 78 V136 Q102 144 94 144 H26 Q18 144 18 136 Z" fill={c.amarillo} />
      <path d="M12 80 L60 40 L108 80" fill="none" stroke={c.naranja} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="28" y="88" width="16" height="14" rx="3" fill={c.blanco} opacity="0.75" />
      <rect x="76" y="88" width="16" height="14" rx="3" fill={c.blanco} opacity="0.75" />
      <rect x="50" y="108" width="20" height="36" rx="10" fill={c.sombra} opacity="0.55" />
      {/* El agujero deja ver la mesa; la argolla pasa por ahí. */}
      <circle cx="60" cy="60" r="5.5" fill={c.teal} />
      <circle cx="60" cy="40" r="20" fill="none" stroke={c.marron} strokeWidth="6" />
      <circle cx="60" cy="40" r="20" fill="none" stroke={c.sombra} strokeWidth="1.2" opacity="0.45" />
    </svg>
  );
}

/** Una maceta hexagonal, con tierra y piedritas (140 × 140). */
export function Maceta() {
  const afuera = '70,8 124,39 124,101 70,132 16,101 16,39';
  const adentro = '70,20 114,45 114,95 70,120 26,95 26,45';
  return (
    <svg viewBox="0 0 140 140" {...svg}>
      <polygon points={afuera} fill={c.naranja} />
      <path d="M70 8 V20 M124 39 L114 45 M124 101 L114 95 M70 132 V120 M16 101 L26 95 M16 39 L26 45" stroke={c.blanco} strokeWidth="2" opacity="0.3" />
      <polygon points={adentro} fill={c.sombra} />
      <circle cx="70" cy="70" r="40" fill={c.tinta} />
      <circle cx="56" cy="60" r="5" fill={c.marron} />
      <circle cx="82" cy="78" r="4" fill={c.marron} />
      <circle cx="74" cy="54" r="3" fill={c.marron} opacity="0.8" />
    </svg>
  );
}

// Los dientes del engranaje: 12, calculados una vez (los mismos en el servidor y
// en el navegador: redondeados a un decimal).
const dientes = (() => {
  const n = 12;
  const paso = (Math.PI * 2) / n;
  const punto = (a: number, r: number) => `${(70 + r * Math.cos(a)).toFixed(1)},${(70 + r * Math.sin(a)).toFixed(1)}`;
  return Array.from({ length: n }, (_, i) => {
    const a = i * paso;
    return [punto(a - paso * 0.28, 52), punto(a - paso * 0.13, 65), punto(a + paso * 0.13, 65), punto(a + paso * 0.28, 52)].join(' ');
  }).join(' ');
})();

/** Un repuesto: un engranaje con el eje en D (140 × 140). */
export function Engranaje() {
  return (
    <svg viewBox="0 0 140 140" {...svg}>
      <polygon points={dientes} fill={c.blanco} />
      <circle cx="70" cy="70" r="53" fill={c.blanco} />
      <circle cx="70" cy="70" r="34" fill="none" stroke={c.marron} strokeWidth="5" />
      <circle cx="70" cy="70" r="19" fill={c.marron} />
      <path d="M63.3 64 H76.7 A9 9 0 1 1 63.3 64 Z" fill={c.teal} />
    </svg>
  );
}

/** Un organizador de escritorio con compartimentos y dos lápices (170 × 120). */
export function Organizador() {
  return (
    <svg viewBox="0 0 170 120" {...svg}>
      <rect x="4" y="4" width="162" height="112" rx="12" fill={c.marron} />
      <g fill={c.sombra} fillOpacity="0.3">
        <rect x="14" y="14" width="66" height="92" rx="6" />
        <rect x="90" y="14" width="66" height="40" rx="6" />
        <rect x="90" y="64" width="30" height="42" rx="6" />
        <rect x="126" y="64" width="30" height="42" rx="6" />
      </g>
      <rect x="26" y="24" width="11" height="72" rx="4" fill={c.amarillo} transform="rotate(-8 31 60)" />
      <rect x="50" y="26" width="11" height="70" rx="4" fill={c.naranja} transform="rotate(6 55 61)" />
      <rect x="100" y="24" width="44" height="18" rx="4" fill={c.blanco} transform="rotate(-6 122 33)" />
    </svg>
  );
}

// El cuerpo del bicho: anillos sobre una curva en S (centro y giro de cada uno).
const anillos: [number, number, number][] = [
  [30, 67, 14],
  [48, 69, -1],
  [66, 66, -15],
  [84, 60, -24],
  [102, 51, -24],
  [120, 44, -17],
  [138, 41, -3],
];

/** Un bicho articulado: anillos que se mueven, patitas y antenas (200 × 110). */
export function BichoArticulado() {
  return (
    <svg viewBox="0 0 200 110" {...svg}>
      <polygon points="8,74 24,60 26,76" fill={c.sombra} />
      {anillos.map(([x, y, giro], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${giro})`}>
          <rect x="-2" y="-25" width="4" height="9" rx="2" fill={c.sombra} />
          <rect x="-2" y="16" width="4" height="9" rx="2" fill={c.sombra} />
          <rect x="-7.5" y="-17" width="15" height="34" rx="6" fill={i % 2 ? c.amarillo : c.naranja} />
        </g>
      ))}
      <path d="M170 34 L184 20 M170 52 L184 66" stroke={c.tinta} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="160" cy="43" r="15" fill={c.naranja} />
      <circle cx="167" cy="37" r="2.8" fill={c.tinta} />
      <circle cx="167" cy="50" r="2.8" fill={c.tinta} />
    </svg>
  );
}
