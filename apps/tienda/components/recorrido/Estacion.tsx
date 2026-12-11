import type { CSSProperties, ReactNode, Ref } from 'react';
import { estaciones, type Estacion as DatosEstacion } from './camino';
import styles from './Estacion.module.css';

/** El id del h2 de una estación: la sección se nombra con su título. */
export const idDelTitulo = (id: string) => `estacion-${id}`;

type Props = {
  estacion: DatosEstacion;
  /** Su lugar en el camino (0 es la llegada): las primeras quedan encima. */
  orden: number;
  className?: string;
  ref?: Ref<HTMLElement>;
  /** Lo que va escrito en la hoja que asoma hacia la anterior (estaciones/Asomes). */
  asoma?: ReactNode;
  /** Lo que hay en la estación (estaciones/, o la llegada). */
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
 * hay más (R2, sin flecha). Es un papel de la estación (`asoma`), decorado: lo
 * que dice, la estación lo dice con texto real. Las primeras se apilan encima de
 * las que siguen: la hoja que asoma pasa por debajo de lo que hay en la anterior.
 *
 * La llegada se nombra con `nombre` (su título es el h1 de la Ficha); las demás,
 * con su h2 (`idDelTitulo`).
 */
export default function Estacion({ estacion, orden, className, ref, asoma, children }: Props) {
  const { compu, celu } = estacion.camara;
  const vars = {
    '--x': compu.x,
    '--y': compu.y,
    '--giro': `${compu.giro}deg`,
    '--xc': celu.x,
    '--yc': celu.y,
    '--giroc': `${celu.giro}deg`,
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

  return (
    <section
      ref={ref}
      className={className ? `${styles.estacion} ${className}` : styles.estacion}
      style={vars}
      aria-label={orden === 0 ? estacion.nombre : undefined}
      aria-labelledby={orden === 0 ? undefined : idDelTitulo(estacion.id)}
    >
      {estacion.asoma && (
        <div className={styles.asoma} aria-hidden>
          {asoma}
        </div>
      )}
      {children}
    </section>
  );
}
