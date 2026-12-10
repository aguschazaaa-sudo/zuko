'use client';

import { useEffect, useRef } from 'react';
import { llamarSolo } from './llamarSolo';

type Props = {
  className?: string;
  /** El nombre de la sección para los lectores de pantalla. */
  etiqueta: string;
  children: React.ReactNode;
};

/**
 * La `<section>` del hero, con el modo celular enganchado (`llamarSolo`): donde no
 * hay hover, las puertas se llaman solas por turnos. En una compu no hace nada.
 * Lo de adentro sigue siendo del servidor: esto sólo pone y saca `data-llamada`.
 * `data-escenario` es donde los botones de las puertas ponen `data-decanta` al
 * tocarlos (compartido/EnlaceQueDecanta).
 */
export default function SeccionQueLlama({ className, etiqueta, children }: Props) {
  const seccion = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = seccion.current;
    if (!s) return;
    return llamarSolo(s);
  }, []);

  return (
    <section ref={seccion} className={className} aria-label={etiqueta} data-escenario="">
      {children}
    </section>
  );
}
