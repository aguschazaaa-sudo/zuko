'use client';

import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

type Props = {
  children: string;
  className?: string;
  /** Segundos antes del primer rebote (para encadenarlo con otras entradas). */
  retraso?: number;
  /** h1 por defecto. `span` para un título partido en dos (el h1 entero va aparte). */
  como?: 'h1' | 'span';
};

// Receta "Título con rebote" de zuco-refinar: cada letra salta y vuelve.
const SALTO = { y: -34, rotation: -6, duration: 0.45, ease: 'back.out(3)' } as const;

/**
 * Título corto con rebote por letras (SplitText). Una vez al entrar y, mientras el
 * mouse sigue encima, en loop; al salir, las letras vuelven a su lugar.
 * Espera document.fonts.ready para no partir mal Bagel. Con "reducir movimiento"
 * no se parte nada: queda el texto quieto.
 */
export default function TituloRebote({ children, className, retraso = 0.3, como: Etiqueta = 'h1' }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const titulo = ref.current;
    if (!titulo) return;
    let cancelado = false;
    let mm: gsap.MatchMedia | undefined;

    document.fonts.ready.then(() => {
      if (cancelado) return;
      mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const partido = SplitText.create(titulo, { type: 'words,chars' });
        const letras = partido.chars;
        gsap.to(letras, { ...SALTO, delay: retraso, stagger: { each: 0.08, yoyo: true, repeat: 1 } });

        let loop: gsap.core.Tween | null = null;
        const entrar = () => {
          loop?.kill();
          loop = gsap.to(letras, { ...SALTO, stagger: { each: 0.08, yoyo: true, repeat: -1 } });
        };
        const salir = () => {
          loop?.kill();
          loop = null;
          gsap.to(letras, { y: 0, rotation: 0, duration: 0.35, ease: 'back.out(3)', overwrite: true });
        };
        titulo.addEventListener('mouseenter', entrar);
        titulo.addEventListener('mouseleave', salir);

        return () => {
          titulo.removeEventListener('mouseenter', entrar);
          titulo.removeEventListener('mouseleave', salir);
          loop?.kill();
          partido.revert();
        };
      });
    });

    return () => {
      cancelado = true;
      mm?.revert();
    };
  }, [retraso]);

  return (
    <Etiqueta ref={ref as RefObject<HTMLHeadingElement & HTMLSpanElement>} className={className}>
      {children}
    </Etiqueta>
  );
}
