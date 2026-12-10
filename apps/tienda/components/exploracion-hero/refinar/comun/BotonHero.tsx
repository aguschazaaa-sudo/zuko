import Link from 'next/link';
import styles from './BotonHero.module.css';

type Props = {
  /** Ruta a la que lleva. Las de la tienda todavía no existen: quien lo usa marca TODO(ruta). */
  href: string;
  children: string;
  /**
   * principal: naranja con texto tinta a 20 px bold (texto grande, 4,20:1; zuco-excepciones).
   * oscuro: tinta con texto crema (para fondos amarillos, donde el naranja no se despega).
   * secundario: sin relleno, contorno tinta fino.
   */
  variante?: 'principal' | 'oscuro' | 'secundario';
};

/**
 * Botón de acción del hero. No es el de agregar al carrito: sin mordida.
 * Al hover (y al foco con teclado) sube con rebote; mientras sigue encima, la
 * flecha empuja hacia adelante en loop.
 */
export default function BotonHero({ href, children, variante = 'principal' }: Props) {
  return (
    <Link href={href} className={`${styles.boton} ${styles[variante]}`}>
      <span>{children}</span>
      <span className={styles.flecha} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
