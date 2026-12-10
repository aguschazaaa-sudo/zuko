import Marca from '../../paginas/compartido/Marca';
import styles from './Ficha.module.css';

/**
 * La ficha de la mesa (F2): un papel con el logo y el título, pegado con cinta,
 * como la nota que queda sobre la mesa de trabajo. Lleva el h1 (el logo).
 */
export default function Ficha() {
  return (
    <div className={styles.ficha}>
      <span className={styles.cinta} aria-hidden />
      <Marca color="marron" className={styles.marca} />
      <h2 className={styles.titulo}>En esta mesa nacen las figuras</h2>
      <p className={styles.bajada}>Figuras impresas en 3D, con diseño a pedido.</p>
    </div>
  );
}

export function SombraFicha() {
  return <span className={styles.sombra} />;
}
