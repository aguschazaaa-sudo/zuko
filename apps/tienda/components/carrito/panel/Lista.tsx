'use client';

import { useLayoutEffect, useRef } from 'react';
import { useCarrito } from '../contexto';
import Item from './Item';
import Sacada from './Sacada';
import Vacio from './Vacio';
import { useAcomodo } from './useAcomodo';
import styles from './Lista.module.css';

// Las líneas del carrito y, en el lugar de la que se sacó, su "Deshacer". La zona scrollea
// sola: `data-lenis-prevent` le avisa al scroll suave de la página que no se meta.
export default function Lista({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const { lineas, sacada, ultimo } = useCarrito();
  const zona = useAcomodo(abierto, ultimo);
  const conFoco = useRef(false);

  // Si el botón que tenía el foco se fue con su fila, el teclado sigue desde "Deshacer" (o
  // desde la lista) y no desde el principio de la página. React no avisa con onBlur cuando
  // el que borra es él, así que la marca queda en true justo en ese caso.
  useLayoutEffect(() => {
    if (!abierto || !conFoco.current || document.activeElement !== document.body) return;
    const deshacer = zona.current?.querySelector<HTMLElement>('[data-deshacer]');
    (deshacer ?? zona.current)?.focus({ preventScroll: true });
  });

  const filas = lineas.map((l) => (
    <li key={l.id} data-clave={l.id}>
      <Item linea={l} abierto={abierto} />
    </li>
  ));
  if (sacada) {
    const clave = `sacada-${sacada.vez}`;
    filas.splice(
      sacada.indice,
      0,
      <li key={clave} data-clave={clave}>
        <Sacada id={sacada.linea.id} />
      </li>,
    );
  }

  return (
    <div
      ref={zona}
      className={styles.zona}
      tabIndex={-1}
      onFocus={() => {
        conFoco.current = true;
      }}
      onBlur={() => {
        conFoco.current = false;
      }}
      data-lenis-prevent
    >
      {filas.length > 0 && <ul className={styles.lista}>{filas}</ul>}
      {lineas.length === 0 && !sacada && <Vacio alCerrar={alCerrar} />}
    </div>
  );
}
