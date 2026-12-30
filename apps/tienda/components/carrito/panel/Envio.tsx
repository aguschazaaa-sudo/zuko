'use client';

import { useId, useState, type FormEvent } from 'react';
import { formatearPrecio } from '@/lib/catalogo/decir';
import { aPesos, claveDe, leerCp, sinAConvenir, type Cotizacion, type Cotizar, type LineaACotizar } from '@/lib/envio/cuentas';
import styles from './Envio.module.css';

// Cuánto sale el envío, antes de comprar (ADR 021). Es para mostrar: lo que se cobra lo
// vuelve a calcular el servidor. Si cambia el carrito o el código, el precio viejo se va.
// Recibe `cotizar` de afuera (app/tienda/PanelConEnvio.tsx): esta pieza no sabe de Firebase.

type Respuesta = Cotizacion | { tipo: 'fallo' };
type Pedido = { clave: string; cp: string; respuesta: Respuesta | null };

/** TODO(dato): inventado — las frases. */
const frases = {
  cpMal: 'El código postal son cuatro números, como 5000.',
  fallo: 'No pudimos calcularlo ahora. Probá de nuevo en un ratito.',
};

export default function Envio({ lineas, subtotal, cotizar }: { lineas: readonly LineaACotizar[]; subtotal: number; cotizar: Cotizar }) {
  const [escrito, setEscrito] = useState('');
  const [cpMal, setCpMal] = useState(false);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const id = useId();

  const cp = leerCp(escrito);
  // Sólo vale lo que se preguntó por ESTE carrito y ESTE código.
  const vigente = pedido && cp !== null && pedido.clave === claveDe(cp, lineas) ? pedido : null;
  const calculando = vigente !== null && vigente.respuesta === null;

  async function calcular(e: FormEvent) {
    e.preventDefault();
    if (calculando) return;
    if (cp === null) {
      setCpMal(true);
      return;
    }
    const clave = claveDe(cp, lineas);
    setPedido({ clave, cp, respuesta: null });
    let respuesta: Respuesta;
    try {
      respuesta = await cotizar(cp, lineas);
    } catch (error) {
      console.error('No se pudo cotizar el envío', error);
      respuesta = { tipo: 'fallo' };
    }
    // Si mientras tanto preguntó otra cosa, esta respuesta llegó tarde.
    setPedido((actual) => (actual?.clave === clave ? { clave, cp, respuesta } : actual));
  }

  return (
    <form className={styles.envio} onSubmit={calcular} noValidate>
      <label htmlFor={`${id}-cp`} className={styles.rotulo}>
        ¿Cuánto sale el envío?
      </label>
      <div className={styles.fila}>
        <input
          id={`${id}-cp`}
          className={styles.campo}
          value={escrito}
          onChange={(e) => {
            setEscrito(e.target.value);
            setCpMal(false);
          }}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={10}
          placeholder="Código postal"
          aria-invalid={cpMal}
          aria-describedby={`${id}-respuesta`}
        />
        <button type="submit" className={styles.boton} aria-disabled={calculando}>
          {calculando ? 'Calculando…' : 'Calcular'}
        </button>
      </div>
      <div id={`${id}-respuesta`} className={styles.respuesta} aria-live="polite">
        {cpMal && <p>{frases.cpMal}</p>}
        {vigente?.respuesta && <Resultado cp={vigente.cp} respuesta={vigente.respuesta} subtotal={subtotal} />}
      </div>
      {/* Google lo pide a cambio de no mostrar su cartel flotante. */}
      <p className={styles.aviso}>
        Protegido por reCAPTCHA: valen la{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
          privacidad
        </a>{' '}
        y los{' '}
        <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
          términos
        </a>{' '}
        de Google.
      </p>
    </form>
  );
}

function Resultado({ cp, respuesta, subtotal }: { cp: string; respuesta: Respuesta; subtotal: number }) {
  if (respuesta.tipo === 'fallo') return <p>{frases.fallo}</p>;
  if (respuesta.tipo === 'sin-precio') return <p>{sinAConvenir(respuesta.motivo)}</p>;
  const costo = aPesos(respuesta.costo);
  return (
    <dl className={styles.precios}>
      <div>
        <dt>A domicilio por Andreani, al {cp}</dt>
        <dd>{formatearPrecio(costo)}</dd>
      </div>
      <div className={styles.total}>
        <dt>Con envío</dt>
        <dd>{formatearPrecio(subtotal + costo)}</dd>
      </div>
    </dl>
  );
}
