// Una piedra de la orilla o del dique, dibujada a mano en SVG (F1). Sin textura:
// un color plano de la paleta, la sombra de abajo en tinta transparente y el brillo
// de la tarde arriba a la derecha, en crema (el sol está a la derecha).
// Decorativa: siempre aria-hidden.

const formas = [
  'M6 40 C4 24 16 10 34 8 C52 6 70 14 74 30 C78 44 66 54 42 55 C20 56 8 52 6 40 Z',
  'M4 44 C2 30 12 14 30 10 C46 6 64 10 72 24 C80 38 72 54 46 56 C24 58 6 56 4 44 Z',
  'M8 46 C2 34 10 20 24 18 C34 6 58 4 68 18 C80 30 76 52 52 56 C32 60 12 56 8 46 Z',
] as const;

const tonos = {
  claro: '#E8CCAD', // --marron-claro
  medio: '#B8571A', // --naranja-sombra
  oscuro: '#5A2E0E', // --tinta
} as const;

type Props = {
  forma?: 0 | 1 | 2;
  tono?: keyof typeof tonos;
  className?: string;
};

export default function Piedra({ forma = 0, tono = 'claro', className }: Props) {
  const d = formas[forma];
  return (
    <svg className={className} viewBox="0 0 80 60" aria-hidden focusable="false">
      <path d={d} fill={tonos[tono]} />
      {/* La sombra propia: la mitad de abajo, más oscura. */}
      <path d={d} fill="#5A2E0E" opacity={tono === 'oscuro' ? 0.35 : 0.2} style={{ clipPath: 'inset(55% 0 0 0)' }} />
      {/* El brillo de la tarde. */}
      <path d="M44 14 C56 14 66 20 68 28" fill="none" stroke="#FBF3E8" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
