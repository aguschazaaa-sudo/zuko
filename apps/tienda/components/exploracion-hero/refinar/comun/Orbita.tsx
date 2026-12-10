'use client';

import { useEffect, useRef } from 'react';
import { orbita } from '@/marca';

type Props = {
  className?: string;
  /** Qué se ve, para el lector de pantalla. */
  etiqueta: string;
};

/**
 * La órbita de cámara (marca/video.ts): Zúko saluda en 3D, dando la vuelta en loop.
 * Lo que el navegador no hace solo y hace este componente:
 * - con "reducir movimiento" no arranca: queda la portada (y si cambia en vivo, se frena);
 * - se reproduce sólo mientras está en pantalla.
 * El MP4 tiene fondo crema y anda en todos lados; el WebM transparente es el
 * respaldo para navegadores sin H.264 (sobre crema se ven iguales).
 */
export default function Orbita({ className, etiqueta }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    let enPantalla = false;

    const actualizar = () => {
      if (enPantalla && !quieto.matches) {
        video.play().catch(() => {
          // Sin formato que el navegador pueda reproducir: queda la portada.
        });
      } else {
        video.pause();
      }
    };

    const observador = new IntersectionObserver(([entrada]) => {
      enPantalla = entrada.isIntersecting;
      actualizar();
    });
    observador.observe(video);
    quieto.addEventListener('change', actualizar);

    return () => {
      observador.disconnect();
      quieto.removeEventListener('change', actualizar);
      video.pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      muted
      loop
      playsInline
      preload="none"
      poster={orbita.poster}
      role="img"
      aria-label={etiqueta}
    >
      <source src={orbita.mp4[640]} type="video/mp4" />
      <source src={orbita.webmTransparente[640]} type="video/webm" />
    </video>
  );
}
