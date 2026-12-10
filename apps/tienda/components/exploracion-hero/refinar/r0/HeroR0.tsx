import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import BotonHero from '../comun/BotonHero';
import Cabecera from '../comun/Cabecera';
import Orbita from '../comun/Orbita';
import TituloRebote from '../comun/TituloRebote';
import styles from './HeroR0.module.css';

/**
 * R0 · "Del dibujo a la figura". Zúko dibujado (la voz: saluda = bienvenida) se
 * apoya en el plato donde gira su versión 3D (la órbita). La idea: lo que ves
 * dibujado lo tenés en la mano. Un grande (la órbita) y un mediano (Zúko), anclados.
 */
export default function HeroR0() {
  return (
    <section className={styles.hero}>
      <Cabecera />
      <div className={styles.cuerpo}>
        <div className={styles.texto}>
          <TituloRebote className={styles.titulo}>Del dibujo a la figura.</TituloRebote>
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
          <div className={styles.plato}>
            <Orbita className={styles.orbita} etiqueta="Zúko en 3D, dando una vuelta" />
          </div>
          <Image
            src={animados.naranja[poseSegun.bienvenida]}
            alt="Zúko, el castor de Zuco, saludando"
            className={styles.zuko}
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}
