// Los útiles de la mesa de F2, vistos desde arriba y dibujados a mano en SVG:
// lápiz, regla y rollo de cinta. Colores planos de la paleta, sin madera ni
// grano (lista negra: texturas). Son decorado: aria-hidden. Cada uno llena la
// caja que le da su Objeto.

const colorLapiz = {
  amarillo: '#EDC55B',
  teal: '#66BCB4',
  naranja: '#EC802B',
} as const;

/** Un lápiz acostado, con la punta a la derecha (300 × 24). */
export function Lapiz({ color = 'amarillo' }: { color?: keyof typeof colorLapiz }) {
  return (
    <svg viewBox="0 0 300 24" width="100%" height="100%" preserveAspectRatio="none" aria-hidden focusable="false">
      <rect x="0" y="1" width="28" height="22" rx="5" fill="#EC802B" />
      <rect x="24" y="0" width="22" height="24" fill="#E8CCAD" />
      <path d="M31 0 V24 M38 0 V24" stroke="#FFFAF2" strokeWidth="2" />
      <rect x="46" y="0" width="202" height="24" fill={colorLapiz[color]} />
      <rect x="46" y="0" width="202" height="7" fill="#FFFAF2" opacity="0.4" />
      <rect x="46" y="17" width="202" height="7" fill="#B8571A" opacity="0.3" />
      <polygon points="248,0 284,9.5 284,14.5 248,24" fill="#E8CCAD" />
      <polygon points="284,9.5 299,12 284,14.5" fill="#5A2E0E" />
    </svg>
  );
}

/** La regla, de plástico blanco cálido, con sus rayitas (400 × 52). */
export function Regla() {
  const rayas = Array.from({ length: 39 }, (_, i) => (i + 1) * 10);
  return (
    <svg viewBox="0 0 400 52" width="100%" height="100%" aria-hidden focusable="false">
      <rect x="0" y="0" width="400" height="52" rx="6" fill="#FFFAF2" />
      <rect x="0" y="44" width="400" height="8" rx="3" fill="#E8CCAD" opacity="0.7" />
      {rayas.map((x) => (
        <line
          key={x}
          x1={x}
          x2={x}
          y1="0"
          y2={x % 50 === 0 ? 20 : 10}
          stroke="#5A2E0E"
          strokeWidth={x % 50 === 0 ? 2 : 1.2}
        />
      ))}
      {[50, 100, 150, 200, 250, 300, 350].map((x, i) => (
        <text key={x} x={x} y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#5A2E0E" fontFamily="var(--font-texto)">
          {i + 1}
        </text>
      ))}
    </svg>
  );
}

/**
 * Una hoja de antes, quedó debajo de la regla: el boceto a medio hacer de un
 * gato, más tenue que el de la hoja principal (200 × 240).
 */
export function HojaVieja() {
  const lapiz = { fill: 'none', stroke: '#5A2E0E', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 200 240" width="100%" height="100%" aria-hidden focusable="false">
      <rect width="200" height="240" rx="4" fill="#FFFAF2" />
      <g {...lapiz} strokeWidth="1" opacity="0.2">
        <circle cx="100" cy="112" r="54" />
        <path d="M100 40 V190 M42 118 H158" />
      </g>
      <g {...lapiz} strokeWidth="2.2" opacity="0.6">
        <path d="M54 110 C52 80 72 64 100 64 C128 64 148 80 146 110 C144 140 126 160 100 160 C74 160 56 140 54 110" />
        <path d="M60 84 L58 44 L88 66 M140 84 L142 44 L112 66" />
        <path d="M80 104 C84 98 90 98 92 104 M108 104 C110 98 116 98 120 104" />
        <path d="M96 120 L104 120 L100 126 Z M100 126 C96 134 88 134 86 130 M100 126 C104 134 112 134 114 130" />
        <path d="M40 122 L76 126 M40 134 L76 132 M160 122 L124 126 M160 134 L124 132" />
      </g>
      <rect x="70" y="-6" width="60" height="18" fill="#EDC55B" opacity="0.75" transform="rotate(-5 100 3)" />
    </svg>
  );
}

/** El rollo de cinta de papel, con la punta tirada (120 × 120). */
export function RolloCinta() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden focusable="false">
      <path d="M96 78 L128 112 L118 124 L84 92 Z" fill="#EDC55B" opacity="0.85" />
      <circle cx="56" cy="56" r="44" fill="none" stroke="#EDC55B" strokeWidth="22" />
      <circle cx="56" cy="56" r="55" fill="none" stroke="#FFFAF2" strokeWidth="2" opacity="0.6" />
      <circle cx="56" cy="56" r="33" fill="none" stroke="#B8571A" strokeWidth="3" opacity="0.35" />
    </svg>
  );
}
