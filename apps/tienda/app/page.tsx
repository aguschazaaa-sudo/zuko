import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.principal}>
      <h1 className={styles.titulo}>Zuco</h1>
      <p className={styles.texto}>Estamos armando la tienda.</p>
    </main>
  );
}
