import styles from './Plano.module.css';

/**
 * El plano de una figura que todavía no existe (estación 5), dibujado directo
 * sobre la plancha: la receta "Pedido a medida (plano)" de zuco-paginas, sin la
 * card, porque la plancha ya trae la cuadrícula. El contorno punteado blanco
 * cálido es una mascota cualquiera (la de quien pide), no Zúko; la cota es
 * amarilla y lleva su medida (el único texto dentro de un SVG: números de cota).
 * Decorado: lo dice la nota "Tamaño". 230 × 220.
 */
export default function Plano({ className }: { className?: string }) {
  return (
    <svg className={className ? `${styles.plano} ${className}` : styles.plano} viewBox="0 0 230 220" aria-hidden focusable="false">
      <g className={styles.contorno}>
        <circle cx="96" cy="64" r="34" />
        <path d="M72 42 L66 12 L92 32 M120 42 L126 12 L100 32" />
        <path d="M72 94 C48 122 44 172 62 200 L130 200 C148 172 144 122 120 94" />
        <path d="M84 200 V172 M108 200 V172" />
        <path d="M140 190 C170 192 180 162 166 140" />
      </g>
      {/* La cota: del piso a la punta de las orejas. */}
      <path className={styles.cota} d="M200 12 V200 M190 12 H210 M190 200 H210" />
      <path className={styles.punta} d="M200 14 L194 26 H206 Z M200 198 L194 186 H206 Z" />
      {/* La medida, en su cartelito: en el celular se agranda (Plano.module.css). */}
      <g className={styles.cartel}>
        <rect className={styles.medida} x="168" y="93" width="64" height="26" rx="4" />
        {/* TODO(dato): inventado — de 3 a 20 cm. */}
        <text className={styles.numero} x="200" y="106" textAnchor="middle" dominantBaseline="central">
          3–20 cm
        </text>
      </g>
    </svg>
  );
}
