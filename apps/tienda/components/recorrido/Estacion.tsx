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
 * Una estación del recorrido (ADR 012 y 013): una caja ubicada en el mundo en
 * su (x, y), del tamaño de su `lugar` (una pantalla en la compu; varias en
 * vertical) y girada alrededor de su centro, así se lee derecha cuando la
 * cámara llega. La ubicación sale de camino.ts por variables CSS (los dos
 * formatos), así no depende de JS.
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
  const { apaisada: a, vertical: v } = estacion.plano;
  const vars = {
    '--e-x': a.lugar.x,
    '--e-y': a.lugar.y,
    '--e-ancho': a.lugar.ancho,
    '--e-alto': a.lugar.alto,
    '--e-giro': `${a.lugar.giro}deg`,
    '--v-x': v.lugar.x,
    '--v-y': v.lugar.y,
    '--v-ancho': v.lugar.ancho,
    '--v-alto': v.lugar.alto,
    '--v-giro': `${v.lugar.giro}deg`,
    zIndex: estaciones.length - orden,
    ...(a.asoma && { '--ax': a.asoma.x, '--ay': a.asoma.y, '--ag': `${a.asoma.giro}deg` }),
    ...(v.asoma && { '--axv': v.asoma.x, '--ayv': v.asoma.y, '--agv': `${v.asoma.giro}deg` }),
  } as CSSProperties;

  return (
    <section
      ref={ref}
      className={className ? `${styles.estacion} ${className}` : styles.estacion}
      style={vars}
      aria-label={orden === 0 ? estacion.nombre : undefined}
      aria-labelledby={orden === 0 ? undefined : idDelTitulo(estacion.id)}
    >
      {(a.asoma || v.asoma) && (
        <div className={styles.asoma} aria-hidden>
          {asoma}
        </div>
      )}
      {children}
    </section>
  );
}
