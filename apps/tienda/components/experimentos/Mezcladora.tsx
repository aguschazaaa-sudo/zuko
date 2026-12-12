'use client';

import { useState } from 'react';
import BotonHuella from '@/components/compartido/BotonHuella';
import { puertaPedido } from '@/components/compartido/textos';
import styles from './Mezcladora.module.css';

// Propuesta 3: para quien quiere pedir algo y no sabe qué. Tres rodillos arman un
// encargo absurdo pero imprimible; se cambia de a uno tocándolo, o todos juntos. El que
// te haga reír es el que pedís: termina en A pedido.

// TODO(dato): inventado — todas las opciones. Sin género, para que cualquiera combine.
const rodillos = [
  ['Un dragón', 'Tu gato', 'Un carpincho', 'Una rana', 'Tu abuela', 'Un pulpo', 'Un castor'],
  ['con anteojos', 'con sueño', 'de mal humor', 'con capa', 'en patas', 'de vacaciones'],
  ['que sostiene el celu', 'que es florero', 'que guarda las llaves', 'que traba la puerta', 'que cuida el mate', 'que es maceta'],
];
const combinaciones = rodillos.reduce((n, r) => n * r.length, 1);

/** Otra opción del rodillo, nunca la misma que ya estaba. */
const otra = (i: number, actual: number) => {
  const largo = rodillos[i].length;
  return (actual + 1 + Math.floor(Math.random() * (largo - 1))) % largo;
};

export default function Mezcladora() {
  const [elegidas, setElegidas] = useState([0, 0, 0]);

  const girar = (cual: number | null) =>
    setElegidas((e) => e.map((actual, i) => (cual === null || cual === i ? otra(i, actual) : actual)));

  const frase = elegidas.map((n, i) => rodillos[i][n]).join(' ');

  return (
    <div className={styles.mezcladora}>
      <div className={styles.rodillos}>
        {elegidas.map((n, i) => (
          <button
            key={i}
            type="button"
            className={styles.rodillo}
            onClick={() => girar(i)}
            aria-label={`${rodillos[i][n]}. Cambiar sólo esto`}
          >
            <span key={n} className={styles.palabra}>
              {rodillos[i][n]}
            </span>
          </button>
        ))}
      </div>
      <p className={styles.oculto} aria-live="polite">
        {frase}
      </p>
      <div className={styles.acciones}>
        <button type="button" className={styles.mezclar} onClick={() => girar(null)}>
          Mezclar todo
        </button>
        <BotonHuella href={puertaPedido.href} tono="teal">
          {puertaPedido.accion}
        </BotonHuella>
      </div>
      <p className={styles.nota}>Hay {combinaciones} encargos posibles. Tocá una parte para cambiar sólo esa.</p>
    </div>
  );
}
