'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import BotonMordida from '@/components/tienda/BotonMordida';
import { useCarrito } from './contexto';
import styles from './oculto.module.css';

// "Agregar", con lo que pasa al tocarlo (ADR 017): suma una al carrito, dice "¡Adentro!" un
// instante y queda contando cuántas llevás; en una tirada, avisa cuando ya son todas.
export default function BotonAgregar({
  id,
  fondo,
  texto = 'Agregar',
  nombre,
  className,
}: {
  /** El id del vendible: el de la pieza, o el de la caja. */
  id: string;
  fondo: string;
  texto?: string;
  nombre?: string;
  className?: string;
}) {
  const { cantidadDe, entraOtra, agregar } = useCarrito();
  const [aviso, setAviso] = useState(false);
  const reloj = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(reloj.current), []);

  const llevas = cantidadDe(id);
  const lleno = !entraOtra(id);

  function tocar(e: MouseEvent<HTMLButtonElement>) {
    if (lleno) return; // ya entró la última: un segundo toque no puede decir "¡Adentro!"
    const r = e.currentTarget.getBoundingClientRect();
    agregar(id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setAviso(true);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setAviso(false), 900);
  }

  let dice = llevas > 0 ? `Agregar otra · llevás ${llevas}` : texto;
  if (lleno) dice = llevas > 0 ? `Llevás ${llevas}: no quedan más` : 'Se terminó';
  if (aviso) dice = '¡Adentro!';

  return (
    <>
      <BotonMordida fondo={fondo} texto={dice} nombre={nombre} className={className} lleno={lleno && !aviso} onClick={tocar} />
      <span className={styles.oculto} aria-live="polite">
        {aviso ? `Agregado. Llevás ${llevas}.` : ''}
      </span>
    </>
  );
}
