'use client';

import { useState } from 'react';
import Image from 'next/image';
import { poseSegun, stickers } from '@/marca';
import Objeto, { type PropsDeObjeto } from '../Objeto';
import { HojaVieja } from '../Utiles';
import BotonDeJuego from './BotonDeJuego';
import css from './juegos.module.css';

/**
 * Easter egg de la llegada (ADR 012, tarea 4): la hoja vieja del gato. Al
 * tocarla se levanta de una esquina y debajo está Zúko sentado (sentado =
 * espera: te estaba esperando, `poseSegun.espera`). Al tocarla de nuevo, vuelve.
 * Zúko es el recurso mediano de la llegada (el grande es Zúko saluda) y sólo se
 * ve con la hoja levantada: mientras tanto, transparente y fuera del lector.
 * Recibe el lugar de la hoja (ObjetosDeLaMesa) y lo usa también para Zúko.
 */
export default function HojaQueSeLevanta(lugar: PropsDeObjeto) {
  const [levantada, setLevantada] = useState(false);
  return (
    <>
      <div className={`${lugar.className} ${css.debajo} ${levantada ? css.visible : ''}`} aria-hidden={!levantada}>
        <Image
          src={stickers.color[poseSegun.espera]}
          alt="Zúko sentado debajo de la hoja: te estaba esperando"
          className={css.zuko}
          sizes="8vw"
          // Eager con prioridad baja: la mesa se mueve con transform y una
          // imagen perezosa llega tarde a un vuelo de cámara (Zúko en blanco).
          loading="eager"
          fetchPriority="low"
        />
      </div>
      <Objeto
        {...lugar}
        className={`${lugar.className} ${css.hoja} ${levantada ? css.levantada : ''}`}
        sombra={<HojaVieja />}
      >
        <BotonDeJuego etiqueta="Levantar la hoja vieja" presionado={levantada} alTocar={() => setLevantada((v) => !v)}>
          <HojaVieja />
        </BotonDeJuego>
      </Objeto>
    </>
  );
}
