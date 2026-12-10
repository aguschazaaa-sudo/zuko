import Marca from '../../paginas/compartido/Marca';
import Puerta from '../../paginas/compartido/Puerta';
import ZukoSaluda from '../../paginas/compartido/ZukoSaluda';
import entradas from '../../paginas/compartido/entradas.module.css';
import { puertaPedido, puertaTienda } from '../../paginas/compartido/textos';
import styles from './Escenario.module.css';

type Props = {
  /** Lo que llena la mitad de la tienda (abajo a la izquierda; en el celular, a la derecha del texto). */
  tienda?: React.ReactNode;
  /** Lo que llena la mitad de a pedido (arriba a la derecha; en el celular, abajo a la izquierda). */
  pedido?: React.ReactNode;
  /** Un adorno pegado a la puerta: la caja mide lo que su título. */
  adornoTienda?: React.ReactNode;
  adornoPedido?: React.ReactNode;
  /** Lo que va sobre el corte, detrás de Zúko. */
  corte?: React.ReactNode;
  className?: string;
};

/**
 * La pantalla partida de P0, con lugar para enriquecer cada puerta. Cada mitad
 * lleva `data-puerta`: los rellenos reaccionan al hover y al foco de su puerta
 * entera con `[data-puerta]:hover`, sin JavaScript.
 * Los textos y las rutas son los de P0 (`textos.ts`).
 * TODO(ruta): /tienda y /a-pedido todavía no existen.
 */
export default function Escenario({ tienda, pedido, adornoTienda, adornoPedido, corte, className }: Props) {
  return (
    <section className={[styles.hero, className ?? ''].join(' ')} aria-label="Bienvenida">
      <div className={`${styles.lado} ${styles.ladoTienda}`} data-puerta="tienda">
        <Marca color="marron" className={styles.cabecera} />
        <div className={styles.caja}>
          {adornoTienda}
          <Puerta {...puertaTienda} entra={0.3} />
        </div>
        {tienda}
      </div>
      <div className={`${styles.lado} ${styles.ladoPedido}`} data-puerta="pedido">
        {pedido}
        <div className={styles.caja}>
          {adornoPedido}
          <Puerta {...puertaPedido} entra={0.45} alinear="fin" />
        </div>
      </div>
      {corte}
      <div className={styles.lugarZuko}>
        <div className={entradas.salta}>
          <div className={entradas.flota}>
            <div className={styles.inclina}>
              <div className={styles.saltito}>
                <ZukoSaluda sizes="(max-width: 760px) 50vw, 32vw" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
