'use client';

import { useState } from 'react';
import { saluda3dTransparente } from '@/marca';
import Mordisco from './Mordisco';
import styles from './Secreta.module.css';

// La secreta de la caja cerrada: una card mordida con la silueta adentro y su chance.
// Antes llevaba los dientes en una esquina y no se entendían (Agus, 2026-12-11): ahora
// se ve lo que los dientes hacen. La abre CajaSerie.
//
// La silueta es una máscara CSS sobre un render propio (`saluda3dTransparente`, el
// único con fondo transparente). Como es la silueta de "saluda", es un placeholder:
// TODO(dato) la silueta de la secreta real.
//
// Easter egg: cada toque le da otro mordisco a la card. A partir del tercero contesta
// (por aria-live también); al décimo no queda casi nada, y al siguiente vuelve entera.
const respuestas: Record<number, string> = {
  // TODO(dato): inventado — todas.
  3: 'No se ve. Para eso es secreta.',
  5: 'Insistís, ¿eh?',
  7: 'Pista: a Zúko también le da curiosidad.',
  10: 'Te la comiste toda. Y la secreta, ni noticias.',
};

const ciclo = 10;

// El primero está siempre; los demás aparecen de a uno por toque.
const mordiscos = [
  { lado: 95, arriba: 5, giro: 0, talle: 112 },
  { lado: 4, arriba: 88, giro: 180, talle: 92 },
  { lado: 100, arriba: 58, giro: 50, talle: 90 },
  { lado: 2, arriba: 30, giro: -110, talle: 96 },
  { lado: 88, arriba: 99, giro: 95, talle: 110 },
  { lado: 40, arriba: 0, giro: -40, talle: 100 },
  { lado: 2, arriba: 60, giro: -150, talle: 104 },
  { lado: 98, arriba: 34, giro: 30, talle: 100 },
  { lado: 46, arriba: 100, giro: 140, talle: 112 },
  { lado: 8, arriba: 4, giro: -80, talle: 130 },
  { lado: 74, arriba: 72, giro: 60, talle: 130 },
];

export default function Secreta({ chance, fondo }: { chance: string; fondo: string }) {
  const [toques, setToques] = useState(0);
  const [respuesta, setRespuesta] = useState('');

  function tocar() {
    const n = (toques + 1) % (ciclo + 1);
    setToques(n);
    setRespuesta(respuestas[n] ?? (n < 3 ? '' : respuesta));
  }

  return (
    <>
      <button
        type="button"
        className={styles.secreta}
        onClick={tocar}
        aria-label={`La secreta: sale ${chance}. No se ve hasta abrir la caja.`}
      >
        {/* Dos capas: ésta se sacude con cada toque, la de adentro espía con el mouse. */}
        <span key={toques} className={toques > 0 ? `${styles.marco} ${styles.sacude}` : styles.marco} aria-hidden>
          <span
            className={styles.silueta}
            style={{
              WebkitMaskImage: `url(${saluda3dTransparente.src})`,
              maskImage: `url(${saluda3dTransparente.src})`,
            }}
          />
        </span>
        <span className={styles.nombre}>La secreta</span>
        <span className={styles.chance}>{chance}</span>
        {mordiscos.slice(0, toques + 1).map((m) => (
          <Mordisco key={`${m.lado}-${m.arriba}`} fondo={fondo} {...m} />
        ))}
      </button>
      <p className={styles.respuesta} aria-live="polite">
        {respuesta}
      </p>
    </>
  );
}
