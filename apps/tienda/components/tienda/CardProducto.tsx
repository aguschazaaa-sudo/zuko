import DorsoProducto from './DorsoProducto';
import Foto from './Foto';
import Volteable from './Volteable';
import { decirDisponibilidad, fondo, formatearPrecio } from '@/lib/catalogo/decir';
import type { Producto } from '@/lib/catalogo/tipos';
import styles from './CardProducto.module.css';

// Card de un estante: se da vuelta (Volteable). Adelante, lo que enamora: la foto
// grande sobre la pared del color de la pose, el nombre y el precio. Atrás, lo que
// decide: medida, material, la nota, cuántas quedan y el botón de agregar (DorsoProducto).
//
// Las fotos del catálogo son dispares (fondo blanco, una mano, una mesa, un render),
// así que todas pasan por el mismo tratamiento de copia impresa: recorte cuadrado,
// borde blanco cálido, la misma sombra. Cambia la pared; el encuadre, nunca.
export default function CardProducto({ producto: p }: { producto: Producto }) {
  const d = p.disponibilidad;
  const limitada = d.tipo === 'limitada' ? d : null;
  const agotada = limitada?.quedan === 0;
  const urgente = d.tipo === 'stock' && d.quedan <= 2;
  // Una sola etiqueta por card: lo urgente primero.
  const marca = urgente ? decirDisponibilidad(d) : p.elegido ? 'Elegido por Zúko' : p.nuevo ? 'Nuevo' : null;

  const frente = (
    <div className={styles.frente}>
      <div className={styles.pared} style={{ background: fondo(p.color) }}>
        <div className={styles.copia}>
          <Foto src={p.foto} alt={p.nombre} className={styles.foto} sizes="(max-width: 760px) 70vw, 260px" />
          {agotada && limitada && (
            // TODO(dato): inventado.
            <span className={styles.cinta}>
              {limitada.de === undefined ? 'Ya tienen casa todas' : `Las ${limitada.de} ya tienen casa`}
            </span>
          )}
        </div>
        <span className={styles.contacto} aria-hidden />
        {marca && <span className={urgente ? `${styles.marca} ${styles.urgente}` : styles.marca}>{marca}</span>}
      </div>
      <div className={styles.franja}>
        <h3 className={styles.nombre}>{p.nombre}</h3>
        <span className={styles.precio}>{formatearPrecio(p.precio)}</span>
      </div>
    </div>
  );

  return (
    <article className={styles.card}>
      <Volteable nombre={p.nombre} frente={frente} dorso={<DorsoProducto producto={p} />} />
    </article>
  );
}
