import BotonHero from '../comun/BotonHero';
import Cabecera from '../comun/Cabecera';
import TituloRebote from '../comun/TituloRebote';
import CartaVolteable from './CartaVolteable';
import styles from './HeroR2.module.css';

/**
 * R2 · La tarjeta que se da vuelta (rama de R0, eje: entrada y movimiento). La misma
 * idea, "del dibujo a la figura", contada con una secuencia: la tarjeta cae, se da
 * vuelta sola del dibujo a la figura y recién ahí rebota el título.
 * Después queda para jugar: se da vuelta cada vez que la tocás.
 */
export default function HeroR2() {
  return (
    <section className={styles.hero}>
      <Cabecera />
      <div className={styles.cuerpo}>
        <div className={styles.texto}>
          <TituloRebote className={styles.titulo} retraso={2}>
            Del dibujo a la figura.
          </TituloRebote>
          <p className={styles.bajada}>
            Figuras impresas en 3D. Y si la que querés no existe, la diseñamos a pedido.
          </p>
          <div className={styles.acciones}>
            {/* TODO(ruta): /tienda todavía no existe. */}
            <BotonHero href="/tienda">Ver figuras</BotonHero>
            {/* TODO(ruta): /a-pedido todavía no existe. */}
            <BotonHero href="/a-pedido" variante="secundario">
              Pedir un diseño
            </BotonHero>
          </div>
        </div>
        <div className={styles.escena}>
          <CartaVolteable />
        </div>
      </div>
    </section>
  );
}
