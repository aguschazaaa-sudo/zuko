import Image from 'next/image';
import { animados, poseSegun } from '@/marca';
import Ficha, { SombraFicha } from './Ficha';
import FiguraConEtiqueta, { SombraFigura } from './FiguraConEtiqueta';
import HojaBoceto, { SombraHoja } from './HojaBoceto';
import CintaQueSeTira from './juegos/CintaQueSeTira';
import HojaQueSeLevanta from './juegos/HojaQueSeLevanta';
import LapizQueRueda from './juegos/LapizQueRueda';
import MigasQueSeSoplan from './juegos/MigasQueSeSoplan';
import Objeto from './Objeto';
import { RastrosSueltos } from './Rastros';
import { Lapiz, Regla } from './Utiles';
import styles from './ObjetosDeLaMesa.module.css';

/**
 * Lo que está sobre la mesa del taller: la luz de la lámpara y los objetos, en
 * el orden en que se apilan. Es la llegada del recorrido de /a-pedido (ADR 012,
 * la "mesa usada"): la plancha, sus marcas y la penumbra los pone el recorrido.
 * Las posiciones están en ObjetosDeLaMesa.module.css, en % de la caja que lo
 * contiene (una pantalla). La luz y los objetos leen `--mx` y `--my` de quien
 * llama a useProfundidad.
 *
 * Los easter eggs (ADR 012, tarea 4) están en juegos/: la hoja vieja, el lápiz
 * amarillo, la cinta, las migas y el boceto de la hoja. Lo demás que quedó
 * suelto (el soporte y el filamento) está en Rastros.
 */
export default function ObjetosDeLaMesa() {
  return (
    <>
      <div className={styles.luz} aria-hidden />

      <HojaQueSeLevanta className={styles.hojaVieja} alto={0.15} giro={11} desde={['10vw', '-40vh', 30]} demora={0.55} />
      <Objeto className={styles.regla} alto={0.3} giro={9} desde={['30vw', '-30vh', 40]} demora={0.65}>
        <Regla />
      </Objeto>
      <LapizQueRueda className={styles.lapiz1} alto={0.4} giro={-24} desde={['-20vw', '30vh', -60]} demora={0.85} />
      <Objeto className={styles.lapiz2} alto={0.4} giro={68} desde={['20vw', '-20vh', 20]} demora={0.95}>
        <Lapiz color="teal" />
      </Objeto>
      <CintaQueSeTira className={styles.rollo} alto={0.8} desde={['30vw', '-10vh', 90]} demora={1.05} />

      <MigasQueSeSoplan />
      <RastrosSueltos />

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
          sizes="(orientation: portrait) 40vw, 22vw"
          loading="eager"
        />
      </Objeto>
    </>
  );
}
