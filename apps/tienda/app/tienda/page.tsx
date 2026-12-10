import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Marca from '@/components/compartido/Marca';
import { puertaTienda } from '@/components/compartido/textos';
import { animados, poseSegun } from '@/marca';
import styles from './page.module.css';

// /tienda: base naranja provisoria (2026-12-10); la tienda se explora después.
// Se llega desde "Ver la tienda" de la home, que decanta la pantalla hacia el
// naranja antes de navegar (compartido/EnlaceQueDecanta), y desde la etiqueta del
// taller (/a-pedido). Zúko sentado = espera (marca/zuko.ts).
export const metadata: Metadata = {
  title: 'Tienda · Zuco',
  description: puertaTienda.linea,
};

export default function PaginaTienda() {
  return (
    <main className={styles.base}>
      <Marca color="marron" comoTitulo={false} className={styles.marca} />
      <Image
        src={animados.naranja[poseSegun.espera]}
        alt="Zúko, el castor de Zuco, sentado esperando"
        className={styles.zuko}
        sizes="(max-width: 760px) 40vw, 260px"
        loading="eager"
      />
      <h1 className={styles.titulo}>Estamos armando la tienda.</h1>
      <div className={styles.llegaVolver}>
        <Link href="/" className={styles.volver}>
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
