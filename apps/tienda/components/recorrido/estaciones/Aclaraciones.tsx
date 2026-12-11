import { idDelTitulo } from '../Estacion';
import Hoja from './Hoja';
import Plano from './Plano';
import { juntar } from './clases';
import comun from './comun.module.css';
import styles from './Aclaraciones.module.css';
import v from './AclaracionesVertical.module.css';

const ID = 'aclaraciones';

/** Las clases de la compu y las de vertical (AclaracionesVertical), juntas. */
const de = juntar(styles, v);

// Los materiales. Que no se limitan al PLA es un dato; cuáles ofrecen, no.
// TODO(dato): inventado — PLA, PETG, TPU y ASA, y para qué sirve cada uno.
const materiales = [
  ['PLA', 'rígido, para casi todo.'],
  ['PETG', 'aguanta mejor el sol y el agua.'],
  ['TPU', 'flexible, como goma.'],
  ['ASA', 'para piezas que viven afuera.'],
] as const;

/**
 * Estación 5 del recorrido (ADR 012): aclaraciones, como un plano técnico. En el
 * medio, el plano de una figura (Plano) con su cota; alrededor, cuatro notas en
 * papel con su línea guía hacia la figura: tamaño, materiales, colores y plazos.
 * En el celular las cuatro son una sola hoja de especificaciones, debajo del
 * plano (Aclaraciones.module.css).
 * Recursos del castor: ninguno (la figura del plano es la mascota de quien pide).
 */
export default function Aclaraciones() {
  return (
    <>
      <Hoja className={de('titulo')}>
        <h2 id={idDelTitulo(ID)} className={comun.titulo}>
          Aclaraciones
        </h2>
      </Hoja>

      <Plano className={de('plano')} />

      <div className={de('notas')}>
        <Hoja className={de('nota', 'izquierda', 'tamano')}>
          <h3 className={comun.subtitulo}>Tamaño</h3>
          {/* TODO(dato): inventado — de 3 a 20 cm, y lo más grande en partes. */}
          <p className={comun.texto}>De 3 a 20 cm de alto. Más grande, en partes.</p>
        </Hoja>

        <Hoja className={de('nota', 'izquierda', 'materiales')}>
          <h3 className={comun.subtitulo}>Materiales</h3>
          <ul className={de('lista')}>
            {materiales.map(([nombre, para]) => (
              <li key={nombre} className={comun.texto}>
                <b>{nombre}:</b> {para}
              </li>
            ))}
          </ul>
        </Hoja>

        <Hoja className={de('nota', 'derecha', 'colores')}>
          <h3 className={comun.subtitulo}>Colores</h3>
          {/* TODO(dato): inventado — un color por pieza; varios, a consultar. */}
          <p className={comun.texto}>Un color por pieza. ¿Querés varios? Consultanos.</p>
        </Hoja>

        <Hoja className={de('nota', 'derecha', 'plazos')}>
          <h3 className={comun.subtitulo}>Plazos</h3>
          {/* TODO(dato): inventado — unos días para diseñar; de horas a un par de días para imprimir. */}
          <p className={comun.texto}>Diseñar lleva unos días. Imprimir, de horas a un par de días.</p>
        </Hoja>
      </div>
    </>
  );
}
