import styles from './Creditos.module.css';

/**
 * El bloque de créditos al pie del póster, como en el cine. Dice sólo lo que es un
 * hecho (figuras impresas en 3D, con diseño a pedido) y un chiste: nada de fechas,
 * premios, críticas ni cantidades. TODO(dato) si algún día va algo más.
 * `data-creditos` lo hace subir el scroll, como los créditos al final.
 */
export default function Creditos({ className }: { className?: string }) {
  return (
    <p className={[styles.creditos, className ?? ''].join(' ')} data-creditos>
      <span className={styles.renglon}>
        Zuco presenta a <b className={styles.nombre}>Zúko</b> en <b className={styles.nombre}>La estrella de tu estante</b>
      </span>
      <span className={styles.renglon}>
        Una figura impresa en 3D · Con diseño a pedido · Y la participación especial de tu idea
      </span>
    </p>
  );
}
