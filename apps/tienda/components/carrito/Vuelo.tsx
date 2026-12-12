'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCarrito } from './contexto';
import styles from './Vuelo.module.css';

/** Lo que tarda en llegar (s). Quien la recibe espera esto para mostrarla. */
export const duracionVuelo = 0.55;

// La pieza vuela del botón al carrito: sale de donde tocaste y cae en el elemento que lleve
// `data-destino-carrito="<id>"` (su lugar) o, si todavía no hay lugar propio,
// `data-destino-carrito` a secas (React lo escribe "true"). Es decorativa y no frena nada: se puede seguir tocando. Sin
// movimiento si la persona lo pidió así.
export default function Vuelo() {
  const { ultimo, buscar } = useCarrito();
  const capa = useRef<HTMLDivElement>(null);
  const visto = useRef(ultimo?.vez ?? 0); // lo de antes de montarse ya voló

  useEffect(() => {
    if (!ultimo?.desde || ultimo.vez === visto.current || !capa.current) return;
    visto.current = ultimo.vez;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pieza = buscar(ultimo.id);
    const destino =
      document.querySelector(`[data-destino-carrito="${ultimo.id}"]`) ?? document.querySelector('[data-destino-carrito="true"]');
    if (!pieza || !destino) return;

    const r = destino.getBoundingClientRect();
    const copia = document.createElement('img');
    copia.src = typeof pieza.foto === 'string' ? pieza.foto : pieza.foto.src;
    copia.alt = '';
    copia.referrerPolicy = 'no-referrer';
    copia.className = styles.copia;
    capa.current.append(copia);

    // El arco: de costado va parejo, y de alto primero sube y después cae.
    const cumbre = Math.min(ultimo.desde.y, r.top) - 70;
    gsap.set(copia, { x: ultimo.desde.x - 32, y: ultimo.desde.y - 32, scale: 0.5 });
    gsap
      .timeline({ onComplete: () => copia.remove() })
      .to(copia, { x: r.left + r.width / 2 - 32, duration: duracionVuelo, ease: 'none' }, 0)
      .to(copia, { y: cumbre, scale: 1.15, rotate: -12, duration: duracionVuelo * 0.42, ease: 'power2.out' }, 0)
      .to(
        copia,
        { y: r.top + r.height / 2 - 32, scale: 0.8, rotate: 4, duration: duracionVuelo * 0.58, ease: 'power2.in' },
        duracionVuelo * 0.42,
      );
  }, [ultimo, buscar]);

  return <div ref={capa} className={styles.capa} aria-hidden />;
}
