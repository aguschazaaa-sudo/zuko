import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import BotonHero from '../comun/BotonHero';
import Cabecera from '../comun/Cabecera';
import Orbita from '../comun/Orbita';
import TituloRebote from '../comun/TituloRebote';
import styles from './HeroR3.module.css';

/**
 * R3 · Zúko te habla (rama de R0, eje: mensaje y acción principal). La misma idea,
 * "del dibujo a la figura", dicha por Zúko en primera persona: el dibujo saluda y,
 * en su globo, muestra cómo quedó en 3D. La acción es una respuesta a su pregunta.
 * Un grande (Zúko, la voz) y un mediano (la órbita, adentro del globo).
 */
export default function HeroR3() {
  return (
    <section className={styles.hero}>
      <Cabecera />
      <div className={styles.cuerpo}>
        <Image
          src={animados.naranja[poseSegun.bienvenida]}
          alt="Zúko, el castor de Zuco, saludando"
          className={styles.zuko}
          loading="eager"
        />

        <div className={styles.globo}>
          <div className={styles.encabezado}>
            <TituloRebote className={styles.titulo} retraso={0.9}>
              ¡Hola! Así quedo en 3D.
            </TituloRebote>
            <div className={styles.plato}>
              <Orbita className={styles.orbita} etiqueta="Zúko en 3D, dando una vuelta" />
            </div>
          </div>
          <p className={styles.texto}>
            Hacemos figuras impresas en 3D. ¿Buscás una, o querés que diseñemos la tuya a pedido?
          </p>
        </div>

        <div className={styles.acciones}>
          {/* TODO(ruta): /tienda todavía no existe. */}
          <BotonHero href="/tienda" variante="oscuro">
            Quiero ver figuras
          </BotonHero>
          {/* TODO(ruta): /a-pedido todavía no existe. */}
          <BotonHero href="/a-pedido" variante="secundario">
            Quiero una a pedido
          </BotonHero>
        </div>
      </div>
    </section>
  );
}
