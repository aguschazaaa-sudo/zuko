import Image from 'next/image';
import { rastroHuellas } from '@/marca';
import { idDelTitulo } from '../Estacion';
import Hoja from './Hoja';
import ZEscondida from './ZEscondida';
import { juntar } from './clases';
import comun from './comun.module.css';
import styles from './ComoPedir.module.css';
import v from './ComoPedirVertical.module.css';

const ID = 'como-pedir';

/** Las clases de la compu y las de vertical (ComoPedirVertical), juntas. */
const de = juntar(styles, v);

// Los cuatro pasos. Es un dato qué pide el formulario (qué querés, referencias,
// tamaño y presupuesto); lo demás está marcado.
const pasos = [
  'Contanos qué querés, con referencias, el tamaño y tu presupuesto.',
  // TODO(dato): inventado — que la respuesta trae un boceto y un precio.
  // TODO(dato): inventado — que la respuesta es por WhatsApp o mail.
  'Te respondemos por WhatsApp o mail con un boceto y un precio.',
  // TODO(dato): inventado — que hay una aprobación antes de imprimir.
  'Lo aprobás y lo imprimimos.',
  // TODO(dato): inventado — que los encargos se envían por Andreani, Correo Argentino o a convenir en la zona.
  'Te llega por Andreani o Correo Argentino, o lo coordinamos si sos de la zona.',
];

/**
 * Estación 4 del recorrido (ADR 012): cómo pedir. Cuatro pasos, cada uno escrito
 * en una tira de cinta de papel pegada en la mesa, en zigzag. De una tira a la
 * otra van huellas (huella = avanzar): el rastro de `@/marca`, el recurso
 * mediano de la estación, anclado a cada tira. Es una lista ordenada de verdad.
 */
export default function ComoPedir() {
  return (
    <>
      <Hoja className={de('titulo')}>
        <h2 id={idDelTitulo(ID)} className={comun.titulo}>
          Cómo pedir
        </h2>
      </Hoja>

      <ol className={de('pasos')}>
        {pasos.map((texto, i) => (
          <li key={texto} className={de('paso')}>
            <span className={de('numero')} aria-hidden>
              {i + 1}
            </span>
            <p className={comun.texto}>{texto}</p>
            {i < pasos.length - 1 && <Image src={rastroHuellas} alt="" aria-hidden className={de('huellas')} />}
          </li>
        ))}
      </ol>

      {/* Easter egg (tarea 4): la Z escondida, en un rincón libre. */}
      <ZEscondida className={de('z')} />
    </>
  );
}
