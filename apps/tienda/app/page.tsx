import Image from "next/image";
import { animados, logo, poseSegun } from "@/marca";
import styles from "./page.module.css";

// Página provisoria del esqueleto (ADR 008): el hero lo diseña Agus.
// Zúko sentado = espera (marca/zuko.ts), que es lo que dice esta página.
export default function Home() {
  return (
    <main className={styles.principal}>
      <h1 className={styles.titulo}>
        <Image src={logo.horizontal.naranja} alt="Zuco" className={styles.logo} preload />
      </h1>
      <Image
        src={animados.naranja[poseSegun.espera]}
        alt="Zúko, el castor de Zuco, sentado esperando"
        className={styles.zuko}
      />
      <p className={styles.texto}>Estamos armando la tienda.</p>
    </main>
  );
}
