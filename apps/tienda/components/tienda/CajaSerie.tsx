import Foto from './Foto';
import BotonMordida from './BotonMordida';
import Secreta from './Secreta';
import { coleccionDe, fondo, formatearPrecio, productosDe } from '@/lib/catalogo-simulado';
import styles from './CajaSerie.module.css';

// Zúko · Serie 1 como caja cerrada: la protagonista de la tienda. No se dibuja
// una caja (la "card de caja sorpresa" y la "caja de cartón" están en la lista
// negra): se muestra lo que puede salir, como el dorso de un blind box —las 4
// poses y la secreta en silueta (Secreta.tsx), con los dientes (= sorpresa) y su
// chance— y el botón de agregar la caja. Si esto cruza la lista negra lo decide
// Agus (ADR 016, "Abierto").
export default function CajaSerie() {
  const serie = coleccionDe('zuko-serie-1');
  const caja = serie.caja!;
  const poses = productosDe('zuko-serie-1');
  const chance = caja.secreta?.chance ?? '';

  return (
    <section id="caja" className={styles.seccion} aria-labelledby="caja-titulo">
      <div className={styles.contenido}>
        <h2 id="caja-titulo" className={styles.titulo}>
          {serie.nombre}
        </h2>

        <div className={styles.panel}>
          <div className={styles.compra}>
            <h3 className={styles.subtitulo}>La caja cerrada</h3>
            <p className={styles.bajada}>{serie.bajada}</p>
            <p className={styles.reglas}>
              Viene una de estas {caja.versiones} poses. Y a veces, la secreta: {chance}.
            </p>
            <div className={styles.pie}>
              <span className={styles.precio}>{formatearPrecio(caja.precio)}</span>
              <BotonMordida fondo="var(--blanco)" texto="Agregar la caja" />
            </div>
            <a href="#serie-1" className={styles.suelta}>
              ¿Querés una en especial? Están sueltas, más abajo.
            </a>
          </div>

          <ul className={styles.lineup} aria-label="Lo que puede salir en la caja">
            {poses.map((p) => (
              <li key={p.id} className={styles.pose} style={{ background: fondo(p.color) }}>
                <div className={styles.copia}>
                  <Foto src={p.foto} alt={p.nombre} className={styles.foto} sizes="160px" />
                </div>
                <span className={styles.nombre}>{p.nombre.replace('Zúko ', '')}</span>
              </li>
            ))}
            <li className={styles.secretaCelda}>
              <Secreta chance={chance} />
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
