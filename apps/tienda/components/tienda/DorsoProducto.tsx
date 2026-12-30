import BotonAgregar from '@/components/carrito/BotonAgregar';
import Tirada from './Tirada';
import { decirDisponibilidad, formatearPrecio } from '@/lib/catalogo/decir';
import type { Producto } from '@/lib/catalogo/tipos';
import styles from './DorsoProducto.module.css';

// El dorso de una card de producto (la abre CardProducto): lo que hace falta para
// decidir —medida, material, cuántas quedan— y el botón de agregar.
export default function DorsoProducto({ producto: p }: { producto: Producto }) {
  const d = p.disponibilidad;
  const limitada = d.tipo === 'limitada' ? d : null;
  const urgente = d.tipo === 'stock' && d.quedan <= 2;

  return (
    <div className={styles.dorso}>
      <p className={styles.nombre}>{p.nombre}</p>
      <dl className={styles.ficha}>
        <div>
          <dt>Mide</dt>
          <dd>{p.medida}</dd>
        </div>
        {p.material && (
          <div>
            <dt>Es de</dt>
            <dd>{p.material}</dd>
          </div>
        )}
      </dl>
      {p.nota && <p className={styles.nota}>“{p.nota}”</p>}

      <div className={styles.pie}>
        {/* Sin el tamaño de la tirada (el backend no lo guarda), no hay barra que dibujar. */}
        {limitada?.de !== undefined && <Tirada de={limitada.de} quedan={limitada.quedan} />}
        <p className={urgente ? `${styles.estado} ${styles.urgente}` : styles.estado}>{decirDisponibilidad(d)}</p>
        <span className={styles.precio}>{formatearPrecio(p.precio)}</span>
        {limitada?.quedan === 0 ? (
          // TODO(dato): inventado.
          <span className={styles.cerrada}>Tirada cerrada, no se reimprime</span>
        ) : (
          <BotonAgregar id={p.id} fondo="var(--blanco)" nombre={p.nombre} className={styles.agregar} />
        )}
      </div>
    </div>
  );
}
