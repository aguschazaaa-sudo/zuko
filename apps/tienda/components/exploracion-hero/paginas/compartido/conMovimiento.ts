import gsap from 'gsap';

/**
 * Arma animaciones de GSAP sólo si la persona NO pidió menos movimiento
 * (zuco-paginas, "Movimiento"). Con "reducir movimiento" no corre nada y el hero
 * queda completo y quieto.
 *
 * `gsap.matchMedia` con scope: los selectores de `armar` se buscan adentro de
 * `alcance`, y lo que devuelve deshace todo al desmontar (lo usa el efecto).
 * `consulta` suma condiciones, por ejemplo `(hover: hover)` para lo que sigue al mouse.
 */
export function conMovimiento(
  alcance: Element,
  armar: () => void | (() => void),
  consulta = '',
): () => void {
  const mm = gsap.matchMedia(alcance);
  mm.add(['(prefers-reduced-motion: no-preference)', consulta].filter(Boolean).join(' and '), armar);
  return () => mm.revert();
}
