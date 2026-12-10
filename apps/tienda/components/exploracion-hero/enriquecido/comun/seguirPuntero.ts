/**
 * Sigue el puntero (mouse, dedo o lápiz) sobre un elemento y avisa cada vez que
 * recorrió `paso` píxeles, y en cada toque. `pisar` recibe la posición relativa al
 * elemento y el ángulo del movimiento, en grados (0 = hacia la derecha).
 *
 * Con "reducir movimiento" no se engancha: no aparece nada, y no falta nada (lo que
 * dibuja es un detalle para descubrir, no información).
 * Devuelve la función que lo desengancha.
 */
export function seguirPuntero(
  el: HTMLElement,
  paso: number,
  pisar: (x: number, y: number, angulo: number, toque: boolean) => void,
): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  let ultimo: { x: number; y: number } | null = null;

  const posicion = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const mover = (e: PointerEvent) => {
    const p = posicion(e);
    if (!ultimo) {
      ultimo = p;
      return;
    }
    const dx = p.x - ultimo.x;
    const dy = p.y - ultimo.y;
    if (Math.hypot(dx, dy) < paso) return;
    pisar(p.x, p.y, (Math.atan2(dy, dx) * 180) / Math.PI, false);
    ultimo = p;
  };

  const tocar = (e: PointerEvent) => {
    const p = posicion(e);
    pisar(p.x, p.y, -90, true);
    ultimo = p;
  };

  const salir = () => {
    ultimo = null;
  };

  el.addEventListener('pointermove', mover);
  el.addEventListener('pointerdown', tocar);
  el.addEventListener('pointerleave', salir);
  return () => {
    el.removeEventListener('pointermove', mover);
    el.removeEventListener('pointerdown', tocar);
    el.removeEventListener('pointerleave', salir);
  };
}
