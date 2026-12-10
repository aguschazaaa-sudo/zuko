import styles from './Sala.module.css';

// Las candilejas: una fila de lamparitas al borde del escenario. Cuántas, fijo
// (sin azar: el servidor y el cliente tienen que dibujar lo mismo).
const LAMPARITAS = Array.from({ length: 15 }, (_, i) => i);

/**
 * La sala de F3: el telón de fondo, la luz cálida que sube con el scroll, el piso
 * del escenario y las candilejas. Todo decorativo (aria-hidden): la figura, su haz
 * de luz y su pedestal están en FiguraEnEscena, porque se mueven con la cámara.
 * Los colores salen de la paleta: teal hacia teal oscuro, amarillo y crema.
 */
export default function Sala() {
  return (
    <div className={styles.sala} aria-hidden>
      <div className={styles.fondo} />
      {/* Al bajar se apagan las luces de la sala y queda sólo el haz (lo anima la cámara). */}
      <div className={styles.penumbra} data-penumbra />
      <div className={styles.piso} data-piso>
        <div className={styles.borde} />
      </div>
      <div className={styles.candilejas} data-candilejas>
        {LAMPARITAS.map((i) => (
          <span key={i} className={styles.lamparita} style={{ '--i': i } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}
