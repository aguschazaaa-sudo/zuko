import { mordidaRecorte } from '@/marca';
import styles from './Mordisco.module.css';

// Un mordisco: la forma de la mordida de la marca pintada del color de lo que hay
// detrás, sobre el borde de una card. La regla vieja decía "mordida sólo en el botón de
// agregar"; Agus pidió una card mordida el 2026-12-11 (ADR 016, enmienda): vive en la
// secreta y en nada más que lo que se abre a mordiscos.
export default function Mordisco({
  fondo,
  lado,
  arriba,
  giro = 0,
  talle = 96,
}: {
  /** El color de lo que hay detrás de la card. */
  fondo: string;
  /** El centro del mordisco, en % del ancho y del alto de la card. */
  lado: number;
  arriba: number;
  giro?: number;
  talle?: number;
}) {
  const url = `url(${mordidaRecorte.src})`;
  return (
    <span
      className={styles.lugar}
      style={{ left: `${lado}%`, top: `${arriba}%`, width: talle, rotate: `${giro}deg` }}
      aria-hidden
    >
      <span className={styles.mordisco} style={{ background: fondo, WebkitMaskImage: url, maskImage: url }} />
    </span>
  );
}
