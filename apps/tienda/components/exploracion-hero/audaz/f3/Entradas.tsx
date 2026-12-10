import Image from 'next/image';
import Link from 'next/link';
import { huella } from '@/marca';
import { puertaPedido, puertaTienda } from '../../paginas/compartido/textos';
import styles from './Entradas.module.css';

/**
 * Las dos acciones de F3, como dos entradas de cine: un talón con una huella
 * (avanzar) separado por un troquel, y el texto del botón. Son enlaces de verdad,
 * de 60 px de alto. Al hover o al foco se levantan y se hamacan en loop, como la
 * entrada que uno tiene en la mano en la fila.
 * TODO(ruta): /tienda y /a-pedido todavía no existen (las rutas salen de textos.ts).
 */
export default function Entradas({ className }: { className?: string }) {
  return (
    <div className={[styles.entradas, className ?? ''].join(' ')}>
      <Entrada href={puertaTienda.href} tono="tienda">
        {puertaTienda.accion}
      </Entrada>
      <Entrada href={puertaPedido.href} tono="pedido">
        {puertaPedido.accion}
      </Entrada>
    </div>
  );
}

function Entrada({ href, tono, children }: { href: string; tono: 'tienda' | 'pedido'; children: React.ReactNode }) {
  return (
    <Link href={href} className={`${styles.entrada} ${styles[tono]}`}>
      <span className={styles.talon} aria-hidden>
        <Image src={huella.tinta} alt="" className={styles.huella} />
      </span>
      <span className={styles.texto}>{children}</span>
    </Link>
  );
}
