'use client';

import Image from 'next/image';
import { useId, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { saluda3dTransparente, vistas, type PoseFigura } from '@/marca';
import styles from './CajaDePractica.module.css';

// Propuesta 1: una caja de mentira, para practicar. La tapa se abre a mordiscos, y cada
// uno queda donde tocaste (con el teclado, en un lugar al azar). Debajo está lo que te
// tocó, con la misma chance que la caja de verdad. No se compra nada: es el gancho.
type Premio = PoseFigura | 'secreta';
type Mordida = { x: number; y: number; giro: number };

const poses: PoseFigura[] = ['saluda', 'contento', 'se-rie', 'sentado'];
const nombres: Record<Premio, string> = {
  saluda: 'Zúko saluda',
  contento: 'Zúko contento',
  'se-rie': 'Zúko se ríe',
  sentado: 'Zúko sentado',
  secreta: '¡La secreta!',
};
const alcanzan = 7;

// TODO(dato): inventado — 1 cada 12, como lib/catalogo-simulado.ts.
const sortear = (): Premio => (Math.random() < 1 / 12 ? 'secreta' : poses[Math.floor(Math.random() * poses.length)]);

export default function CajaDePractica() {
  const mascara = useId();
  const [premio, setPremio] = useState<Premio | null>(null);
  const [mordidas, setMordidas] = useState<Mordida[]>([]);
  const [abiertas, setAbiertas] = useState(0);
  const tapa = useRef<HTMLButtonElement>(null);
  const botonOtra = useRef<HTMLButtonElement>(null);
  const abierta = mordidas.length >= alcanzan;

  function morder(e: MouseEvent<HTMLButtonElement>) {
    if (abierta) return;
    const r = e.currentTarget.getBoundingClientRect();
    const conTeclado = e.detail === 0;
    const x = conTeclado ? 40 + Math.random() * 220 : ((e.clientX - r.left) / r.width) * 300;
    const y = conTeclado ? 40 + Math.random() * 220 : ((e.clientY - r.top) / r.height) * 300;
    // El sorteo se hace en el primer mordisco, nunca al dibujar.
    if (!premio) setPremio(sortear());
    const nuevas = [...mordidas, { x, y, giro: Math.random() * 360 }];
    flushSync(() => setMordidas(nuevas));
    if (nuevas.length < alcanzan) return;
    // La tapa se va: el foco pasa a lo único que se puede hacer ahora.
    setAbiertas((n) => n + 1);
    botonOtra.current?.focus({ preventScroll: true });
  }

  const faltan = alcanzan - mordidas.length;

  function otra() {
    flushSync(() => {
      setMordidas([]);
      setPremio(null);
    });
    tapa.current?.focus({ preventScroll: true });
  }

  return (
    <div className={styles.practica}>
      <div className={styles.caja}>
        {premio && (
          <div className={styles.adentro}>
            {premio === 'secreta' ? (
              <span
                className={styles.silueta}
                style={{
                  WebkitMaskImage: `url(${saluda3dTransparente.src})`,
                  maskImage: `url(${saluda3dTransparente.src})`,
                }}
              />
            ) : (
              <Image src={vistas[premio].frente} alt="" className={styles.figura} sizes="300px" />
            )}
          </div>
        )}
        <button
          ref={tapa}
          type="button"
          className={abierta ? `${styles.tapa} ${styles.comida}` : styles.tapa}
          onClick={morder}
          disabled={abierta}
          aria-label={`Morder la tapa. Van ${mordidas.length} de ${alcanzan}`}
        >
          <svg viewBox="0 0 300 300" aria-hidden>
            <mask id={mascara}>
              <rect width="300" height="300" fill="white" />
              {mordidas.map((m, i) => (
                // Los tres círculos de la mordida del logo (marca/iconos/mordida-recorte.svg).
                <g key={i} transform={`translate(${m.x} ${m.y}) rotate(${m.giro})`} fill="black">
                  <g className={styles.diente}>
                    <circle cx="12" cy="20" r="32" />
                    <circle cx="-22" cy="-8" r="30" />
                    <circle cx="16" cy="-18" r="36" />
                  </g>
                </g>
              ))}
            </mask>
            <g mask={`url(#${mascara})`}>
              <rect width="300" height="300" rx="26" className={styles.carton} />
              <text x="150" y="146" textAnchor="middle" className={styles.letra}>
                Mordeme
              </text>
              <text x="150" y="178" textAnchor="middle" className={styles.chica}>
                tocá donde quieras
              </text>
            </g>
          </svg>
        </button>
      </div>

      <div>
        <p className={styles.salio} aria-live="polite">
          {abierta && premio ? `Te tocó ${nombres[premio]}` : mordidas.length ? faltan === 1 ? 'Falta 1 mordisco' : `Faltan ${faltan} mordiscos` : 'Todavía está cerrada'}
        </p>
        <p className={styles.nota}>
          {abierta && premio === 'secreta'
            ? 'Una cada doce. Guardate la suerte para una de verdad.'
            : 'Es de práctica: no se compra ni se gana nada.'}
          {abiertas > 0 && ` Abriste ${abiertas}.`}
        </p>
        {abierta && (
          <button ref={botonOtra} type="button" className={styles.otra} onClick={otra}>
            Abrir otra
          </button>
        )}
      </div>
    </div>
  );
}
