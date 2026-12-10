'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { vistas, type Angulo, type PoseFigura } from '@/marca';
import styles from './FiguraQueMira.module.css';

type Props = {
  pose: PoseFigura;
  className?: string;
};

// De izquierda a derecha de la puerta: frente, tres cuartos, costado, espalda.
const angulos: Angulo[] = ['frente', 'tres-cuartos', 'costado', 'espalda'];
const BASE = 1;

/**
 * La figura que gira según el puntero. Escucha la puerta entera (el elemento con
 * `data-puerta` que la contiene). Cambiar de cuadro es instantáneo, sin animación:
 * lo mueve la persona, así que también vale con "reducir movimiento".
 */
export default function FiguraQueMira({ pose, className }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const [angulo, setAngulo] = useState(BASE);

  useEffect(() => {
    const puerta = raiz.current?.closest<HTMLElement>('[data-puerta]');
    if (!puerta) return;

    const mover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = puerta.getBoundingClientRect();
      const t = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width));
      setAngulo(Math.floor(t * angulos.length));
    };
    const tocar = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') setAngulo((a) => (a + 1) % angulos.length);
    };
    // Con el dedo, pointerleave llega al levantarlo: sólo el mouse la devuelve.
    const salir = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') setAngulo(BASE);
    };

    puerta.addEventListener('pointermove', mover);
    puerta.addEventListener('pointerdown', tocar);
    puerta.addEventListener('pointerleave', salir);
    return () => {
      puerta.removeEventListener('pointermove', mover);
      puerta.removeEventListener('pointerdown', tocar);
      puerta.removeEventListener('pointerleave', salir);
    };
  }, []);

  return (
    <div ref={raiz} className={[styles.figura, className ?? ''].join(' ')}>
      <div className={styles.baldosa} data-angulo={angulo}>
        {angulos.map((a, i) => (
          <Image
            key={a}
            src={vistas[pose][a]}
            alt={i === BASE ? 'Una figura de Zúko, impresa en 3D' : ''}
            aria-hidden={i === BASE ? undefined : true}
            className={styles.cuadro}
            sizes="(max-width: 760px) 120px, 300px"
          />
        ))}
      </div>
    </div>
  );
}
