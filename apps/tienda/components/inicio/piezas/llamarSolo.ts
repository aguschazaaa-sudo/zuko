/**
 * Modo celular del hero. Donde no hay hover (`(hover: none)`: celulares y tablets
 * sin mouse), las puertas se llaman solas, por turnos: un rato la tienda, otro
 * rato a pedido, en loop. "Llamar" es poner `data-llamada` en la puerta
 * (`[data-puerta]`): las mismas reglas CSS del hover escuchan ese atributo, y
 * `Rastros` dibuja su recorrido programado cuando vale `auto`.
 *
 * - Ritmo: POR_PUERTA ms cada una. La primera vez espera a que termine la entrada.
 * - Un toque pausa el automático: la puerta tocada queda llamada (`dedo`), los
 *   rastros siguen al dedo, y PAUSA_DEL_DEDO ms después del último toque vuelve el
 *   automático, por la otra puerta.
 * - Se frena (y nada queda llamado) con el hero fuera de la vista o la pestaña oculta.
 * - Con "reducir movimiento", o en una compu con mouse, no hace nada.
 * Devuelve la función que lo desengancha.
 */

type Puerta = 'tienda' | 'pedido';

/** Cuánto llama cada puerta antes de pasarle el turno a la otra. */
const POR_PUERTA = 3600;
/** La primera vez espera la entrada (Zúko, títulos y cotas terminan a los ~1,9 s). */
const PRIMERA_VEZ = 2000;
/** Al volver a la vista, a la pestaña o después de una pausa. */
const AL_VOLVER = 500;
/** Después del último toque, cuánto manda el dedo. */
const PAUSA_DEL_DEDO = 6000;

const otra = (p: Puerta): Puerta => (p === 'tienda' ? 'pedido' : 'tienda');

export function llamarSolo(seccion: HTMLElement): () => void {
  const sinHover = window.matchMedia('(hover: none)');
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tienda = seccion.querySelector<HTMLElement>('[data-puerta="tienda"]');
  const pedido = seccion.querySelector<HTMLElement>('[data-puerta="pedido"]');
  if (!tienda || !pedido) return () => {};
  const puertas: Record<Puerta, HTMLElement> = { tienda, pedido };

  let turnoReloj: number | undefined;
  let pausaReloj: number | undefined;
  let aLaVista = false;
  let enPausa = false;
  let primeraVez = true;
  let proxima: Puerta = 'tienda';

  // Sólo toca el DOM si cambia algo: Rastros escucha cada cambio del atributo.
  const llamar = (cual: Puerta | null, como: 'auto' | 'dedo' = 'auto') => {
    for (const p of ['tienda', 'pedido'] as const) {
      const el = puertas[p];
      if (p === cual) {
        if (el.getAttribute('data-llamada') !== como) el.setAttribute('data-llamada', como);
      } else if (el.hasAttribute('data-llamada')) {
        el.removeAttribute('data-llamada');
      }
    }
  };

  const puedeAnimar = () => sinHover.matches && !quieto.matches;

  const turno = () => {
    llamar(proxima);
    proxima = otra(proxima);
    turnoReloj = window.setTimeout(turno, POR_PUERTA);
  };

  /** Arranca, sigue o frena el automático según cómo están las cosas ahora. */
  const revisar = () => {
    window.clearTimeout(turnoReloj);
    turnoReloj = undefined;
    if (!puedeAnimar() || !aLaVista || document.hidden) {
      window.clearTimeout(pausaReloj);
      enPausa = false;
      llamar(null);
      return;
    }
    if (enPausa) return; // manda el dedo; al terminar la pausa se vuelve a revisar
    turnoReloj = window.setTimeout(turno, primeraVez ? PRIMERA_VEZ : AL_VOLVER);
    primeraVez = false;
  };

  const pausar = () => {
    window.clearTimeout(pausaReloj);
    pausaReloj = window.setTimeout(() => {
      enPausa = false;
      revisar();
    }, PAUSA_DEL_DEDO);
  };

  const tocar = (e: PointerEvent) => {
    if (!puedeAnimar() || e.pointerType === 'mouse') return;
    window.clearTimeout(turnoReloj);
    turnoReloj = undefined;
    enPausa = true;
    const cual = e.target instanceof Element ? e.target.closest('[data-puerta]')?.getAttribute('data-puerta') : null;
    if (cual === 'tienda' || cual === 'pedido') {
      llamar(cual, 'dedo');
      proxima = otra(cual);
    }
    pausar();
  };

  // Mientras el dedo se mueve, la pausa se estira.
  const arrastrar = (e: PointerEvent) => {
    if (enPausa && e.pointerType !== 'mouse') pausar();
  };

  // "A la vista": el hero cruza la franja del medio de la pantalla (sin el 20 %
  // de arriba ni el de abajo).
  const vista = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) aLaVista = entrada.isIntersecting;
      revisar();
    },
    { rootMargin: '-20% 0px -20% 0px' },
  );
  vista.observe(seccion);

  document.addEventListener('visibilitychange', revisar);
  sinHover.addEventListener('change', revisar);
  quieto.addEventListener('change', revisar);
  seccion.addEventListener('pointerdown', tocar, { passive: true });
  seccion.addEventListener('pointermove', arrastrar, { passive: true });

  return () => {
    vista.disconnect();
    document.removeEventListener('visibilitychange', revisar);
    sinHover.removeEventListener('change', revisar);
    quieto.removeEventListener('change', revisar);
    seccion.removeEventListener('pointerdown', tocar);
    seccion.removeEventListener('pointermove', arrastrar);
    window.clearTimeout(turnoReloj);
    window.clearTimeout(pausaReloj);
    llamar(null);
  };
}
