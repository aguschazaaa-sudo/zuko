import Marca from '@/components/compartido/Marca';
import styles from './Ficha.module.css';

/**
 * La ficha de la mesa: un papel con el logo y el título, pegado con cinta, como
 * la nota que queda sobre la mesa de trabajo. En /a-pedido lleva el h1 de la
 * página, "Diseño a pedido" (el nombre de la página en el glosario); el logo es
 * el enlace para volver al inicio. Sin plazos, precios ni ciudad: TODO(dato).
 */
export default function Ficha() {
  return (
    <div className={styles.ficha}>
      <span className={styles.cinta} aria-hidden />
      <Marca color="marron" comoTitulo={false} className={styles.marca} />
      <h1 className={styles.titulo}>Diseño a pedido</h1>
      <p className={styles.bajada}>En esta mesa nacen las figuras.</p>
    </div>
  );
}

export function SombraFicha() {
  return <span className={styles.sombra} />;
}
