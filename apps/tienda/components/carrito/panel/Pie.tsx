'use client';

import { formatearPrecio } from '@/lib/catalogo/decir';
import type { Cotizar, LineaACotizar } from '@/lib/envio/cuentas';
import Envio from './Envio';
import styles from './Panel.module.css';

// Cuánto va. El subtotal es para mostrar: lo que se cobra lo calcula el servidor. Todavía no
// hay a dónde seguir, y se dice: un botón que no lleva a nada, con un carrito que funciona,
// parecería una compra. TODO(ruta): acá va "Seguir", cuando exista el pago (carril D,
// ADR 004: después de que su backend esté verificado).
export default function Pie({ subtotal, lineas, cotizar }: { subtotal: number; lineas: readonly LineaACotizar[]; cotizar: Cotizar }) {
  return (
    <footer className={styles.pie}>
      <p className={styles.cuenta}>
        <span className={styles.rotulo}>
          Subtotal
          <span className={styles.envio}>Envío aparte</span>
        </span>
        <span className={styles.subtotal}>
          <span key={subtotal}>{formatearPrecio(subtotal)}</span>
        </span>
      </p>
      <Envio lineas={lineas} subtotal={subtotal} cotizar={cotizar} />
      {/* TODO(dato): inventado — la frase. */}
      <p className={styles.todavia}>
        <strong>Todavía no se puede comprar.</strong> Estamos armando el pago. Lo que elijas te espera en este navegador.
      </p>
    </footer>
  );
}
