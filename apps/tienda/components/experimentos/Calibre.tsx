'use client';

import { useState } from 'react';
import Foto from '@/components/tienda/Foto';
import { fondo, formatearPrecio, productos } from '@/lib/catalogo-simulado';
import styles from './Calibre.module.css';

// Propuesta 2: elegir por tamaño, con el calibre del taller. Corrés la mordaza y entre
// las dos puntas queda la pieza más grande que entra, a escala. Contesta lo que una foto
// no puede ("¿y esto qué tamaño tiene?") y sirve para buscar "algo para este hueco".

// "22 cm de punta a cola" → 22. La Serie 1 no está: se vende en caja cerrada.
const piezas = productos
  .filter((p) => p.coleccion !== 'zuko-serie-1')
  .map((p) => ({ ...p, cm: parseFloat(p.medida) }))
  .sort((a, b) => a.cm - b.cm);
const menor = piezas[0].cm;
const mayor = piezas[piezas.length - 1].cm;
/** Lo que mide la regla entera. */
const regla = 24;

export default function Calibre() {
  const [abertura, setAbertura] = useState(11);
  const entran = piezas.filter((p) => p.cm <= abertura);
  const justa = entran[entran.length - 1];
  const pct = (cm: number) => `${(cm / regla) * 100}%`;

  return (
    <div className={styles.calibre}>
      <div className={styles.banco}>
        <span className={styles.fija} aria-hidden />
        <div className={styles.pieza} style={{ width: pct(justa.cm), background: fondo(justa.color) }}>
          <Foto key={justa.id} src={justa.foto} alt={justa.nombre} className={styles.foto} sizes="600px" />
        </div>
        <span className={styles.movil} style={{ left: pct(abertura) }} aria-hidden>
          <span className={styles.lectura}>{abertura} cm</span>
        </span>
      </div>

      <div className={styles.regla}>
        <div className={styles.marcas} aria-hidden>
          {Array.from({ length: regla / 2 + 1 }, (_, i) => (
            <span key={i} style={{ left: pct(i * 2) }}>
              {i * 2}
            </span>
          ))}
        </div>
        {/* El control va de 0 a 24 para que el pulgar caiga justo bajo la mordaza; el
            valor se frena en lo que miden las piezas. */}
        <input
          type="range"
          className={styles.control}
          min={0}
          max={regla}
          step={1}
          value={abertura}
          onChange={(e) => setAbertura(Math.min(mayor, Math.max(menor, Number(e.target.value))))}
          aria-label="Abertura del calibre"
          aria-valuetext={`${abertura} centímetros`}
        />
      </div>

      <p className={styles.dice} aria-live="polite">
        <strong>{justa.nombre}</strong>
        <span>
          {justa.medida}, {formatearPrecio(justa.precio)}.{' '}
          {entran.length === 1 ? 'Es la única que entra.' : `En ese hueco entran ${entran.length} de ${piezas.length}.`}
        </span>
      </p>
    </div>
  );
}
