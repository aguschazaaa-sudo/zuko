'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { decirPiezas } from '@/lib/carrito/decir';
import type { Cotizar } from '@/lib/envio/cuentas';
import { useCarrito } from '../contexto';
import Vuelo from '../Vuelo';
import BotonFlotante from './BotonFlotante';
import Lista from './Lista';
import Pie from './Pie';
import styles from './Panel.module.css';

// "El panel": el carrito de siempre, al costado, pero vivo. Se abre sólo cuando la persona
// toca a Zúko. En la compu no tapa ni bloquea la tienda: lo que agregás cae en la lista.
// Lo monta app/tienda/PanelConEnvio.tsx, que le da con qué cotizar el envío.

/** Hasta acá ocupa toda la pantalla (el mismo corte que en Panel.module.css). */
const pantallaEntera = '(max-width: 600px)';

export default function Panel({ cotizar }: { cotizar: Cotizar }) {
  const { lineas, unidades, subtotal } = useCarrito();
  // Lo agotado sigue en la lista, con cero: no viaja.
  const aCotizar = useMemo(
    () => lineas.filter((l) => l.cantidad > 0).map(({ productoId, varianteId, cantidad }) => ({ productoId, varianteId, cantidad })),
    [lineas],
  );
  const [abierto, setAbierto] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const seAbrio = useRef(false);
  const id = useId();

  // El foco entra al abrir y vuelve al botón al cerrar, salvo que ya esté en la tienda.
  useEffect(() => {
    if (abierto) {
      seAbrio.current = true;
      panel.current?.focus({ preventScroll: true });
      return;
    }
    if (!seAbrio.current) return;
    seAbrio.current = false;
    const activo = document.activeElement;
    if (!activo || activo === document.body || panel.current?.contains(activo)) {
      boton.current?.focus({ preventScroll: true });
    }
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) setAbierto(false);
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  // A pantalla entera, la tienda queda tapada: que tampoco se pueda llegar con el teclado ni
  // con un lector de pantalla.
  useEffect(() => {
    const tienda = document.querySelector('main');
    if (!abierto || !tienda) return;
    const entera = window.matchMedia(pantallaEntera);
    const acomodar = () => {
      tienda.inert = entera.matches;
    };
    acomodar();
    entera.addEventListener('change', acomodar);
    return () => {
      entera.removeEventListener('change', acomodar);
      tienda.inert = false;
    };
  }, [abierto]);

  // Next no desmonta la página que dejás: la esconde y la devuelve igual (cacheComponents).
  // Al volver a la tienda, el panel está cerrado.
  useLayoutEffect(
    () => () => {
      seAbrio.current = false;
      setAbierto(false);
    },
    [],
  );

  const cerrar = () => setAbierto(false);

  return (
    <>
      <BotonFlotante ref={boton} abierto={abierto} panelId={id} alAbrir={() => setAbierto(true)} />
      <div className={styles.marco}>
        <section
          ref={panel}
          id={id}
          className={`${styles.panel} ${abierto ? styles.abierto : ''}`}
          role="dialog"
          aria-labelledby={`${id}-titulo`}
          tabIndex={-1}
          inert={!abierto}
        >
          <header className={styles.cabecera}>
            <div>
              <h2 id={`${id}-titulo`} className={styles.titulo}>
                Tu carrito
              </h2>
              {unidades > 0 && <p className={styles.piezas}>{decirPiezas(unidades)}</p>}
            </div>
            <button type="button" className={styles.cerrar} onClick={cerrar}>
              Seguir mirando
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </header>
          <Lista abierto={abierto} alCerrar={cerrar} />
          {unidades > 0 && <Pie subtotal={subtotal} lineas={aCotizar} cotizar={cotizar} />}
        </section>
      </div>
      {/* Al final: mide el destino después de que la lista hizo lugar. */}
      <Vuelo />
    </>
  );
}
