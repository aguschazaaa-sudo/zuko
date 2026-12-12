import styles from './Tirada.module.css';

/** "Quedan 7 de 30" dibujado: una marquita por pieza de la tirada; las que quedan, llenas. */
export default function Tirada({ de, quedan }: { de: number; quedan: number }) {
  const vendidas = de - quedan;
  return (
    <div className={styles.tirada} role="img" aria-label={quedan === 0 ? `Se vendieron las ${de}` : `Quedan ${quedan} de ${de}`}>
      {Array.from({ length: de }, (_, i) => (
        <span key={i} className={i < vendidas ? styles.vendida : styles.queda} />
      ))}
    </div>
  );
}
