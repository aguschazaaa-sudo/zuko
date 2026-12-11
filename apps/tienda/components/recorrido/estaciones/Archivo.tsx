/**
 * Un archivo para imprimir, dibujado (estación 3): la hoja con la esquina
 * doblada y, adentro, la miniatura de la maceta hexagonal de la estación 2.
 * Sin el logo de nadie. Decorado: aria-hidden (lo dice el texto de la hoja).
 * 100 × 120; quien lo usa le da el alto.
 */
export default function Archivo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 120" aria-hidden focusable="false">
      <path d="M8 6 H66 L92 32 V114 H8 Z" fill="#FFFAF2" stroke="#5A2E0E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M66 6 V32 H92" fill="#E8CCAD" stroke="#5A2E0E" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,44 74,58 74,86 50,100 26,86 26,58" fill="#EC802B" />
      <polygon points="50,50 68,61 68,83 50,94 32,83 32,61" fill="#B8571A" />
      <circle cx="50" cy="72" r="15" fill="#5A2E0E" />
    </svg>
  );
}
