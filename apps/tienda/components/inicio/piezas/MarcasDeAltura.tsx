import styles from './MarcasDeAltura.module.css';

/**
 * ORNAMENTO NUEVO (experimento): el corte como marco de puerta, con una regla y la
 * marca de altura de Zúko. Las dos marcas viejas, más altas y sin nombre, son de
 * otros que pasaron por la puerta. Decorativo.
 */
export default function MarcasDeAltura() {
  return (
    <div className={styles.marcas} aria-hidden>
      <span className={styles.regla} />
      <span className={`${styles.marca} ${styles.vieja}`} style={{ top: '13%' }} />
      <span className={`${styles.marca} ${styles.vieja}`} style={{ top: '21%' }} />
      <span className={styles.marca}>
        <span className={styles.nombre}>Zúko</span>
      </span>
    </div>
  );
}
