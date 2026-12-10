import Escenario from '../comun/Escenario';
import Cota from '../piezas/Cota';
import DibujoAFigura from '../piezas/DibujoAFigura';
import MarcasDeAltura from '../piezas/MarcasDeAltura';
import Rastros from '../piezas/Rastros';
import Vitrina from '../piezas/Vitrina';
import styles from './HeroCarino.module.css';

/**
 * E4 · Con todo el cariño. Todo junto: la vitrina con cinta, el dibujo que se
 * vuelve figura, las marcas de altura en el marco, las cotas de boceto y los
 * rastros del puntero. Los ornamentos nuevos están marcados en cada pieza.
 */
export default function HeroCarino() {
  return (
    <Escenario
      tienda={
        <>
          <Rastros que="huellas" />
          <Vitrina
            poses={['contento', 'se-rie', 'sentado', 'saluda']}
            className={styles.vitrina}
            encima={<span className={styles.cinta} aria-hidden />}
          />
        </>
      }
      pedido={
        <>
          <Rastros que="ondas" />
          <DibujoAFigura className={styles.dibujo} />
        </>
      }
      adornoTienda={<Cota largo={3.62} />}
      adornoPedido={<Cota tono="teal" largo={4.46} />}
      corte={<MarcasDeAltura />}
    />
  );
}
