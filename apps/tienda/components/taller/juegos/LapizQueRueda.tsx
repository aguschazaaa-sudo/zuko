'use client';

import { useState } from 'react';
import Objeto, { type PropsDeObjeto } from '../Objeto';
import { Lapiz } from '../Utiles';
import BotonDeJuego from './BotonDeJuego';
import css from './juegos.module.css';

/**
 * Easter egg de la llegada (ADR 012, tarea 4): el lápiz amarillo. Al tocarlo
 * rueda un poco sobre la mesa, de costado a su largo, como rueda un lápiz, y
 * queda ahí; con otro toque rueda de vuelta. Se corre la caja entera, así la
 * sombra rueda con él.
 */
export default function LapizQueRueda(lugar: PropsDeObjeto) {
  const [rodado, setRodado] = useState(false);
  return (
    <Objeto
      {...lugar}
      className={`${lugar.className} ${css.lapiz} ${rodado ? css.rodado : ''}`}
      sombra={<Lapiz />}
    >
      <BotonDeJuego etiqueta="Hacer rodar el lápiz" alTocar={() => setRodado((v) => !v)}>
        <Lapiz />
      </BotonDeJuego>
    </Objeto>
  );
}
