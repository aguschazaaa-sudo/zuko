'use client';

import Panel from '@/components/carrito/panel/Panel';
import type { Cotizar } from '@/lib/envio/cuentas';

// Le da al panel con qué cotizar el envío (ADR 021). Vive en app/ porque el panel no toca
// Firebase (regla `ui-sin-datos`). El SDK se baja recién cuando alguien pide un precio.
const cotizar: Cotizar = async (cp, lineas) => {
  const envio = await import('@/lib/envio/cotizar');
  return envio.cotizar(cp, lineas);
};

export default function PanelConEnvio() {
  return <Panel cotizar={cotizar} />;
}
