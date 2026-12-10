import type { CSSProperties } from 'react';
import Image from 'next/image';
import { rastroHuellas } from '@/marca';
import { rastros, type Modo } from './camino';
import styles from './Huellas.module.css';

const modos: Modo[] = ['compu', 'celu'];

/**
 * Las huellas de Zúko entre estaciones (ADR 012, R2): huella = avanzar. Cada
 * tramo es el rastro de `@/marca` repetido, en coordenadas del mundo: sale del
 * borde de una estación y apunta a la próxima (el ángulo lo calcula el CSS con
 * el tamaño del mundo). Una copia sí y una no va espejada, así las pisadas
 * siguen alternando de lado al empalmar.
 * Es decorado: aria-hidden, y las imágenes con alt="". Va debajo de las
 * estaciones: los carteles y los objetos la pisan.
 */
export default function Huellas() {
  return (
    <div className={styles.huellas} aria-hidden>
      {rastros.map((tramo, i) =>
        modos.map((modo) => {
          const { desde, hacia, copias } = tramo[modo];
          const vars = {
            '--x': desde[0],
            '--y': desde[1],
            '--dx': +(hacia[0] - desde[0]).toFixed(3),
            '--dy': +(hacia[1] - desde[1]).toFixed(3),
          } as CSSProperties;
          return (
            <div key={`${i}-${modo}`} className={`${styles.rastro} ${styles[modo]}`} style={vars}>
              {Array.from({ length: copias }, (_, k) => (
                <Image key={k} src={rastroHuellas} alt="" className={styles.copia} />
              ))}
            </div>
          );
        }),
      )}
    </div>
  );
}
