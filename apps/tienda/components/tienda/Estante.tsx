'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Cola from './Cola';
import type { Banda } from './datos';
import styles from './Estante.module.css';

// Un estante: una colección en una franja de color plano, con la fila que se
// desliza de costado (scroll-snap) apoyada sobre una tabla. La cola (= deslizá)
// sale del extremo de la tabla y es un botón: corre la fila una pieza.
//
// Easter egg: cuando la fila ya está al final y la tocás otra vez, la cola golpea
// la tabla como un castor golpea el agua ("¡Plaf!") y el estante vuelve al
// principio. Anda con teclado (es un botón) y no rompe nada: sin él, igual
// llegaste al final.
//
// Si la fila entra entera (pocas piezas en pantalla ancha), no hay nada que
// deslizar: la cola no se dibuja.
export default function Estante({
  ancla,
  titulo,
  bajada,
  banda,
  lado,
  cantidad,
  children,
}: {
  ancla: string;
  titulo: string;
  bajada: string;
  banda: Banda;
  /** En la compu, de qué lado va el título. */
  lado: 'izquierda' | 'derecha';
  cantidad: number;
  children: ReactNode;
}) {
  const fila = useRef<HTMLUListElement>(null);
  const [desborda, setDesborda] = useState(false);
  const [plaf, setPlaf] = useState(0);
  const [aviso, setAviso] = useState('');
  const [salpica, setSalpica] = useState(false);
  const tiempoPlaf = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(tiempoPlaf.current), []);

  useEffect(() => {
    const el = fila.current;
    if (!el) return;
    // El ResizeObserver mide apenas observa (y cada vez que cambia el ancho). Mira
    // también las cards: si sólo mira la fila, el contenido que crece después (fotos,
    // fuentes) no la cambia de tamaño y la cola no aparecía en el celular.
    const ro = new ResizeObserver(() => setDesborda(el.scrollWidth > el.clientWidth + 4));
    ro.observe(el);
    for (const hijo of Array.from(el.children)) ro.observe(hijo);
    return () => ro.disconnect();
  }, [cantidad]);

  function deslizar() {
    const el = fila.current;
    if (!el) return;
    const comportamiento: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    const alFinal = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (alFinal) {
      setPlaf((n) => n + 1);
      // Se borra solo: con "reducir movimiento" no hay animación que lo esconda.
      setSalpica(true);
      window.clearTimeout(tiempoPlaf.current);
      tiempoPlaf.current = window.setTimeout(() => setSalpica(false), 1300);
      // TODO(dato): inventado.
      setAviso(`¡Plaf! Volviste al principio de ${titulo}.`);
      el.scrollTo({ left: 0, behavior: comportamiento });
      return;
    }
    const pieza = el.querySelector('li');
    const paso = pieza ? pieza.getBoundingClientRect().width + 18 : el.clientWidth * 0.8;
    setAviso('');
    el.scrollBy({ left: paso, behavior: comportamiento });
  }

  const titular = banda === 'naranja' ? `${styles.titulo} ${styles.veta}` : styles.titulo;

  return (
    <section
      id={ancla}
      tabIndex={-1}
      className={[styles.estante, styles[banda], lado === 'derecha' ? styles.derecha : ''].filter(Boolean).join(' ')}
      aria-labelledby={`${ancla}-titulo`}
    >
      <div className={styles.cuerpo}>
        <header className={styles.cabeza}>
          <h2 id={`${ancla}-titulo`} className={titular}>
            {titulo}
          </h2>
          <p className={styles.bajada}>{bajada}</p>
        </header>

        {/* Un gesto de costado (trackpad, shift+rueda) mueve la fila de forma nativa;
            uno vertical baja la página, también con el dedo sobre la fila (ver el
            overscroll-behavior en Estante.module.css). */}
        <ul ref={fila} className={styles.fila} data-lenis-prevent-horizontal>
          {children}
        </ul>
      </div>

      <div className={styles.tabla}>
        {desborda && (
          <Cola titulo={titulo} golpes={plaf} salpica={salpica} deNoche={banda === 'teal-oscuro'} onClick={deslizar} />
        )}
      </div>
      <p className={styles.oculto} aria-live="polite">
        {aviso}
      </p>
    </section>
  );
}
