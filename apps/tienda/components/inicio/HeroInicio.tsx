import Cota from './piezas/Cota';
import Escenario from './piezas/Escenario';
import MarcasDeAltura from './piezas/MarcasDeAltura';
import PlanoMedida from './piezas/PlanoMedida';
import Rastros from './piezas/Rastros';
import Vitrina from './piezas/Vitrina';
import styles from './HeroInicio.module.css';

/**
 * Hero de la home: la mezcla de Agus (2026-12-10) sobre la base E4 de la exploración.
 * - Tienda: la vitrina con cinta, con la figura de adelante y de atrás, y las pisadas.
 * - A pedido: el plano punteado de E1 ("Tu idea, en 3D.") y las ondas.
 * - Las cotas de los títulos y las marcas de altura del corte.
 * En el celular (sin hover) las puertas se llaman solas por turnos: ver Escenario.
 */
export default function HeroInicio() {
  return (
    <Escenario
      tienda={
        <>
          <Rastros que="huellas" />
          <Vitrina
            tomas={[
              { pose: 'saluda', angulo: 'tres-cuartos' },
              { pose: 'saluda', angulo: 'espalda' },
            ]}
            className={styles.vitrina}
            encima={<span className={styles.cinta} aria-hidden />}
          />
        </>
      }
      pedido={
        <>
          <Rastros que="ondas" />
          <PlanoMedida className={styles.plano} leyenda="Tu idea, en 3D." />
        </>
      }
      adornoTienda={<Cota largo={3.62} />}
      adornoPedido={<Cota tono="teal" largo={4.46} />}
      corte={<MarcasDeAltura />}
    />
  );
}
