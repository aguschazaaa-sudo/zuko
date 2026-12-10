import type { CSSProperties, ReactNode, Ref } from 'react';
import { estaciones, type Estacion as DatosEstacion } from './camino';
import styles from './Estacion.module.css';

type Props = {
  estacion: DatosEstacion;
  /** Su lugar en el camino (0 es la llegada): las primeras quedan encima. */
  orden: number;
  className?: string;
  ref?: Ref<HTMLElement>;
  /** Lo que hay en la estación. Sin esto, va el cartel provisorio con su nombre. */
  children?: ReactNode;
};

/**
 * Una estación del recorrido (ADR 012): una región del tamaño de una pantalla,
 * ubicada en el mundo en su (x, y) y girada con el giro de la cámara que la
 * visita, así se lee derecha cuando la cámara llega. La ubicación sale de
 * camino.ts por variables CSS (compu y celular), así no depende de JS.
 *
 * Las estaciones 2 a 6 llevan además una hoja que se estira hacia la anterior:
 * desde ahí se la ve asomar cortada por el borde de la pantalla, y eso dice que
 * hay más (R2, sin flecha). Las primeras se apilan encima de las que siguen: la
 * hoja que asoma pasa por debajo de lo que hay en la anterior.
 */
export default function Estacion({ estacion, orden, className, ref, children }: Props) {
  const { compu, celu } = estacion.camara;
  const vars = {
    '--x': compu.x,
    '--y': compu.y,
    '--giro': `${compu.giro}deg`,
    '--xc': celu.x,
    '--yc': celu.y,
    '--giroc': `${celu.giro}deg`,
    // Inclinaciones leves y distintas entre hermanas (zuco-refinar, Terminación).
    '--inclina': `${[-2, 1.5, -1, 2, -1.5, 1][orden % 6]}deg`,
    zIndex: estaciones.length - orden,
    ...(estacion.asoma && {
      '--ax': estacion.asoma.compu.x,
      '--ay': estacion.asoma.compu.y,
      '--ag': `${estacion.asoma.compu.giro}deg`,
      '--axc': estacion.asoma.celu.x,
      '--ayc': estacion.asoma.celu.y,
      '--agc': `${estacion.asoma.celu.giro}deg`,
    }),
  } as CSSProperties;
  const idTitulo = `estacion-${estacion.id}`;

  return (
    <section
      ref={ref}
      className={className ? `${styles.estacion} ${className}` : styles.estacion}
      style={vars}
      aria-label={children ? estacion.nombre : undefined}
      aria-labelledby={children ? undefined : idTitulo}
    >
      {estacion.asoma && <span className={styles.asoma} aria-hidden />}
      {children ?? (
        // provisorio: el contenido entra en la tarea 3 del ADR 012
        <div className={styles.cartel}>
          <span className={styles.cinta} aria-hidden />
          <h2 id={idTitulo} className={styles.titulo}>
            {estacion.nombre}
          </h2>
        </div>
      )}
    </section>
  );
}
