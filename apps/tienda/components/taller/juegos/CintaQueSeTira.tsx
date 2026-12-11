'use client';

import { useState, type CSSProperties } from 'react';
import Objeto, { type PropsDeObjeto } from '../Objeto';
import { RolloCinta } from '../Utiles';
import BotonDeJuego from './BotonDeJuego';
import css from './juegos.module.css';

/** Cuántos tirones entran antes de que la cinta se enrolle de nuevo. */
const TIRONES = 3;

/**
 * Easter egg de la llegada (ADR 012, tarea 4): el rollo de cinta. Cada toque
 * tira un pedazo más; al cuarto, se enrolla. Es el mismo dibujo que RolloCinta,
 * pero con la punta en dos tiras (la de siempre y la que se estira), así la
 * nueva empalma derecho; la sombra sigue siendo la del rollo de siempre.
 */
export default function CintaQueSeTira(lugar: PropsDeObjeto) {
  const [tirada, setTirada] = useState(0);
  const estilo = { '--tirada': tirada / TIRONES } as CSSProperties;
  return (
    <Objeto {...lugar} sombra={<RolloCinta />}>
      <BotonDeJuego etiqueta="Tirar de la cinta" alTocar={() => setTirada((n) => (n + 1) % (TIRONES + 1))}>
        <svg
          viewBox="0 0 120 120"
          width="100%"
          height="100%"
          className={tirada === 0 ? `${css.rollo} ${css.enrollada}` : css.rollo}
          style={estilo}
          aria-hidden
          focusable="false"
        >
          {/* La punta, a 45° desde debajo del rollo: la de siempre y la que se estira. */}
          <g transform="translate(90 85) rotate(45)" fill="#EDC55B" opacity="0.85">
            <rect x="0" y="-9.2" width="47" height="18.4" />
            <rect className={css.tira} x="47" y="-9.2" width="66" height="18.4" />
          </g>
          <circle cx="56" cy="56" r="44" fill="none" stroke="#EDC55B" strokeWidth="22" />
          <circle cx="56" cy="56" r="55" fill="none" stroke="#FFFAF2" strokeWidth="2" opacity="0.6" />
          <circle cx="56" cy="56" r="33" fill="none" stroke="#B8571A" strokeWidth="3" opacity="0.35" />
        </svg>
      </BotonDeJuego>
    </Objeto>
  );
}
