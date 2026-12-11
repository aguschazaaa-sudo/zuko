import Image from 'next/image';
import { huella, poseSegun, stickers } from '@/marca';
import { puertaPedido } from '@/components/compartido/textos';
import { idDelTitulo } from '../Estacion';
import EtiquetaTienda from './EtiquetaTienda';
import Hoja from './Hoja';
import comun from './comun.module.css';
import styles from './PediTuDiseno.module.css';

const ID = 'pedi-tu-diseno';

// Lo que pide el formulario (dato): qué querés, referencias, tamaño y presupuesto.
const campos = ['Qué querés', 'Referencias', 'Tamaño', 'Presupuesto'];

/**
 * Estación 6 del recorrido (ADR 012), el cierre: la página termina acá, en la
 * acción del visitante.
 * - La hoja de pedido, grande: el título, la línea de A PEDIDO (de Agus), lo que
 *   te vamos a preguntar y la pastilla "Pedir un diseño" con la huella.
 *   TODO(ruta): formulario de pedido. Como en la llegada (HojaBoceto), la
 *   pastilla todavía no navega, así que no es un botón ni promete nada: cuando
 *   exista el formulario, pasa a ser el enlace y vuelve su hover.
 * - De segunda, la etiqueta "Ver la tienda", que sí lleva a /tienda.
 * - Zúko contento al lado (contento = recomienda, `poseSegun`): el recurso
 *   grande, anclado al borde de la hoja (el derecho en la compu; en el
 *   celular, el de abajo). En sticker (PNG), no animado: no anima fuera de
 *   pantalla (ADR 012, costo). La huella de la pastilla, el chico.
 * Todo va en un div (`pedido`) que en la compu no tiene caja (display:
 * contents) y en el celular es la caja de la hoja: así Zúko cuelga de su borde
 * de abajo, mida lo que mida la hoja.
 */
export default function PediTuDiseno() {
  return (
    <>
      <div className={styles.pedido}>
        <Hoja className={styles.hoja} cinta="esquinas">
          <h2 id={idDelTitulo(ID)} className={comun.titulo}>
            Pedí tu diseño
          </h2>
          <p className={comun.texto}>{puertaPedido.linea}</p>
          <ul className={styles.campos} aria-label="Lo que te vamos a preguntar">
            {campos.map((campo) => (
              <li key={campo} className={styles.campo}>
                {campo}
              </li>
            ))}
          </ul>
          <span className={styles.pastilla}>
            {puertaPedido.accion}
            <Image src={huella.naranja} alt="" aria-hidden className={styles.huella} />
          </span>
          {/* TODO(dato): inventado — que la respuesta llega por WhatsApp o mail. */}
          <p className={comun.chico}>Te respondemos por WhatsApp o mail.</p>
        </Hoja>

        <div className={styles.zuko}>
          <span className={styles.sombraZuko} aria-hidden />
          <Image
            src={stickers.color[poseSegun.recomienda]}
            alt="Zúko, el castor de Zuco, contento al lado de la hoja de pedido"
            className={styles.zukoImg}
            sizes="(orientation: portrait) 40vw, 22vw"
            // Eager con prioridad baja: perezosa, llegaba tarde a un vuelo de
            // cámara y se veía el hueco en blanco.
            loading="eager"
            fetchPriority="low"
          />
        </div>
      </div>

      <EtiquetaTienda className={styles.etiqueta} />
    </>
  );
}
