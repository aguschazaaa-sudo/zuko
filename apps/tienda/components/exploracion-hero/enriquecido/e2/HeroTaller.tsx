import Image from 'next/image';
import { rastroHuellas } from '@/marca';
import Escenario from '../comun/Escenario';
import DibujoAFigura from '../piezas/DibujoAFigura';
import PlatoOrbita from '../piezas/PlatoOrbita';
import styles from './HeroTaller.module.css';

/**
 * E2 · El taller. P0 contado desde cómo se hace: en a pedido, tu dibujo se vuelve
 * figura; en la tienda, la figura de verdad da vueltas en su plato y un rastro de
 * huellas te lleva del botón hasta ella. Sólo piezas aprobadas.
 */
export default function HeroTaller() {
  return (
    <Escenario
      tienda={
        <>
          <div className={styles.rastro} aria-hidden>
            <Image src={rastroHuellas} alt="" />
          </div>
          <PlatoOrbita className={styles.plato} />
        </>
      }
      pedido={<DibujoAFigura className={styles.dibujo} />}
    />
  );
}
