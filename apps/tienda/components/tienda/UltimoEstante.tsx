import Image from 'next/image';
import Link from 'next/link';
import BotonHuella from '@/components/compartido/BotonHuella';
import Marca from '@/components/compartido/Marca';
import { puertaPedido } from '@/components/compartido/textos';
import { animados, poseSegun } from '@/marca';
import styles from './UltimoEstante.module.css';

// El final de /tienda: un estante más, pero vacío. Los lugares están marcados con el
// contorno punteado de "Pedido a medida" y Zúko, sentado (= espera), los cuida. Si
// llegaste hasta acá y no encontraste la tuya, el paso que sigue es pedirla: por eso va
// en teal, el color de A pedido. Debajo de la tabla, lo mínimo de un pie de página.
//
// Reemplaza la card "¿No te decidiste? Que elija la caja": aparecía a seis secciones de
// la caja, después de los drops, y repetía una compra fuera de contexto (Agus, 2026-12-11).
// Sin Zúko asomado, que está roto (marca/LEEME).

// TODO(dato): inventado.
const lugares = ['tu gato', 'tu auto', 'tu personaje'];

export default function UltimoEstante() {
  return (
    <footer className={styles.final}>
      <div className={styles.contenido}>
        <div className={styles.texto}>
          {/* TODO(dato): inventado. */}
          <h2 className={styles.titulo}>
            <span>Este estante está vacío.</span> <span>Es para la tuya.</span>
          </h2>
          <p className={styles.linea}>{puertaPedido.linea}</p>
          <BotonHuella href={puertaPedido.href} tono="teal">
            {puertaPedido.accion}
          </BotonHuella>
        </div>

        <div className={styles.lugares}>
          {lugares.map((l) => (
            <span key={l} className={styles.lugar} aria-hidden>
              {l}
            </span>
          ))}
          <Image
            src={animados.naranja[poseSegun.espera]}
            alt="Zúko, sentado en el estante vacío, espera"
            className={styles.zuko}
            sizes="(max-width: 760px) 40vw, 240px"
          />
        </div>
      </div>

      <div className={styles.tabla} />

      <div className={styles.pie}>
        <Marca color="marron" comoTitulo={false} />
        <nav aria-label="Salir de la tienda" className={styles.enlaces}>
          <a href="#arriba">Volver arriba</a>
          <Link href="/">Inicio</Link>
          <Link href={puertaPedido.href}>A pedido</Link>
        </nav>
      </div>
    </footer>
  );
}
