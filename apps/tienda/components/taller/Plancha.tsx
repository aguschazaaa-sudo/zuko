import type { CSSProperties } from 'react';
import styles from './Plancha.module.css';

// Números de las reglas (uno cada 100 px): alcanzan para el mundo más grande que
// se espera en el recorrido (11 000 px de ancho en una pantalla de 2560; las
// estaciones apiladas de "reducir movimiento" en una de 1440 de alto). Lo que
// sobra lo recorta la regla.
const NUMEROS = { x: 120, y: 100 };

const numeros = (cuantos: number) =>
  Array.from({ length: cuantos }, (_, i) => (
    <span key={i} style={{ '--i': i } as CSSProperties}>
      {i}
    </span>
  ));

/**
 * La plancha de corte sobre la que está la mesa del taller, en el recorrido de
 * /a-pedido (ADR 012), donde cubre el mundo entero: el teal de A PEDIDO con su
 * cuadrícula, reglas numeradas y guías a 45°. Es decorado: va debajo de todo y
 * `aria-hidden`. La penumbra del borde no va acá sino en el marco fijo
 * (`Penumbra`), porque no se mueve con el mundo.
 */
export default function Plancha() {
  return (
    <div className={styles.plancha} aria-hidden>
      <div className={styles.impreso}>
        <div className={styles.cuadricula} />
        <span className={`${styles.guia} ${styles.guiaEntera}`} />
        <span className={`${styles.guia} ${styles.guiaPunteada}`} />
        <div className={styles.reglaX}>{numeros(NUMEROS.x)}</div>
        <div className={styles.reglaY}>{numeros(NUMEROS.y)}</div>
      </div>
    </div>
  );
}

/** La penumbra del borde, para ponerla en el marco fijo del recorrido. */
export function Penumbra({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <div className={styles.penumbra} />
    </div>
  );
}
