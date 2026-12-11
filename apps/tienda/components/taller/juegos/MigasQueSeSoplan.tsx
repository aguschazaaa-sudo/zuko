'use client';

import { useEffect, useRef, useState } from 'react';
import Objeto from '../Objeto';
import { lugarMigas, MigasDeGoma } from '../Rastros';
import BotonDeJuego from './BotonDeJuego';
import css from './juegos.module.css';

/** Cuánto tardan en volver solas, en ms. */
const VUELVEN_MS = 4000;

/**
 * Easter egg de la llegada (ADR 012, tarea 4): las migas de goma. Al tocarlas
 * se van volando y se desvanecen (cada miga por su lado, CSS); a los pocos
 * segundos vuelven solas, apareciendo en su lugar. La sombra es otra copia de
 * las migas: vuela con ellas.
 */
export default function MigasQueSeSoplan() {
  const [soplada, setSoplada] = useState(false);
  const vuelta = useRef(0);
  useEffect(() => () => window.clearTimeout(vuelta.current), []);

  const soplar = () => {
    setSoplada(true);
    window.clearTimeout(vuelta.current);
    vuelta.current = window.setTimeout(() => setSoplada(false), VUELVEN_MS);
  };

  return (
    <Objeto
      {...lugarMigas}
      className={`${lugarMigas.className} ${css.migas} ${soplada ? css.soplada : ''}`}
      sombra={<MigasDeGoma />}
    >
      <BotonDeJuego etiqueta="Soplar las migas de goma" alTocar={soplar}>
        <MigasDeGoma />
      </BotonDeJuego>
    </Objeto>
  );
}
