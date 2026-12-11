import Foto from './Foto';
import BotonMordida from './BotonMordida';
import { decirDisponibilidad, fondo, formatearPrecio, type Producto } from '@/lib/catalogo-simulado';
import styles from './CardProducto.module.css';

// Card de un estante. Las fotos del catálogo son dispares (fondo blanco, una mano,
// una mesa, un render), así que ninguna va "suelta": todas pasan por el mismo
// tratamiento de copia impresa —recorte cuadrado con object-fit: cover, borde
// blanco cálido, la misma sombra (la de la polaroid) y la misma sombra de
// contacto— colgada sobre una pared del color de la pose. Lo que cambia entre
// cards es el color de la pared; el encuadre, nunca.
export default function CardProducto({ producto: p }: { producto: Producto }) {
  const d = p.disponibilidad;
  const limitada = d.tipo === 'limitada' ? d : null;
  const agotada = limitada?.quedan === 0;
  const urgente = d.tipo === 'stock' && d.quedan <= 2;

  return (
    <article className={styles.card}>
      <div className={styles.pared} style={{ background: fondo(p.color) }}>
        <div className={styles.copia}>
          <Foto src={p.foto} alt={p.nombre} className={styles.foto} sizes="(max-width: 760px) 70vw, 260px" />
          {agotada && limitada && (
            // TODO(dato): inventado.
            <span className={styles.cinta}>Las {limitada.de} ya tienen casa</span>
          )}
        </div>
        <span className={styles.contacto} aria-hidden />
        {p.elegido && <span className={styles.marca}>Elegido por Zúko</span>}
        {p.nuevo && !p.elegido && <span className={styles.marca}>Nuevo</span>}
      </div>

      <div className={styles.cuerpo}>
        <h3 className={styles.nombre}>{p.nombre}</h3>
        <p className={styles.detalle}>
          {p.medida} · {p.material}
        </p>
        {p.nota && <p className={styles.nota}>“{p.nota}”</p>}

        {limitada && <Tirada de={limitada.de} quedan={limitada.quedan} />}

        <p className={[styles.estado, urgente ? styles.urgente : ''].filter(Boolean).join(' ')}>
          {decirDisponibilidad(d)}
        </p>

        <div className={styles.pie}>
          <span className={styles.precio}>{formatearPrecio(p.precio)}</span>
          {agotada ? (
            // TODO(dato): inventado.
            <span className={styles.cerrada}>Tirada cerrada · no se reimprime</span>
          ) : (
            <BotonMordida fondo="var(--blanco)" />
          )}
        </div>
      </div>
    </article>
  );
}

/** "Quedan 7 de 30" dibujado: una marquita por pieza de la tirada; las que quedan, llenas. */
function Tirada({ de, quedan }: { de: number; quedan: number }) {
  const vendidas = de - quedan;
  return (
    <div className={styles.tirada} role="img" aria-label={quedan === 0 ? `Se vendieron las ${de}` : `Quedan ${quedan} de ${de}`}>
      {Array.from({ length: de }, (_, i) => (
        <span key={i} className={i < vendidas ? styles.vendida : styles.queda} />
      ))}
    </div>
  );
}
