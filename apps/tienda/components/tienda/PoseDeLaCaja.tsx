import Foto from './Foto';
import Volteable from './Volteable';
import { fondo } from '@/lib/catalogo/decir';
import type { Producto } from '@/lib/catalogo/tipos';
import styles from './PoseDeLaCaja.module.css';

// Una de las poses que pueden salir en la caja. No se vende suelta, así que no tiene
// precio ni botón: al darla vuelta se ve a Zúko de espaldas, como si la giraras en la
// mano. La abre CajaSerie.
export default function PoseDeLaCaja({ pose: p }: { pose: Producto }) {
  // El catálogo guarda las otras vistas en orden: tres cuartos, costado, espalda.
  const espalda = p.otras?.at(-1) ?? p.foto;
  const nombre = p.nombre.replace('Zúko ', '');

  const cara = (src: Producto['foto'], alt: string, texto: string) => (
    <div className={styles.pose} style={{ background: fondo(p.color) }}>
      <div className={styles.copia}>
        <Foto src={src} alt={alt} className={styles.foto} sizes="180px" />
      </div>
      <span className={styles.nombre}>{texto}</span>
    </div>
  );

  return (
    <Volteable
      nombre={p.nombre}
      frente={cara(p.foto, p.nombre, nombre)}
      dorso={cara(espalda, `${p.nombre}, de espaldas`, `${nombre}, de atrás`)}
    />
  );
}
