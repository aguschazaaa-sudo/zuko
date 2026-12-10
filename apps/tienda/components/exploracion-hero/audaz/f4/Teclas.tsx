import Link from 'next/link';
import { puertaPedido, puertaTienda } from '../../paginas/compartido/textos';
import styles from './Teclas.module.css';

/**
 * Las dos acciones de F4, como teclas de juguete apoyadas en el escritorio. Se ven
 * desde el primer cuadro, sin jugar. Cuando el rastro de huellas se completa
 * (`llamando`), la tecla de la tienda se menea para que la toquen.
 * TODO(ruta): /tienda y /a-pedido todavía no existen (las rutas salen de textos.ts).
 */
export default function Teclas({ llamando, className }: { llamando: boolean; className?: string }) {
  return (
    <div className={[styles.teclas, className ?? ''].join(' ')}>
      <Link href={puertaTienda.href} className={`${styles.tecla} ${styles.tienda} ${llamando ? styles.llama : ''}`}>
        {puertaTienda.accion}
      </Link>
      <Link href={puertaPedido.href} className={`${styles.tecla} ${styles.pedido}`}>
        {puertaPedido.accion}
      </Link>
    </div>
  );
}
