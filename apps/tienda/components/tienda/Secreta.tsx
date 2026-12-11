'use client';

import Image from 'next/image';
import { useState } from 'react';
import { dientes, saluda3dTransparente } from '@/marca';
import styles from './Secreta.module.css';

// La secreta de la caja cerrada: un lugar reservado con la silueta, los dientes
// (= sorpresa) anclados a su borde y su chance. La abre CajaSerie.
//
// La silueta es una máscara CSS sobre un render propio (`saluda3dTransparente`,
// el único con fondo transparente): con `filter: brightness(0)` saldría negro
// puro, que no está en la paleta; con la máscara se pinta de tinta. Como es la
// silueta de "saluda", es un placeholder: TODO(dato) la silueta de la secreta real.
//
// Easter egg: tocarla. Cada toque la sacude; a partir del tercero Zúko contesta
// (por aria-live también), y desde el quinto los dientes castañetean.
const respuestas: Record<number, string> = {
  // TODO(dato): inventado — todas.
  3: 'No se ve. Para eso es secreta.',
  5: 'Insistís, ¿eh?',
  7: 'Pista: a Zúko también le da curiosidad.',
  10: 'La única forma de verla es abrir una caja.',
};

export default function Secreta({ chance }: { chance: string }) {
  // `toques` cuenta todos; el ciclo de respuestas vuelve a empezar cada 10.
  const [toques, setToques] = useState(0);
  const [respuesta, setRespuesta] = useState('');
  const ciclo = toques === 0 ? 0 : ((toques - 1) % 10) + 1;

  function tocar() {
    const n = toques + 1;
    setToques(n);
    const vuelta = ((n - 1) % 10) + 1;
    // Al volver a empezar el ciclo, la respuesta vieja se borra.
    setRespuesta(respuestas[vuelta] ?? (vuelta < 3 ? '' : respuesta));
  }

  return (
    <>
      <button
        type="button"
        className={styles.secreta}
        onClick={tocar}
        aria-label={`La secreta: sale ${chance}. No se ve hasta abrir la caja.`}
      >
        <Image
          src={dientes.par}
          alt=""
          aria-hidden
          className={`${styles.dientes} ${ciclo >= 5 ? styles.castanetean : ''}`}
        />
        <span
          key={toques}
          className={`${styles.silueta} ${toques > 0 ? styles.sacude : ''}`}
          style={{
            WebkitMaskImage: `url(${saluda3dTransparente.src})`,
            maskImage: `url(${saluda3dTransparente.src})`,
          }}
          aria-hidden
        />
        <span className={styles.nombre}>La secreta</span>
        <span className={styles.chance}>{chance}</span>
      </button>
      <p className={styles.respuesta} aria-live="polite">
        {respuesta}
      </p>
    </>
  );
}
