import type { ReactNode } from 'react';
import css from './juegos.module.css';

type Props = {
  /** Lo que hace, en español (lo lee quien no ve el dibujo). */
  etiqueta: string;
  alTocar: () => void;
  /** Sólo para los que quedan prendidos o apagados (la hoja levantada). */
  presionado?: boolean;
  /** Una clase más (el boceto le pasa su lugar en la hoja). */
  className?: string;
  /** El dibujo: el botón lo cubre entero. */
  children: ReactNode;
};

/**
 * El botón de un easter egg del recorrido (ADR 012, tarea 4): un `<button>` de
 * verdad que es el dibujo mismo, así anda igual con el mouse, con el dedo y con
 * el teclado. Aunque el dibujo sea finito (un lápiz), el toque mide 44 px como
 * mínimo (`::before`). Va adentro del cuerpo de un Objeto, que le pasa una
 * sombra propia: si no, la sombra copiaría el botón.
 */
export default function BotonDeJuego({ etiqueta, alTocar, presionado, className, children }: Props) {
  return (
    <button
      type="button"
      className={className ? `${css.boton} ${className}` : css.boton}
      aria-label={etiqueta}
      aria-pressed={presionado}
      onClick={alTocar}
    >
      {children}
    </button>
  );
}
