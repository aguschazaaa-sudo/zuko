import Image from 'next/image';
import { poseSegun, stickers } from '@/marca';
import BotonMordida from './BotonMordida';
import { coleccionDe, formatearPrecio } from '@/lib/catalogo-simulado';
import styles from './Cierre.module.css';

// La página termina en la acción del visitante: agregar la caja. Zúko contento
// (= recomienda) apoyado en el borde de la card. Sin footer: el de Zuco lleva a
// Zúko asomado, que está roto (marca/LEEME).
export default function Cierre() {
  const caja = coleccionDe('zuko-serie-1').caja!;
  return (
    <section className={styles.cierre} aria-labelledby="cierre-titulo">
      <div className={styles.card}>
        <Image
          src={stickers.color[poseSegun.recomienda]}
          alt="Zúko, contento, te recomienda la caja"
          className={styles.zuko}
          sizes="(max-width: 700px) 40vw, 220px"
        />
        <div className={styles.texto}>
          {/* TODO(dato): inventado. */}
          <h2 id="cierre-titulo" className={styles.titulo}>
            ¿No te decidiste? Que elija la caja.
          </h2>
          <p className={styles.bajada}>Una de las cuatro poses, o la secreta si tenés suerte.</p>
          <div className={styles.pie}>
            <span className={styles.precio}>{formatearPrecio(caja.precio)}</span>
            <BotonMordida fondo="var(--blanco)" texto="Agregar la caja" />
          </div>
        </div>
      </div>
    </section>
  );
}
