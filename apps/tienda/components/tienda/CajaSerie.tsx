import BotonAgregar from '@/components/carrito/BotonAgregar';
import PoseDeLaCaja from './PoseDeLaCaja';
import Secreta from './Secreta';
import { formatearPrecio } from '@/lib/catalogo/decir';
import { coleccionDe } from '@/lib/catalogo/presentacion';
import type { Caja } from '@/lib/catalogo/tipos';
import styles from './CajaSerie.module.css';

// Zúko · Serie 1 como caja cerrada: la protagonista de la tienda, y la ÚNICA forma de
// llevarse una de la serie (Agus, 2026-12-11: si se vende en caja cerrada, venderla
// también suelta le saca la gracia; antes había un estante con las cuatro sueltas).
// No se dibuja una caja (la "card de caja sorpresa" y la "caja de cartón" están en la
// lista negra): se muestra lo que puede salir, como el dorso de un blind box —las
// poses, que se dan vuelta, y la secreta, mordida— y el botón de agregar la caja.
export default function CajaSerie({ caja }: { caja: Caja }) {
  const serie = coleccionDe(caja.coleccion);
  const poses = caja.poses;
  const chance = caja.chanceSecreta ?? '';

  return (
    <section id="caja" tabIndex={-1} className={styles.seccion} aria-labelledby="caja-titulo">
      <div className={styles.contenido}>
        <h2 id="caja-titulo" className={styles.titulo}>
          {serie.nombre}
        </h2>

        <div className={styles.panel}>
          <div className={styles.compra}>
            <h3 className={styles.subtitulo}>La caja cerrada</h3>
            <p className={styles.bajada}>{serie.bajada}</p>
            {/* TODO(dato): inventado. */}
            <p className={styles.reglas}>
              Sueltas no se venden. Viene una de estas {caja.versiones}
              {chance ? <>{` y, ${chance}, la secreta.`}</> : '.'}
            </p>
            <div className={styles.pie}>
              <span className={styles.precio}>{formatearPrecio(caja.precio)}</span>
              <BotonAgregar id={caja.id} fondo="var(--blanco)" texto="Agregar la caja" />
            </div>
          </div>

          <ul className={styles.lineup} aria-label="Lo que puede salir en la caja">
            {poses.map((p) => (
              <li key={p.id}>
                <PoseDeLaCaja pose={p} />
              </li>
            ))}
            <li className={styles.secretaCelda}>
              <Secreta chance={chance} fondo="var(--blanco)" />
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
