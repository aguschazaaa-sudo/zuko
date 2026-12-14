import type { CSSProperties } from 'react';
import Image from 'next/image';
import { vistas } from '@/marca';
import Objeto from '@/components/taller/Objeto';
import { idDelTitulo } from '../Estacion';
import Etiquetita from './Etiquetita';
import Hoja from './Hoja';
import MesaQueSalta from './MesaQueSalta';
import { BichoArticulado, Engranaje, Llavero, Maceta, Organizador } from './Impresos';
import { juntar } from './clases';
import comun from './comun.module.css';
import styles from './QueSeImprime.module.css';
import v from './QueSeImprimeVertical.module.css';

const ID = 'que-se-imprime';

// Cada cosa impresa: su lugar en la grilla, su dibujo y cómo apoya en la mesa.
// TODO(dato): inventado — qué ejemplos se muestran (llavero, maceta, repuesto,
// organizador, bicho articulado) y sus nombres.
// `area`: la clase de su lugar, en la grilla de la compu y en la fila de vertical.
const cosas = [
  { area: 'llavero', nombre: 'Llavero', dibujo: <Llavero />, giro: 12, etiqueta: -5 },
  { area: 'maceta', nombre: 'Maceta', dibujo: <Maceta />, giro: -6, etiqueta: 4 },
  { area: 'engranaje', nombre: 'Repuesto', dibujo: <Engranaje />, giro: 18, etiqueta: -3 },
  { area: 'organizador', nombre: 'Organizador', dibujo: <Organizador />, giro: -3, etiqueta: 5 },
  { area: 'bicho', nombre: 'Bicho articulado', dibujo: <BichoArticulado />, giro: 8, etiqueta: -4 },
] as const;

/** Las clases de la compu y las de vertical (QueSeImprimeVertical), juntas. */
const de = juntar(styles, v);

/**
 * Estación 2 del recorrido (ADR 012): qué se puede imprimir. La hoja con el
 * título y, sobre la mesa, seis cosas impresas con su etiquetita: una figura
 * (una vista 3D de `@/marca`, sobre su papelito: el fondo de la vista no es de
 * la paleta y sobre blanco cálido no se nota) y cinco dibujadas (Impresos).
 * Recursos del castor: ninguno propio (las huellas del camino pasan por debajo).
 */
export default function QueSeImprime() {
  return (
    <MesaQueSalta className={de('mesa')}>
      <Hoja className={de('titulo')}>
        <h2 id={idDelTitulo(ID)} className={comun.titulo}>
          ¿Qué se puede imprimir?
        </h2>
        {/* La impresora es una Bambu Lab P1S (dato); "casi cualquier cosa" es su límite real. */}
        <p className={comun.texto}>Casi cualquier cosa que entre en la impresora. Por ejemplo:</p>
      </Hoja>

      {/* `--i`: el turno de cada cosa en el salto de "zuko" (MesaQueSalta). */}
      <div className={de('lugar', 'figura')} style={{ '--i': 0 } as CSSProperties}>
        <Objeto
          className={de('cosa', 'cuadrada')}
          alto={0.5}
          giro={-4}
          desde={['0', '-6vh', -10]}
          demora={0.1}
          sombra={<span className={styles.sombraCarta} />}
        >
          <span className={styles.carta}>
            <Image
              src={vistas.saluda['tres-cuartos']}
              alt="Una figura de Zúko saludando, impresa en 3D"
              className={styles.foto}
              sizes="(orientation: portrait) 60vw, 14vw"
              // Eager con prioridad baja: perezosa, llegaba tarde a un vuelo
              // de cámara y se veía el hueco en blanco.
              loading="eager"
              fetchPriority="low"
            />
          </span>
        </Objeto>
        <Etiquetita className={de('etiqueta')} giro={3}>
          Figura
        </Etiquetita>
      </div>

      {cosas.map((cosa, i) => (
        <div key={cosa.nombre} className={de('lugar', cosa.area)} style={{ '--i': i + 1 } as CSSProperties}>
          <Objeto className={de('cosa')} alto={0.4} giro={cosa.giro} desde={['0', '-6vh', cosa.giro * 2]} demora={0.15 + i * 0.08}>
            {cosa.dibujo}
          </Objeto>
          <Etiquetita className={de('etiqueta')} giro={cosa.etiqueta}>
            {cosa.nombre}
          </Etiquetita>
        </div>
      ))}
    </MesaQueSalta>
  );
}
