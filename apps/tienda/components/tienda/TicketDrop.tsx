import Foto from './Foto';
import Volteable from './Volteable';
import { fondo, formatearPrecio } from '@/lib/catalogo/decir';
import type { Producto } from '@/lib/catalogo/tipos';
import styles from './TicketDrop.module.css';

// Ticket de drop (receta de zuco-paginas): lo que todavía no salió, con su fecha. Se
// da vuelta como las cards: atrás, cuándo sale, cuánto mide y de qué es.
// No hay botón de agregar: no se puede comprar antes del drop, y un "avisame"
// sin enviar nada es un formulario que miente (lista negra).
export default function TicketDrop({ producto: p }: { producto: Producto }) {
  const cuando = p.disponibilidad.tipo === 'drop' ? p.disponibilidad.cuando : '';

  const frente = (
    <div className={styles.ticket}>
      <p className={styles.cabecera}>DROP · {cuando}</p>
      <div className={styles.pared} style={{ background: fondo(p.color) }}>
        <div className={styles.copia}>
          <Foto src={p.foto} alt={p.nombre} className={styles.foto} sizes="(max-width: 760px) 60vw, 220px" />
        </div>
      </div>
      <span className={styles.troquel} aria-hidden />
      <div className={styles.talon}>
        <h3 className={styles.nombre}>{p.nombre}</h3>
        <p className={styles.precio}>{formatearPrecio(p.precio)}</p>
      </div>
    </div>
  );

  const dorso = (
    <div className={styles.ticket}>
      <div className={styles.cuerpo}>
        <p className={styles.sale}>
          Sale el
          <strong>{cuando}</strong>
        </p>
        {/* TODO(dato): inventado. */}
        <p className={styles.detalle}>Antes de esa hora no se puede comprar. Después, hasta que se terminen.</p>
      </div>
      <span className={styles.troquel} aria-hidden />
      <div className={styles.talon}>
        <p className={styles.detalle}>
          Mide {p.medida}.{p.material && ` Es de ${p.material}.`}
        </p>
        <p className={styles.precio}>{formatearPrecio(p.precio)}</p>
      </div>
    </div>
  );

  return (
    <article className={styles.lugar}>
      <Volteable nombre={p.nombre} frente={frente} dorso={dorso} vaiven={false} />
    </article>
  );
}
