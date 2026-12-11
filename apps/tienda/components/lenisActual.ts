import type Lenis from 'lenis';

/**
 * El Lenis de la página (lo crea ScrollSuave), para quien necesite ajustarlo
 * mientras está montado: el recorrido de /a-pedido (useGestoEImanes).
 * Con "reducir movimiento" no hay Lenis y nadie recibe nada.
 */
let actual: Lenis | null = null;
type Uso = (lenis: Lenis) => (() => void) | void;
const usos = new Map<Uso, (() => void) | void>();

/** Lo llama ScrollSuave al crear Lenis (y con null al destruirlo). */
export function ponerLenis(lenis: Lenis | null) {
  usos.forEach((soltar, uso) => {
    if (soltar) soltar();
    usos.set(uso, undefined);
  });
  actual = lenis;
  if (lenis) usos.forEach((_, uso) => usos.set(uso, uso(lenis)));
}

/**
 * Corre `uso` con el Lenis de ahora (o apenas exista). Lo que devuelve `uso` se
 * llama al soltar. Devuelve con qué dejar de usarlo.
 */
export function conLenis(uso: Uso): () => void {
  usos.set(uso, actual ? uso(actual) : undefined);
  return () => {
    const soltar = usos.get(uso);
    usos.delete(uso);
    if (soltar) soltar();
  };
}
