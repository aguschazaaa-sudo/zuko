import Escenario from '../comun/Escenario';
import PlanoMedida from '../piezas/PlanoMedida';
import Vitrina from '../piezas/Vitrina';
import styles from './HeroVidriera.module.css';

/**
 * E1 · La vidriera. P0 con producto: en la mitad de la tienda, las figuras de la
 * serie que giran cuando pasás; en la de a pedido, el plano de la figura que
 * todavía no existe. Zúko se inclina hacia la puerta que mirás.
 * Sólo piezas aprobadas: vistas, card "Pedido a medida (plano)", botón con huella.
 */
export default function HeroVidriera() {
  return (
    <Escenario
      tienda={<Vitrina poses={['contento', 'se-rie', 'sentado', 'saluda']} className={styles.vitrina} />}
      pedido={<PlanoMedida className={styles.plano} leyenda="Tu idea, en 3D." />}
    />
  );
}
