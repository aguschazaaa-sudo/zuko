'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Boceto from '../Boceto';
import BotonDeJuego from './BotonDeJuego';
import dibujo from './BocetoQueSeRedibuja.module.css';
import css from './juegos.module.css';

/** Lo que tarda en borrarse antes de volver a dibujarse, en ms. */
const BORRA_MS = 320;

/**
 * Easter egg de la llegada (ADR 012, tarea 4): el boceto de la hoja. Al tocarlo
 * se borra (se apaga) y se vuelve a dibujar con la misma animación de entrada:
 * un `key` nuevo monta el Boceto otra vez y sus trazos arrancan de cero, ya sin
 * esperar la llegada de la hoja (`--inicio`). Es sólo el dibujo: la pastilla
 * "Pedir un diseño" sigue siendo lo que es. Va con el intento borrado por
 * debajo (la mesa usada), que no se dibuja: ya estaba en la hoja.
 */
export default function BocetoQueSeRedibuja({ className }: { className: string }) {
  const [vuelta, setVuelta] = useState(0);
  const [borrando, setBorrando] = useState(false);
  const espera = useRef(0);
  useEffect(() => () => window.clearTimeout(espera.current), []);

  const redibujar = () => {
    if (borrando) return;
    setBorrando(true);
    espera.current = window.setTimeout(() => {
      setBorrando(false);
      setVuelta((v) => v + 1);
    }, BORRA_MS);
  };

  return (
    <BotonDeJuego etiqueta="Borrar el boceto y dibujarlo de nuevo" alTocar={redibujar} className={`${css.boceto} ${className}`}>
      <span
        className={dibujo.trazo}
        data-borrando={borrando || undefined}
        style={vuelta > 0 ? ({ '--inicio': '0.1s' } as CSSProperties) : undefined}
      >
        <Boceto key={vuelta} intento />
      </span>
    </BotonDeJuego>
  );
}
