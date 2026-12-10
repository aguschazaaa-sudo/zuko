import Marca from '../compartido/Marca';
import Puerta from '../compartido/Puerta';
import ZukoSaluda from '../compartido/ZukoSaluda';
import entradas from '../compartido/entradas.module.css';
import { puertaPedido, puertaTienda } from '../compartido/textos';
import styles from './HeroEnDiagonal.module.css';

/**
 * P2 · En diagonal. Las dos puertas de P0 con el corte inclinado y los títulos
 * enormes: la pantalla se lee de arriba a la izquierda (TIENDA) hacia abajo a la
 * derecha (A PEDIDO), con Zúko saludando justo en la diagonal.
 * Entrada: el lado teal corta la pantalla deslizando por la diagonal, Zúko salta
 * al corte y los títulos suben.
 */
export default function HeroEnDiagonal() {
  return (
    <section className={styles.hero} aria-label="Bienvenida">
      <div className={styles.ladoPedido} aria-hidden />
      <Marca color="marron" className={styles.cabecera} />
      <Puerta {...puertaTienda} entra={0.4} className={styles.tienda} />
      <Puerta {...puertaPedido} entra={0.6} alinear="fin" className={styles.pedido} />
      <div className={styles.lugarZuko}>
        <div className={entradas.salta} style={{ animationDelay: '0.5s' }}>
          <div className={entradas.flota}>
            <ZukoSaluda sizes="(max-width: 760px) 56vw, 30vw" />
          </div>
        </div>
      </div>
    </section>
  );
}
