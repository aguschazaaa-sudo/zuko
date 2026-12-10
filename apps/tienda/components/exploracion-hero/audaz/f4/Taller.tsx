import styles from './Taller.module.css';

/**
 * El fondo de F4: la pared del taller (teal, con la luz de la lámpara) y el
 * escritorio donde se pintan las figuras, de perfil, con su canto. Sin texturas
 * (nada de madera ni de líneas de impresión): sólo degradés de la paleta.
 * Decorativo: aria-hidden. La lámpara, los potes y Zúko van encima.
 */
export default function Taller({ luz }: { luz: boolean }) {
  return (
    <div className={`${styles.taller} ${luz ? '' : styles.sinLuz}`} aria-hidden>
      <div className={styles.pared} />
      <div className={styles.sombraPared} />
      <div className={styles.escritorio}>
        <div className={styles.tapa} />
        <div className={styles.canto} />
      </div>
    </div>
  );
}
