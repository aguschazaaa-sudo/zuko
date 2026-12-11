import Boceto from '@/components/taller/Boceto';
import { idDelTitulo } from '../Estacion';
import Archivo from './Archivo';
import Hoja from './Hoja';
import { juntar } from './clases';
import comun from './comun.module.css';
import styles from './ExisteODisena.module.css';
import v from './ExisteODisenaVertical.module.css';

const ID = 'existe-o-se-disena';

/** Las clases de la compu y las de vertical (ExisteODisenaVertical), juntas. */
const de = juntar(styles, v);

/**
 * Estación 3 del recorrido (ADR 012): ¿ya existe o hay que diseñarlo? Dos
 * caminos, uno de cada lado, y las huellas que llegan se abren en dos (el
 * rastro extra está en camino.ts). Que imprimen cosas ya diseñadas (archivos de
 * internet) y que diseñan a pedido es un dato; el resto, abajo, está marcado.
 * - "Ya existe": una hoja impresa con un link y un archivo (sin logos).
 * - "Lo diseñamos": una hoja con el boceto del taller (Boceto).
 * Recursos del castor: ninguno propio; las huellas del camino son las del mundo.
 */
export default function ExisteODisena() {
  return (
    <>
      <Hoja className={de('titulo')}>
        <h2 id={idDelTitulo(ID)} className={comun.titulo}>
          ¿Ya existe o hay que diseñarlo?
        </h2>
      </Hoja>

      <Hoja className={de('camino', 'existe')} cinta="esquinas">
        <h3 className={comun.subtitulo}>Ya existe</h3>
        {/* TODO(dato): inventado — los tres sitios nombrados. */}
        <p className={comun.texto}>
          Si lo encontraste en Printables, MakerWorld o Thingiverse, mandanos el link y lo imprimimos.
        </p>
        {/* El link y el archivo son un ejemplo dibujado: no se cliquean. */}
        {/* TODO(dato): inventado — el link y el nombre del archivo de ejemplo. */}
        <div className={styles.ejemplo} aria-hidden>
          <span className={de('link')}>makerworld.com/…/maceta-hexagonal</span>
          <Archivo className={de('archivo')} />
          <span className={de('nombreArchivo')}>maceta-hexagonal.3mf</span>
        </div>
        {/* TODO(dato): inventado — que se imprime sólo si la licencia del archivo lo permite. */}
        <p className={`${comun.chico} ${styles.pie}`}>Si su licencia lo permite.</p>
      </Hoja>

      <Hoja className={de('camino', 'disena')} cinta="esquinas">
        <h3 className={comun.subtitulo}>Lo diseñamos</h3>
        {/* TODO(dato): inventado — "de un dibujo, unas fotos o una idea" (el formulario pide referencias). */}
        <p className={comun.texto}>Si no existe, lo diseñamos con vos: de un dibujo, unas fotos o una idea.</p>
        <div className={styles.dibujo}>
          <Boceto className={styles.boceto} />
        </div>
      </Hoja>
    </>
  );
}
