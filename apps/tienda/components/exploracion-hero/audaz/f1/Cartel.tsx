import Link from 'next/link';
import styles from './Cartel.module.css';

/**
 * El cartel de la orilla (F1): las dos acciones del hero son parte del lugar.
 * Un poste con dos tablas que apuntan cada una a su lado, como en un cruce de
 * caminos: la tienda y el taller de a pedido. Cada tabla es un enlace entero
 * (más de 44 px de alto), se lee como botón por la forma de flecha, el texto de
 * acción y el foco visible, y se hamaca con el hover o el foco.
 *
 * Las tablas son planas, sin veta ni madera dibujada (lista negra: texturas).
 * TODO(ruta): /tienda y /a-pedido todavía no existen.
 */
export default function Cartel({ className }: { className?: string }) {
  return (
    <nav className={[styles.cartel, className ?? ''].join(' ')} aria-label="Adónde querés ir">
      <span className={styles.poste} aria-hidden />
      {/* El enlace entra colgando; la tabla de adentro es la que se hamaca, así
          al salir del hover no se repite la entrada. */}
      <Link href="/tienda" className={`${styles.tabla} ${styles.tienda}`}>
        <span className={styles.mueve}>
          <span className={styles.fondo} aria-hidden />
          <span className={styles.clavo} aria-hidden />
          <span className={styles.accion}>Ver la tienda</span>
          <span className={styles.bajada}>figuras impresas en 3D</span>
        </span>
      </Link>
      <Link href="/a-pedido" className={`${styles.tabla} ${styles.pedido}`}>
        <span className={styles.mueve}>
          <span className={styles.fondo} aria-hidden />
          <span className={styles.clavo} aria-hidden />
          <span className={styles.accion}>Pedir un diseño</span>
          <span className={styles.bajada}>contanos qué figura querés</span>
        </span>
      </Link>
    </nav>
  );
}
