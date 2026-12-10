import styles from './PlanoMedida.module.css';

type Props = {
  className?: string;
  /** Una línea que no afirme hechos. Sin valor, el plano va sin texto. */
  leyenda?: string;
};

/**
 * La card "Pedido a medida (plano)": la figura que todavía no existe, dibujada como
 * un plano. El contorno es una mascota cualquiera (la del que pide), no Zúko.
 * Es decorativa: la acción es el botón de la puerta.
 */
export default function PlanoMedida({ className, leyenda }: Props) {
  return (
    <div className={[styles.plano, className ?? ''].join(' ')} aria-hidden>
      <svg className={styles.dibujo} viewBox="0 0 200 190">
        {/* La figura a medida: cabeza, orejas, cuerpo sentado, patitas y cola. */}
        <circle className={styles.contorno} cx="88" cy="58" r="32" />
        <path className={styles.contorno} d="M64 38 C58 22 66 14 74 28 M104 28 C112 14 120 22 112 38" />
        <path className={styles.contorno} d="M66 86 C44 112 40 160 58 178 L120 178 C138 160 134 112 110 86" />
        <path className={styles.contorno} d="M78 178 L78 156 M100 178 L100 156" />
        <path className={styles.contorno} d="M130 166 C152 168 162 150 154 134" />
        {/* La cota: cuánto mide, sin número (las medidas son TODO(dato)). */}
        <path className={styles.cota} d="M180 30 L180 178 M172 30 L188 30 M172 178 L188 178" />
        <path className={styles.cotaPunta} d="M180 32 L175 42 L185 42 Z M180 176 L175 166 L185 166 Z" />
      </svg>
      {leyenda ? <p className={styles.leyenda}>{leyenda}</p> : null}
    </div>
  );
}
