'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type Ref } from 'react';
import { decirPiezas } from '@/lib/carrito/decir';
import { poseSegun, stickers } from '@/marca';
import { useCarrito } from '../contexto';
import { animar } from './animar';
import { useLlegada } from './useLlegada';
import styles from './BotonFlotante.module.css';

// El carrito cerrado. Las piezas vuelan hasta acá; cuando una aterriza, el botón salta, el
// globito la cuenta y al costado asoma cuál fue. Nunca abre el panel por su cuenta.
export default function BotonFlotante({
  ref,
  abierto,
  panelId,
  alAbrir,
}: {
  ref: Ref<HTMLButtonElement>;
  abierto: boolean;
  panelId: string;
  alAbrir: () => void;
}) {
  const { unidades, buscar } = useCarrito();
  const { llegada, asoma, enVuelo } = useLlegada();
  const saltarin = useRef<HTMLDivElement>(null);
  const saltada = useRef(0);
  const arriba = useRef<HTMLDivElement>(null);
  const [alLlegar, setAlLlegar] = useState(true);

  // Arriba de todo, los carteles de la tienda están justo donde va el botón: vacío espera a
  // que la persona baje, y con piezas se corre para no taparlos.
  useEffect(() => {
    if (!arriba.current) return;
    const io = new IntersectionObserver(([e]) => setAlLlegar(e.isIntersecting));
    io.observe(arriba.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!llegada.id || llegada.vez === saltada.current) return;
    saltada.current = llegada.vez;
    animar(
      saltarin.current,
      [
        { transform: 'none', easing: 'ease-out' },
        { transform: 'translateY(-16px) scale(0.94, 1.08)', easing: 'ease-in', offset: 0.35 },
        { transform: 'scale(1.12, 0.88)', easing: 'ease-out', offset: 0.7 },
        { transform: 'none' },
      ],
      { duration: 480 },
    );
  }, [llegada]);

  // La que está en el aire se cuenta al aterrizar. Al lector de pantalla, el número de verdad.
  const aLaVista = enVuelo ? unidades - 1 : unidades;
  const pose = aLaVista > 0 ? poseSegun.recomienda : poseSegun.espera;

  const guardado = abierto || (alLlegar && unidades === 0);
  const lugar = [styles.lugar, alLlegar && styles.alLlegar, guardado && styles.guardado].filter(Boolean).join(' ');

  return (
    <>
      <div ref={arriba} className={styles.arriba} aria-hidden />
      <div className={lugar} inert={guardado}>
        <span className={`${styles.etiqueta} ${asoma && !abierto ? styles.asoma : ''}`} aria-hidden>
          {/* TODO(dato): inventado — la frase. */}
          {llegada.id && `${buscar(llegada.id)?.nombre}, adentro`}
        </span>
        <div ref={saltarin}>
          <button
            ref={ref}
            type="button"
            className={styles.boton}
            onClick={alAbrir}
            aria-expanded={abierto}
            aria-controls={panelId}
            aria-label={`Tu carrito: ${unidades > 0 ? decirPiezas(unidades) : 'vacío'}`}
            data-destino-carrito
          >
            <Image key={pose} src={stickers.color[pose]} alt="" className={styles.zuko} sizes="64px" loading="eager" />
            {aLaVista > 0 && (
              <span className={styles.globito}>
                <span key={aLaVista}>{aLaVista}</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
