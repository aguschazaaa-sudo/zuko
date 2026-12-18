import Image from 'next/image';
import { formatearPrecio } from '@/lib/catalogo/decir';
import type { Catalogo } from '@/lib/catalogo/tipos';
import { poseSegun, stickers } from '@/marca';
import Foto from './Foto';
import { vidrieraDe, type PiezaDeVidriera } from './datos';
import styles from './Vidriera.module.css';

// La vidriera de la llegada: dos tablas con una pieza de cada estante y Zúko saludando
// (= bienvenida) parado en la de abajo, que es la misma de la que cuelgan los carteles.
// Cada pieza lleva a su estante. Un estante vacío deja su lugar vacío.
export default function Vidriera({ catalogo }: { catalogo: Catalogo }) {
  const vidriera = vidrieraDe(catalogo);
  return (
    <div className={styles.vidriera}>
      <div className={styles.hueco}>
        <div className={`${styles.piso} ${styles.arriba}`}>
          {vidriera.arriba.map((v) => v && <Pieza key={v.ancla} {...v} />)}
        </div>
        <div className={styles.piso}>
          {vidriera.abajo[0] && <Pieza {...vidriera.abajo[0]} />}
          <Image
            src={stickers.color[poseSegun.bienvenida]}
            alt="Zúko, el castor de Zuco, saluda"
            className={styles.zuko}
            sizes="(max-width: 900px) 50vw, 360px"
            loading="eager"
          />
          {vidriera.abajo[1] && <Pieza {...vidriera.abajo[1]} />}
        </div>
      </div>
    </div>
  );
}

function Pieza({ pieza, ancla }: PiezaDeVidriera) {
  return (
    <a href={`#${ancla}`} className={styles.pieza}>
      <span className={styles.apoyada}>
        <span className={styles.copia}>
          <Foto src={pieza.foto} alt={pieza.nombre} className={styles.foto} sizes="200px" prioridad />
        </span>
        <span className={styles.precio}>{formatearPrecio(pieza.precio)}</span>
      </span>
    </a>
  );
}
