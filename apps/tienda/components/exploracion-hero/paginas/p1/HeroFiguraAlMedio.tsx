import Marca from '../compartido/Marca';
import OrbitaVideo from '../compartido/OrbitaVideo';
import Puerta from '../compartido/Puerta';
import entradas from '../compartido/entradas.module.css';
import { puertaPedido, puertaTienda } from '../compartido/textos';
import styles from './HeroFiguraAlMedio.module.css';

/**
 * P1 · La figura al medio. Las dos puertas de P0, y entre ellas la figura 3D dando
 * la vuelta: lo primero que ve quien llega es el producto, no un dibujo.
 * Entrada: la franja crema se abre desde el corte, la figura salta adentro y las
 * puertas suben a los costados. Después la mueve la órbita (el video).
 */
export default function HeroFiguraAlMedio() {
  return (
    <section className={styles.hero} aria-label="Bienvenida">
      <div className={styles.colTienda}>
        <Marca color="marron" />
        <Puerta {...puertaTienda} entra={0.55} />
      </div>
      <div className={styles.colCentro}>
        <div className={entradas.salta} style={{ animationDelay: '0.35s' }}>
          <OrbitaVideo className={styles.video} />
        </div>
      </div>
      <div className={styles.colPedido}>
        <Puerta {...puertaPedido} entra={0.7} alinear="fin" className={styles.pedido} />
      </div>
    </section>
  );
}
