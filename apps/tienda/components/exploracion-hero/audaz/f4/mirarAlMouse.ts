import gsap from 'gsap';

/**
 * Zúko mira hacia el mouse: se inclina hacia donde está el cursor, como un juguete
 * de escritorio con resorte. Sólo con puntero fino y sin "reducir movimiento"
 * (con el dedo no hay cursor que seguir). Devuelve la función que lo desarma.
 */
export function mirarAlMouse(hero: HTMLElement): () => void {
  const mm = gsap.matchMedia(hero);
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const zuko = hero.querySelector<HTMLElement>('[data-inclina]');
    if (!zuko) return;
    const girar = gsap.quickTo(zuko, 'rotation', { duration: 0.7, ease: 'power3' });
    const correr = gsap.quickTo(zuko, 'x', { duration: 0.7, ease: 'power3' });

    const alMover = (e: PointerEvent) => {
      const r = zuko.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const d = Math.max(-1, Math.min(1, dx));
      girar(d * 7);
      correr(d * 10);
    };
    const alSalir = () => {
      girar(0);
      correr(0);
    };
    hero.addEventListener('pointermove', alMover);
    hero.addEventListener('pointerleave', alSalir);
    return () => {
      hero.removeEventListener('pointermove', alMover);
      hero.removeEventListener('pointerleave', alSalir);
    };
  });
  return () => mm.revert();
}
