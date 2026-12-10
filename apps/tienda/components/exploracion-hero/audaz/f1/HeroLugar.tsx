'use client';

import { useRef } from 'react';
import Marca from '../../paginas/compartido/Marca';
import { usarProfundidad } from '../f12-comun/usarProfundidad';
import Arroyo from './Arroyo';
import Cielo from './Cielo';
import Lomas from './Lomas';
import Orilla from './Orilla';
import Piedra from './Piedra';
import styles from './HeroLugar.module.css';

/**
 * F1 · El lugar de Zúko (ronda 3, 2026-12-10).
 *
 * Trabajo del visitante: entrar al mundo de Zuco y elegir adónde ir (la tienda o
 * el taller de a pedido). El hero es un LUGAR: un paisaje de tarde en capas
 * (cielo, sol, lomas, la casa, el arroyo con su dique de piedras, la orilla), y
 * Zúko saluda parado en su orilla. Las figuras impresas aparecen como cosas que
 * encontrás: una en una piedra de la orilla, otra dando vueltas en la ventana de
 * la casa. Las dos acciones son el cartel de la orilla.
 *
 * Recursos del castor: Zúko saluda (bienvenida) y las ondas del dique (el agua).
 *
 * Movimiento: cada plano entra con CSS en el primer pintado; después, el mouse
 * mueve los planos a distinta velocidad (parallax) y el scroll los separa y
 * baja el sol, mientras la escena queda fija (sticky) medio alto de pantalla
 * más. Con "reducir movimiento": sin recorrido extra, sin parallax, el agua
 * quieta y la escena completa.
 */
export default function HeroLugar() {
  const recorrido = useRef<HTMLDivElement>(null);
  usarProfundidad(recorrido, { scroll: true });

  return (
    <div ref={recorrido} className={styles.recorrido}>
      <section className={styles.escena} aria-label="Bienvenida a lo de Zúko">
        <Cielo capa={`${styles.capa} ${styles.pCielo}`} capaSol={`${styles.capa} ${styles.pSol}`} />

        {/* El texto va en el cielo, antes que el resto: así el orden del teclado
            es logo → tienda → a pedido, y nada de la escena lo pisa. */}
        <div className={`${styles.capa} ${styles.pTexto} ${styles.texto}`}>
          <Marca color="marron" className={styles.marca} />
          <h2 className={styles.titulo}>Pasá, estás en lo de Zúko</h2>
          <p className={styles.bajada}>Figuras impresas en 3D, con diseño a pedido.</p>
        </div>

        <Lomas capaLejos={`${styles.capa} ${styles.pLejos}`} capaCerca={`${styles.capa} ${styles.pCerca}`} />
        <Arroyo capa={`${styles.capa} ${styles.pArroyo}`} />
        <Orilla capa={`${styles.capa} ${styles.pOrilla}`} />

        {/* Primer plano: dos piedras grandes en penumbra, casi encima de quien mira. */}
        <div className={`${styles.capa} ${styles.pPrimer}`} aria-hidden>
          <Piedra forma={2} tono="medio" className={`${styles.cerquita} ${styles.cerquita1}`} />
          <Piedra forma={0} tono="claro" className={`${styles.cerquita} ${styles.cerquita2}`} />
        </div>

        {/* La tarde que cae con el scroll: una luz naranja encima de todo. */}
        <div className={styles.atardecer} aria-hidden />
      </section>
    </div>
  );
}
