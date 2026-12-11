import Foto from './Foto';
import { fondo, formatearPrecio, type Producto } from '@/lib/catalogo-simulado';
import styles from './TicketDrop.module.css';

// Ticket de drop (receta de zuco-paginas): lo que todavía no salió, con su fecha.
// No hay botón de agregar: no se puede comprar antes del drop, y un "avisame"
// sin enviar nada es un formulario que miente (lista negra).
export default function TicketDrop({ producto: p }: { producto: Producto }) {
  const cuando = p.disponibilidad.tipo === 'drop' ? p.disponibilidad.cuando : '';
  return (
    <article className={styles.ticket}>
      <p className={styles.cabecera}>DROP · {cuando}</p>
      <div className={styles.pared} style={{ background: fondo(p.color) }}>
        <div className={styles.copia}>
          <Foto src={p.foto} alt={p.nombre} className={styles.foto} sizes="(max-width: 760px) 60vw, 220px" />
        </div>
      </div>
      <span className={styles.troquel} aria-hidden />
      <div className={styles.talon}>
        <h3 className={styles.nombre}>{p.nombre}</h3>
        <p className={styles.detalle}>
          {p.medida} · {p.material}
        </p>
        <p className={styles.pie}>{formatearPrecio(p.precio)}</p>
      </div>
    </article>
  );
}
