import Marca from '../compartido/Marca';
import Puerta from '../compartido/Puerta';
import ZukoSaluda from '../compartido/ZukoSaluda';
import entradas from '../compartido/entradas.module.css';
import { puertaPedido, puertaTienda } from '../compartido/textos';
import styles from './HeroDosPuertas.module.css';

/**
 * P0 · Dos puertas. La pantalla partida de zuco-paginas: la tienda a un lado, a
 * pedido al otro, y Zúko saludando justo en el corte, como quien te recibe en la
 * puerta. Entrada: Zúko salta al corte con rebote y las dos puertas suben detrás;
 * después flota apenas (su patita ya saluda sola, adentro del SVG).
 * Todo en CSS: no hace falta JavaScript para nada de esto.
 */
export default function HeroDosPuertas() {
  return (
    <section className={styles.hero} aria-label="Bienvenida">
      <Marca color="marron" className={styles.cabecera} />
      <Puerta {...puertaTienda} entra={0.3} className={styles.tienda} />
      <Puerta {...puertaPedido} entra={0.45} alinear="fin" className={styles.pedido} />
      <div className={styles.lugarZuko}>
        <div className={entradas.salta}>
          <div className={entradas.flota}>
            <ZukoSaluda sizes="(max-width: 760px) 60vw, 32vw" />
          </div>
        </div>
      </div>
    </section>
  );
}
