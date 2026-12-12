/** El --rebote de globals.css, para lo que se anima desde JS. */
export const rebote = 'cubic-bezier(.3, 1.4, .5, 1)';

/**
 * Anima una vez y deja todo como estaba. Nunca es la que hace aparecer algo: con "reducir
 * movimiento" no hace nada, y la pieza ya está en su lugar.
 */
export function animar(el: Element | null, pasos: Keyframe[], opciones: KeyframeAnimationOptions) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.animate(pasos, opciones);
}
