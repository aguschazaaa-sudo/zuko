import Escenario from '../comun/Escenario';
import Barquito from '../piezas/Barquito';
import Cota from '../piezas/Cota';
import Estanque from '../piezas/Estanque';
import FiguraQueMira from '../piezas/FiguraQueMira';
import Rastros from '../piezas/Rastros';
import styles from './HeroDescubrir.module.css';

/**
 * E3 · Lo que se descubre. P0 que contesta cuando te movés: pisadas que te siguen,
 * una figura que gira para mirarte, anillos en el agua, un barquito de boceto y
 * cotas que miden los títulos. Trae ornamentos nuevos, marcados en cada pieza.
 */
export default function HeroDescubrir() {
  return (
    <Escenario
      tienda={
        <>
          <Rastros que="huellas" />
          <FiguraQueMira pose="contento" className={styles.figura} />
        </>
      }
      pedido={
        <>
          <Estanque className={styles.estanque} />
          <Rastros que="ondas" />
          <Barquito className={styles.barquito} />
        </>
      }
      adornoTienda={<Cota largo={3.62} />}
      adornoPedido={<Cota tono="teal" largo={4.46} />}
    />
  );
}
