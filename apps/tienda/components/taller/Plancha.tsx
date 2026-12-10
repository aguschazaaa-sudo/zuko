import type { CSSProperties } from 'react';
import styles from './Plancha.module.css';

// Cuántos números lleva cada regla (uno cada 100 px): alcanza para 3200 × 2000 px.
const NUMEROS_X = 32;
const NUMEROS_Y = 20;

const numeros = (cuantos: number) =>
  Array.from({ length: cuantos }, (_, i) => (
    <span key={i} style={{ '--i': i } as CSSProperties}>
      {i}
    </span>
  ));

/**
 * La plancha de corte sobre la que está la mesa del taller (/a-pedido): el teal
 * de A PEDIDO con su cuadrícula, reglas numeradas, guías a 45° y la penumbra del
 * borde. Es decorado: va debajo de todo y `aria-hidden`.
 */
export default function Plancha() {
  return (
    <div className={styles.plancha} aria-hidden>
      <div className={styles.impreso}>
        <div className={styles.cuadricula} />
        <span className={`${styles.guia} ${styles.guiaEntera}`} />
        <span className={`${styles.guia} ${styles.guiaPunteada}`} />
        <div className={styles.reglaX}>{numeros(NUMEROS_X)}</div>
        <div className={styles.reglaY}>{numeros(NUMEROS_Y)}</div>
      </div>
      <div className={styles.penumbra} />
    </div>
  );
}
