'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { orbita, saluda3dTransparente } from '@/marca';
import Haz from './Haz';
import Pedestal from './Pedestal';
import styles from './FiguraEnEscena.module.css';

/**
 * La protagonista de F3: la figura impresa de Zúko saluda, enorme, parada en su
 * pedestal bajo el haz del proyector.
 *
 * Arranca como foto (`saluda3dTransparente`, que es el primer cuadro de la órbita)
 * y, si se puede, se cambia por la órbita en WebM transparente, que va sobre color
 * (marca/LEEME.md). Lo que el navegador no hace solo y hace este componente:
 * - con "reducir movimiento" no hay video: queda la foto, completa y quieta;
 * - en Safari tampoco: no muestra bien la transparencia del WebM;
 * - el video se baja recién cuando se decide reproducirlo, y anda sólo en pantalla.
 *
 * `data-camara` (el contenedor) lo mueve el scroll; `data-figura`, el mouse.
 */
export default function FiguraEnEscena({ className }: { className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [rueda, setRueda] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ua = navigator.userAgent;
    const esSafari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edg|android/i.test(ua);
    if (esSafari || !v.canPlayType('video/webm; codecs="vp9"')) return;

    v.src = orbita.webmTransparente[640];
    const alRodar = () => setRueda(true);
    v.addEventListener('playing', alRodar);
    const mirar = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) {
        v.play().catch(() => {
          // Si el navegador no deja reproducir, queda la foto: no es un error.
        });
      } else {
        v.pause();
      }
    });
    mirar.observe(v);
    return () => {
      mirar.disconnect();
      v.removeEventListener('playing', alRodar);
      v.pause();
    };
  }, []);

  return (
    <div className={[styles.escena, className ?? ''].join(' ')} data-camara>
      <Haz />
      <div className={styles.halo} aria-hidden />
      <Pedestal className={styles.pedestal} />
      <div className={styles.figura} data-figura>
        <div className={styles.entra}>
          <Image
            src={saluda3dTransparente}
            alt="La figura de Zúko saludando, impresa en 3D"
            priority
            sizes="(max-width: 760px) 86vw, 46vw"
            className={`${styles.foto} ${rueda ? styles.apagada : ''}`}
          />
          <video
            ref={video}
            className={`${styles.video} ${rueda ? styles.prendido : ''}`}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            width={640}
            height={640}
          />
        </div>
      </div>
    </div>
  );
}
