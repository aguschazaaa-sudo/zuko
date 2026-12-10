import Marca from '@/components/compartido/Marca';
import { puertaPedido, puertaTienda } from '@/components/compartido/textos';
import Puerta from './Puerta';
import SeccionQueLlama from './SeccionQueLlama';
import ZukoSaluda from './ZukoSaluda';
import decantado from './Decantado.module.css';
import entradas from './entradas.module.css';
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
 * entera con `[data-puerta]:hover`, sin JavaScript. Donde no hay hover (celular),
 * `SeccionQueLlama` llama a las puertas por turnos con `data-llamada`, y las
 * mismas reglas lo escuchan.
 * El logo es el único h1 de la home; los títulos de las puertas son h2.
 * Al tocar el botón de una puerta, su mitad se decanta y cubre la pantalla antes de
 * navegar (Decantado.module.css): para eso las mitades, Zúko y la capa llevan su
 * clase de `decantado`.
 */
export default function Escenario({ tienda, pedido, adornoTienda, adornoPedido, corte, className }: Props) {
  return (
    <SeccionQueLlama className={[styles.hero, decantado.escenario, className ?? ''].join(' ')} etiqueta="Bienvenida">
      <div className={`${styles.lado} ${styles.ladoTienda} ${decantado.tienda}`} data-puerta="tienda">
        <Marca color="marron" className={styles.cabecera} />
        <div className={styles.caja}>
          {adornoTienda}
          <Puerta {...puertaTienda} entra={0.3} />
        </div>
        {tienda}
      </div>
      <div className={`${styles.lado} ${styles.ladoPedido} ${decantado.pedido}`} data-puerta="pedido">
        {pedido}
        <div className={styles.caja}>
          {adornoPedido}
          <Puerta {...puertaPedido} entra={0.45} alinear="fin" />
        </div>
      </div>
      {corte}
      <div className={`${styles.lugarZuko} ${decantado.zuko}`}>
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
      <div className={decantado.capa} aria-hidden />
    </SeccionQueLlama>
  );
}
