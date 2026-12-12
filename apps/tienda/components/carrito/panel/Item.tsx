'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Foto from '@/components/tienda/Foto';
import { decirLinea, hayAviso } from '@/lib/carrito/decir';
import { fondo, formatearPrecio } from '@/lib/catalogo-simulado';
import Cantidad from '../Cantidad';
import { useCarrito, type LineaCarrito } from '../contexto';
import { duracionVuelo } from '../Vuelo';
import { animar } from './animar';
import Deslizable from './Deslizable';
import styles from './Item.module.css';

// Una línea del carrito. Si la pieza viene volando, la fila ya ocupa su lugar y se muestra
// cuando aterriza. Se saca con la cruz, con el menos o corriéndola de costado.
export default function Item({ linea: l, abierto }: { linea: LineaCarrito; abierto: boolean }) {
  const { ultimo, sacar } = useCarrito();
  const mini = useRef<HTMLDivElement>(null);
  // Se decide una sola vez, al entrar: cambiarlo después volvería a correr la entrada.
  const [espera] = useState(() => (ultimo?.id === l.id && ultimo.desde ? duracionVuelo : 0));

  useEffect(() => {
    if (ultimo?.id !== l.id) return;
    animar(
      mini.current,
      [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-5deg)' }, { transform: 'scale(1.08, 0.92)' }, { transform: 'none' }],
      { duration: 420, delay: ultimo.desde ? duracionVuelo * 1000 : 0, easing: 'ease-in-out' },
    );
  }, [ultimo, l.id]);

  const estilo: CSSProperties & Record<'--espera', string> = { '--espera': `${espera}s` };
  const seFue = l.cantidad === 0;

  return (
    <Deslizable alSacar={() => sacar(l.id)}>
      <article className={styles.fila} style={estilo} aria-label={l.nombre}>
        <div
          ref={mini}
          className={styles.mini}
          style={{ background: fondo(l.color) }}
          // Cerrado, el panel está fuera de la pantalla: ahí las piezas vuelan al botón.
          data-destino-carrito={abierto ? l.id : undefined}
        >
          <Foto src={l.foto} alt="" className={styles.foto} sizes="80px" />
        </div>

        <div className={styles.texto}>
          <h3 className={styles.nombre}>{l.nombre}</h3>
          <p className={styles.detalle}>{l.detalle}</p>
          <p className={`${styles.dice} ${hayAviso(l) ? styles.aviso : ''}`}>{decirLinea(l)}</p>
        </div>

        {!seFue && (
          <button type="button" className={styles.cruz} onClick={() => sacar(l.id)} aria-label={`Sacar ${l.nombre}`}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}

        <div className={styles.cuentas}>
          {seFue ? (
            <button type="button" className={styles.sacar} onClick={() => sacar(l.id)} aria-label={`Sacar ${l.nombre}`}>
              <span>Sacar</span>
            </button>
          ) : (
            <>
              <Cantidad linea={l} />
              <span className={styles.total}>
                <span key={l.total}>{formatearPrecio(l.total)}</span>
              </span>
            </>
          )}
        </div>
      </article>
    </Deslizable>
  );
}
