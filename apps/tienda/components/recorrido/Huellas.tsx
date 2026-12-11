import type { CSSProperties } from 'react';
import Image from 'next/image';
import { rastroHuellas } from '@/marca';
import { formatos } from './camino';
import { rastros } from './rastros';
import styles from './Huellas.module.css';

/**
 * Las huellas de Zúko entre estaciones (ADR 012, R2): huella = avanzar. Cada
 * tramo es el rastro de `@/marca` repetido, en coordenadas del mundo: sale del
 * borde de una estación y apunta a la próxima (el ángulo lo calcula el CSS con
 * el tamaño del mundo). Una copia sí y una no va espejada, así las pisadas
 * siguen alternando de lado al empalmar. Van los rastros de los dos formatos
 * (rastros.ts); el CSS muestra los del formato de la pantalla.
 * Es decorado: aria-hidden, y las imágenes con alt="". Va debajo de las
 * estaciones: las hojas y los objetos la pisan.
 */
export default function Huellas() {
  return (
    <div className={styles.huellas} aria-hidden>
      {formatos.map((formato) =>
        rastros[formato].map(({ desde, hacia, copias }, i) => {
          const vars = {
            '--x': desde[0],
            '--y': desde[1],
            '--dx': +(hacia[0] - desde[0]).toFixed(3),
            '--dy': +(hacia[1] - desde[1]).toFixed(3),
          } as CSSProperties;
          return (
            <div key={`${formato}-${i}`} className={`${styles.rastro} ${styles[formato]}`} style={vars}>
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
