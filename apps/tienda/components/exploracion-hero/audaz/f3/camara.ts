import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * La cámara de F3. Al bajar, el hero queda clavado una pantalla y la cámara se
 * acerca a la figura (sin llegar a la cara: la figura entra entera), el haz se
 * abre, se apagan las luces de la sala como cuando empieza la función, el título
 * sale de cuadro y los créditos se apagan. Después suelta la página.
 * Con el mouse (sólo con puntero fino), el haz sigue al cursor como un cañón de
 * seguimiento y la figura se corre apenas.
 *
 * Con "reducir movimiento" no se arma nada: el hero queda completo y quieto.
 * Lo que devuelve deshace todo (ScrollTrigger, pin y listeners) al desmontar.
 */
export function armarCamara(hero: HTMLElement): () => void {
  const mm = gsap.matchMedia(hero);
  mm.add(
    {
      ancho: '(min-width: 761px)',
      mover: '(prefers-reduced-motion: no-preference)',
      mouse: '(hover: hover) and (pointer: fine)',
    },
    (ctx) => {
      const { ancho, mover, mouse } = ctx.conditions as Record<string, boolean>;
      if (!mover) return;

      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: hero, start: 'top top', end: '+=100%', scrub: 0.8, pin: true, anticipatePin: 1 },
        })
        .to('[data-camara]', { scale: 1.12, xPercent: ancho ? -12 : 0, yPercent: ancho ? 5 : -4 }, 0)
        .to('[data-haz]', { scaleX: 1.3 }, 0)
        .to('[data-penumbra]', { opacity: 1 }, 0)
        .to('[data-cabeza]', { x: ancho ? -90 : 0, y: ancho ? 0 : -24, opacity: 0 }, 0)
        .to('[data-creditos]', { y: 24, opacity: 0, duration: 0.3 }, 0)
        .to('[data-piso]', { yPercent: -6 }, 0)
        .to('[data-candilejas]', { y: 10 }, 0);

      if (!mouse) return;
      const girar = gsap.quickTo('[data-seguidor]', 'rotation', { duration: 0.9, ease: 'power3' });
      const correr = gsap.quickTo('[data-figura]', 'x', { duration: 1.1, ease: 'power3' });
      const alMover = (e: PointerEvent) => {
        const r = hero.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        // El haz cuelga de arriba: girarlo al revés lleva su pie hacia el cursor.
        girar(-dx * 10);
        correr(dx * 18);
      };
      hero.addEventListener('pointermove', alMover);
      return () => hero.removeEventListener('pointermove', alMover);
    },
  );
  return () => mm.revert();
}
