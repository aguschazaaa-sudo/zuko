import type { CSSProperties, ReactNode } from 'react';
import styles from './Plancha.module.css';

// Cuántos números lleva cada regla (uno cada 100 px), si no se dice otra cosa:
// alcanza para 3200 × 2000 px, una pantalla de sobra.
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
 * `marcas`: lo que el uso dejó en la plancha (cortes, grafito; ver Rastros.tsx).
 * Entra barriendo con lo impreso y queda debajo de la penumbra.
 *
 * Para el recorrido (ADR 012), donde la plancha cubre un mundo de varias
 * pantallas: `numeros` dice cuántos lleva cada regla, y `penumbra={false}` la
 * saca, porque ahí la penumbra es del marco fijo (`Penumbra`), no del mundo que
 * se mueve. Sin esas props, renderiza lo mismo que siempre.
 */
export default function Plancha({
  marcas,
  numeros: cuantos = { x: NUMEROS_X, y: NUMEROS_Y },
  penumbra = true,
}: {
  marcas?: ReactNode;
  numeros?: { x: number; y: number };
  penumbra?: boolean;
}) {
  return (
    <div className={styles.plancha} aria-hidden>
      <div className={styles.impreso}>
        <div className={styles.cuadricula} />
        <span className={`${styles.guia} ${styles.guiaEntera}`} />
        <span className={`${styles.guia} ${styles.guiaPunteada}`} />
        <div className={styles.reglaX}>{numeros(cuantos.x)}</div>
        <div className={styles.reglaY}>{numeros(cuantos.y)}</div>
        {marcas}
      </div>
      {penumbra && <div className={styles.penumbra} />}
    </div>
  );
}

/** La penumbra del borde sola, para ponerla en un marco fijo (el recorrido). */
export function Penumbra({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <div className={styles.penumbra} />
    </div>
  );
}
