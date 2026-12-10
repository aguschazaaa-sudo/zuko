'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import { usarProfundidad } from '../f12-comun/usarProfundidad';
import Ficha, { SombraFicha } from './Ficha';
import FiguraConEtiqueta, { SombraFigura } from './FiguraConEtiqueta';
import HojaBoceto, { SombraHoja } from './HojaBoceto';
import Objeto from './Objeto';
import { HojaVieja, Lapiz, Regla, RolloCinta } from './Utiles';
import styles from './HeroMesa.module.css';

/**
 * F2 · La mesa del taller (ronda 3, 2026-12-10).
 *
 * Trabajo del visitante: elegir entre la tienda y pedir un diseño, viendo dónde
 * nacen las figuras. El hero es la mesa de trabajo vista desde arriba: la ficha
 * con el título, la hoja con el boceto de una mascota, la figura recién impresa
 * con su etiqueta colgante, lápices, regla, cinta y Zúko mirando.
 *
 * Las dos acciones son objetos de la mesa: la etiqueta de la figura lleva a la
 * tienda y la hoja del boceto lleva a pedir un diseño. Las dos llevan una
 * pastilla con la huella (avanzar) para que se lean como botones.
 *
 * Recursos del castor: Zúko saluda (bienvenida) y la huella en los dos botones.
 *
 * Movimiento: los objetos llegan a la mesa uno por uno y se acomodan (CSS, en el
 * primer pintado), el boceto se dibuja solo, y con el mouse la luz de la lámpara
 * lo sigue: las sombras se corren y los objetos más altos se mueven más.
 * Con "reducir movimiento": todo en su lugar, dibujado y quieto.
 */
export default function HeroMesa() {
  const mesa = useRef<HTMLElement>(null);
  usarProfundidad(mesa);

  return (
    <section ref={mesa} className={styles.mesa} aria-label="Bienvenida al taller de Zuco">
      <div className={styles.luz} aria-hidden />

      <Objeto className={styles.hojaVieja} alto={0.15} giro={11} desde={['10vw', '-40vh', 30]} demora={0.25}>
        <HojaVieja />
      </Objeto>
      <Objeto className={styles.regla} alto={0.3} giro={9} desde={['30vw', '-30vh', 40]} demora={0.35}>
        <Regla />
      </Objeto>
      <Objeto className={styles.lapiz1} alto={0.4} giro={-24} desde={['-20vw', '30vh', -60]} demora={0.55}>
        <Lapiz />
      </Objeto>
      <Objeto className={styles.lapiz2} alto={0.4} giro={68} desde={['20vw', '-20vh', 20]} demora={0.65}>
        <Lapiz color="teal" />
      </Objeto>
      <Objeto className={styles.rollo} alto={0.8} desde={['30vw', '-10vh', 90]} demora={0.75}>
        <RolloCinta />
      </Objeto>

      <Objeto className={styles.ficha} alto={0.3} giro={-2} desde={['-30vw', '-20vh', -14]} demora={0.1} sombra={<SombraFicha />}>
        <Ficha />
      </Objeto>

      {/* La figura va antes que la hoja: el teclado pasa logo → tienda → a pedido. */}
      <Objeto className={styles.figura} alto={1.4} desde={['0', '-50vh', 0]} demora={0.85} sombra={<SombraFigura />}>
        <FiguraConEtiqueta />
      </Objeto>

      <Objeto className={styles.hoja} alto={0.35} giro={-6} desde={['-30vw', '40vh', -24]} demora={0.45} sombra={<SombraHoja />}>
        <HojaBoceto />
      </Objeto>

      <Objeto
        className={styles.zuko}
        alto={1}
        desde={['24vw', '30vh', 18]}
        demora={1.1}
        sombra={<span className={styles.sombraZuko} />}
      >
        <Image
          src={animados.naranja[poseSegun.bienvenida]}
          alt="Zúko, el castor de Zuco, te saluda desde la mesa"
          className={styles.zukoImg}
          sizes="(max-width: 760px) 40vw, 22vw"
          loading="eager"
        />
      </Objeto>
    </section>
  );
}
