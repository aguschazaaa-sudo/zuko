/**
 * El pedestal donde se para la figura, como la pieza única de una vidriera: tapa
 * crema iluminada desde arriba, costado marrón claro en sombra, y una plaquita
 * amarilla con el nombre del protagonista. Dibujado acá (ilustración propia de la
 * ronda 3), con colores de la paleta. Decorativo: aria-hidden.
 * Los ids de los degradés llevan el prefijo f3-: hay un solo pedestal por página.
 */
export default function Pedestal({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 150" aria-hidden focusable="false">
      <defs>
        <linearGradient id="f3-lado" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#B8571A" />
          <stop offset="0.38" stopColor="#E8CCAD" />
          <stop offset="0.55" stopColor="#E8CCAD" />
          <stop offset="1" stopColor="#B8571A" />
        </linearGradient>
        <radialGradient id="f3-tapa" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#FBF3E8" />
          <stop offset="0.7" stopColor="#FBF3E8" />
          <stop offset="1" stopColor="#E8CCAD" />
        </radialGradient>
        <radialGradient id="f3-sombra" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#173B37" stopOpacity="0.9" />
          <stop offset="1" stopColor="#173B37" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* La sombra de contacto del pedestal en el piso. */}
      <ellipse cx="200" cy="128" rx="215" ry="22" fill="url(#f3-sombra)" />
      {/* El costado: un cilindro chato. */}
      <path d="M10 40 V102 A190 30 0 0 0 390 102 V40 Z" fill="url(#f3-lado)" />
      {/* La tapa, con un filo de luz amarilla en el borde. */}
      <ellipse cx="200" cy="40" rx="190" ry="32" fill="url(#f3-tapa)" />
      <ellipse cx="200" cy="40" rx="189" ry="31" fill="none" stroke="#EDC55B" strokeWidth="2" opacity="0.8" />
      {/* La plaquita con el nombre, como en una vitrina. */}
      <rect x="158" y="96" width="84" height="26" rx="5" fill="#EDC55B" />
      <text
        x="200"
        y="115"
        textAnchor="middle"
        fill="#5A2E0E"
        fontSize="17"
        style={{ fontFamily: 'var(--font-titulo)' }}
      >
        Zúko
      </text>
    </svg>
  );
}
