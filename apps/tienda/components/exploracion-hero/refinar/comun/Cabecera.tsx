import Image from 'next/image';
import { logo } from '@/marca';
import styles from './Cabecera.module.css';

/**
 * Arriba del hero: sólo el logo. A este tamaño (≈ 150 px) el naranja sobre crema
 * no alcanza (2,5:1), así que va el marrón (LEEME: "en chico, naranja o crema sobre
 * marrón"; marrón sobre crema, teal o amarillo se lee). Sin navegación: los íconos
 * están en prueba y las rutas todavía no existen.
 */
export default function Cabecera({ className }: { className?: string }) {
  return (
    <header className={`${styles.cabecera} ${className ?? ''}`}>
      <Image src={logo.horizontal.marron} alt="Zuco" className={styles.logo} loading="eager" />
    </header>
  );
}
