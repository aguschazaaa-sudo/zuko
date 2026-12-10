import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import BotonHero from '../comun/BotonHero';
import Cabecera from '../comun/Cabecera';
import Orbita from '../comun/Orbita';
import TituloRebote from '../comun/TituloRebote';
import styles from './HeroR1.module.css';

/**
 * R1 · Pantalla partida (rama de R0, eje: composición). La misma idea, "del dibujo a
 * la figura", hecha layout: de un lado el dibujo (teal, Zúko saluda), del otro la
 * figura (crema, la órbita), y el título cruza la costura. En el celular, una franja
 * arriba de la otra. Un grande (la órbita) y un mediano (Zúko).
 */
export default function HeroR1() {
  return (
    <section className={styles.hero}>
      {/* El título entero para lectores de pantalla; a la vista va partido en dos. */}
      <h1 className={styles.soloLector}>Del dibujo a la figura.</h1>

      <div className={styles.dibujo}>
        <Cabecera className={styles.cabecera} />
        <div className={styles.par}>
          <p className={styles.mitad} aria-hidden="true">
            <TituloRebote como="span" className={styles.titulo}>
              Del dibujo
            </TituloRebote>
          </p>
          <Image
            src={animados.naranja[poseSegun.bienvenida]}
            alt="Zúko, el castor de Zuco, saludando: el dibujo"
            className={styles.zuko}
            loading="eager"
          />
        </div>
      </div>

      <div className={styles.figura}>
        <div className={`${styles.par} ${styles.parFigura}`}>
          <p className={styles.mitad} aria-hidden="true">
            <TituloRebote como="span" className={styles.titulo} retraso={1.1}>
              a la figura.
            </TituloRebote>
          </p>
          <div className={styles.plato}>
            <Orbita className={styles.orbita} etiqueta="Zúko en 3D, dando una vuelta: la figura" />
          </div>
        </div>
        <div className={styles.pie}>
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
      </div>
    </section>
  );
}
