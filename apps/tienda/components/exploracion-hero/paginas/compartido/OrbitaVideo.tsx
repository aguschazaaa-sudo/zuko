'use client';

import { useEffect, useRef } from 'react';
import { orbita } from '@/marca';

type Props = {
  className?: string;
  /** Texto para lectores de pantalla: el video es la figura impresa, no un adorno. */
  descripcion?: string;
};

/**
 * La órbita de cámara (marca/video.ts): la cámara da la vuelta a la figura de Zúko
 * saluda. Fondo crema: va sobre crema, donde el borde del cuadro no se ve.
 *
 * Lo que el navegador no hace solo y hace este componente:
 * - con "reducir movimiento" no arranca: queda la portada;
 * - se reproduce sólo mientras está en pantalla.
 * Por eso no lleva `autoPlay`: lo arranca el efecto.
 */
export default function OrbitaVideo({ className, descripcion = 'La figura de Zúko saluda, impresa en 3D, dando la vuelta' }: Props) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (sinMovimiento.matches) return;

    const mirar = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) {
        v.play().catch(() => {
          // Si el navegador no deja reproducir, queda la portada: no es un error.
        });
      } else {
        v.pause();
      }
    });
    mirar.observe(v);
    return () => mirar.disconnect();
  }, []);

  return (
    <video
      ref={video}
      className={className}
      muted
      loop
      playsInline
      preload="metadata"
      poster={orbita.poster}
      aria-label={descripcion}
      width={640}
      height={640}
    >
      <source src={orbita.mp4[640]} type="video/mp4" media="(min-width: 761px)" />
      <source src={orbita.mp4[320]} type="video/mp4" />
    </video>
  );
}
