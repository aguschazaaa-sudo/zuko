'use client';

import { useCallback, useRef, useState } from 'react';
import { animados, type ColorAnimado } from '@/marca';
import {
  COLORES,
  DICE,
  DICE_CON_LUZ,
  DICE_INICIO,
  DICE_META,
  DICE_SIN_LUZ,
  DICE_TODOS,
  META,
  PINTURAS,
  POSES,
  type PoseJuego,
} from './juego';

/**
 * El estado del juguete de F4: pose, color, luz y cuántas jugadas van. Cada
 * jugada (tocar a Zúko, pintarlo o prender la lámpara) marca una huella; con la
 * quinta, Zúko invita a la tienda y la tecla se menea (`llamando`).
 * Con "reducir movimiento" anda igual: los cambios son instantáneos porque
 * globals.css apaga las animaciones y transiciones.
 * Se llama `use…` (no `usar…`) porque React y su lint reconocen los hooks por
 * ese prefijo: es infraestructura, va en inglés.
 */
export function useJuguete() {
  const [pose, setPose] = useState<PoseJuego>('saluda');
  const [color, setColor] = useState<ColorAnimado>('naranja');
  const [jugadas, setJugadas] = useState(0);
  const [dice, setDice] = useState(DICE_INICIO);
  const [luz, setLuz] = useState(true);
  const probados = useRef(new Set<ColorAnimado>(['naranja']));
  const avisoTodos = useRef(false);
  const precargado = useRef(false);

  const jugar = useCallback(
    (texto: string) => {
      const n = jugadas + 1;
      setJugadas(n);
      setDice(n === META ? DICE_META : texto);
    },
    [jugadas],
  );

  const tocar = useCallback(() => {
    const siguiente = POSES[(POSES.indexOf(pose) + 1) % POSES.length];
    setPose(siguiente);
    jugar(DICE[siguiente]);
  }, [pose, jugar]);

  const pintar = useCallback(
    (c: ColorAnimado) => {
      setColor(c);
      probados.current.add(c);
      const todos = probados.current.size === COLORES.length && !avisoTodos.current;
      if (todos) avisoTodos.current = true;
      jugar(todos ? DICE_TODOS : PINTURAS[c].dice);
    },
    [jugar],
  );

  const tocarLuz = useCallback(() => {
    setLuz((l) => !l);
    jugar(luz ? DICE_SIN_LUZ : DICE_CON_LUZ);
  }, [luz, jugar]);

  /** Baja las otras 11 combinaciones la primera vez que alguien se acerca a jugar,
   *  así el cambio de pose o de color no parpadea. */
  const precargar = useCallback(() => {
    if (precargado.current) return;
    precargado.current = true;
    for (const c of COLORES) {
      for (const p of POSES) {
        const img = new window.Image();
        img.src = animados[c][p].src;
      }
    }
  }, []);

  return { pose, color, jugadas, dice, luz, llamando: jugadas >= META, tocar, pintar, tocarLuz, precargar };
}
