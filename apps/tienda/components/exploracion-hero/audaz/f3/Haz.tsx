import styles from './Haz.module.css';

// Motas de polvo en la luz: [izquierda %, arriba %, tamaño px, segundos, demora s].
// Fijas (sin azar): el servidor y el cliente tienen que dibujar lo mismo.
const MOTAS: [number, number, number, number, number][] = [
  [44, 22, 3, 9, 0],
  [52, 35, 2, 11, -3],
  [38, 48, 4, 13, -6],
  [60, 52, 3, 10, -2],
  [47, 63, 2, 12, -8],
  [34, 70, 3, 9, -4],
  [66, 72, 2, 14, -10],
  [55, 80, 4, 11, -5],
  [42, 86, 2, 10, -1],
  [62, 40, 2, 12, -7],
  [50, 15, 3, 13, -9],
  [30, 82, 2, 11, -2],
];

/**
 * El haz del proyector que cae sobre la figura, con polvo flotando adentro.
 * `data-haz` lo abre el scroll (HeroCine) y `data-seguidor` sigue al mouse como
 * un cañón de seguimiento. Decorativo: aria-hidden.
 */
export default function Haz() {
  return (
    <div className={styles.haz} data-haz aria-hidden>
      <div className={styles.seguidor} data-seguidor>
        <div className={styles.cono} />
        {MOTAS.map(([x, y, tam, t, d], i) => (
          <span
            key={i}
            className={styles.mota}
            style={
              {
                left: `${x}%`,
                top: `${y}%`,
                width: tam,
                height: tam,
                '--t': `${t}s`,
                '--d': `${d}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className={styles.charco} />
    </div>
  );
}
