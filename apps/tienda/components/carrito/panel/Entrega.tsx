'use client';

import { useId, useState } from 'react';
import { formatearPrecio } from '@/lib/catalogo/decir';
import { aPesos, costoElegido, type Retiro } from '@/lib/envio/cuentas';
import styles from './Entrega.module.css';

// Cómo lo recibe: en su casa o en una sucursal, y en cuál (ADR 021, sección 4). Lo monta
// Envio.tsx con cada cotización nueva, así que la elección empieza de cero con ella.
// TODO(ruta): lo elegido todavía no viaja a ningún lado; lo va a usar el checkout.

type Modo = 'domicilio' | 'retiro';

/** TODO(dato): inventado — las frases. */
const frases = {
  direccion: 'La dirección te la pedimos al comprar: el precio depende sólo del código postal.',
  adherido: 'Comercio adherido a Andreani',
};

export default function Entrega({ domicilio, retiros, subtotal }: { domicilio: number | null; retiros: Retiro[]; subtotal: number }) {
  const [modo, setModo] = useState<Modo>(domicilio === null ? 'retiro' : 'domicilio');
  const [sucursal, setSucursal] = useState<string | null>(null);
  const id = useId();

  const costo = costoElegido({ domicilio, retiros }, modo, sucursal);
  // Elegida una, la lista se cierra: el pie no puede tapar lo que lleva.
  const elegida = retiros.find((r) => r.id === sucursal);
  const masBarato = Math.min(...retiros.map((r) => r.costo));
  const precio = (centavos: number) => formatearPrecio(aPesos(centavos));

  return (
    <div className={styles.entrega}>
      <fieldset className={styles.modos}>
        <legend className={styles.leyenda}>¿Cómo lo recibís?</legend>
        {domicilio !== null && (
          <label className={styles.opcion}>
            <input type="radio" name={`${id}-modo`} checked={modo === 'domicilio'} onChange={() => setModo('domicilio')} />
            <span>En tu casa</span>
            <strong>{precio(domicilio)}</strong>
          </label>
        )}
        {retiros.length > 0 && (
          <label className={styles.opcion}>
            <input type="radio" name={`${id}-modo`} checked={modo === 'retiro'} onChange={() => setModo('retiro')} />
            <span>Lo retirás en Andreani</span>
            <strong>
              {retiros.some((r) => r.costo !== masBarato) && 'desde '}
              {precio(masBarato)}
            </strong>
          </label>
        )}
      </fieldset>

      {modo === 'domicilio' && <p className={styles.nota}>{frases.direccion}</p>}
      {modo === 'retiro' && elegida && (
        <div className={styles.elegida}>
          <p>
            <b>{elegida.nombre}</b>
            {elegida.adherido && <small>{frases.adherido}</small>}
            <small>{elegida.direccion}</small>
            <small>{elegida.horario}</small>
          </p>
          {/* La lista que tenía el foco se fue: que no se pierda. */}
          <button autoFocus type="button" className={styles.cambiar} onClick={() => setSucursal(null)}>
            Cambiar
          </button>
        </div>
      )}
      {modo === 'retiro' && !elegida && (
        <fieldset className={styles.sucursales}>
          <legend className={styles.leyenda}>Elegí dónde, del más cercano al más lejano</legend>
          <div className={styles.lista}>
            {retiros.map((r) => (
              <button key={r.id} type="button" className={`${styles.opcion} ${styles.sucursal}`} onClick={() => setSucursal(r.id)}>
                <span>
                  <b>{r.nombre}</b>
                  {r.adherido && <small>{frases.adherido}</small>}
                  <small>{r.direccion}</small>
                  <small>{r.horario}</small>
                </span>
                <strong>{precio(r.costo)}</strong>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {costo !== null && (
        <p className={styles.total} aria-live="polite">
          <span>Con envío</span>
          <strong>{formatearPrecio(subtotal + aPesos(costo))}</strong>
        </p>
      )}
    </div>
  );
}
