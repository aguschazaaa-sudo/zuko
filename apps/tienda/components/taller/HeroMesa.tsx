'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import { usarProfundidad } from './usarProfundidad';
import Ficha, { SombraFicha } from './Ficha';
import FiguraConEtiqueta, { SombraFigura } from './FiguraConEtiqueta';
import HojaBoceto, { SombraHoja } from './HojaBoceto';
import Objeto from './Objeto';
import Plancha from './Plancha';
import { HojaVieja, Lapiz, Regla, RolloCinta } from './Utiles';
import styles from './HeroMesa.module.css';

/**
 * El taller: la página /a-pedido (sale de F2, ronda 3 del hero, 2026-12-10).
 *
 * Trabajo del visitante: ver dónde nacen las figuras y pedir un diseño. Es la
 * mesa de trabajo vista desde arriba, sobre una plancha de corte teal (Plancha):
 * la ficha con el h1 ("Diseño a pedido"), la hoja con el boceto y la línea de A
 * PEDIDO, la figura recién impresa con su etiqueta a la tienda, lápices, regla,
 * cinta y Zúko mirando.
 *
 * Llegada desde la home: la mitad teal se decanta y cubre la pantalla
 * (inicio/piezas/Decantado.module.css); esta página arranca de ese mismo teal
 * liso, lo impreso de la plancha aparece barriendo y después llegan los objetos,
 * uno por uno (CSS, en el primer pintado). Cargada directo, hace lo mismo.
 *
 * Recursos del castor: Zúko saluda (bienvenida) y la huella en las dos pastillas.
 *
 * Movimiento: el boceto se dibuja solo y, con el mouse, la luz de la lámpara lo
 * sigue: las sombras se corren y los objetos más altos se mueven más.
 * Con "reducir movimiento": todo en su lugar, dibujado y quieto.
 */
export default function HeroMesa() {
  const mesa = useRef<HTMLElement>(null);
  usarProfundidad(mesa);

  return (
    <section ref={mesa} className={styles.mesa} aria-label="La mesa del taller">
      <Plancha />
      <div className={styles.luz} aria-hidden />

      <Objeto className={styles.hojaVieja} alto={0.15} giro={11} desde={['10vw', '-40vh', 30]} demora={0.55}>
        <HojaVieja />
      </Objeto>
      <Objeto className={styles.regla} alto={0.3} giro={9} desde={['30vw', '-30vh', 40]} demora={0.65}>
        <Regla />
      </Objeto>
      <Objeto className={styles.lapiz1} alto={0.4} giro={-24} desde={['-20vw', '30vh', -60]} demora={0.85}>
        <Lapiz />
      </Objeto>
      <Objeto className={styles.lapiz2} alto={0.4} giro={68} desde={['20vw', '-20vh', 20]} demora={0.95}>
        <Lapiz color="teal" />
      </Objeto>
      <Objeto className={styles.rollo} alto={0.8} desde={['30vw', '-10vh', 90]} demora={1.05}>
        <RolloCinta />
      </Objeto>

      <Objeto className={styles.ficha} alto={0.3} giro={-2} desde={['-30vw', '-20vh', -14]} demora={0.4} sombra={<SombraFicha />}>
        <Ficha />
      </Objeto>

      {/* La figura apoya en la mesa: poca altura, así su sombra no se despega. */}
      <Objeto className={styles.figura} alto={0.9} desde={['0', '-50vh', 0]} demora={1.15} sombra={<SombraFigura />}>
        <FiguraConEtiqueta />
      </Objeto>

      <Objeto className={styles.hoja} alto={0.35} giro={-6} desde={['-30vw', '40vh', -24]} demora={0.75} sombra={<SombraHoja />}>
        <HojaBoceto />
      </Objeto>

      {/* Zúko llega desde abajo a la derecha: por ahí se fue en la home al decantarse. */}
      <Objeto
        className={styles.zuko}
        alto={1}
        desde={['24vw', '30vh', 18]}
        demora={1.4}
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
