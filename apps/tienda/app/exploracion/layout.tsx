import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

// Laboratorio (2026-12-10): sólo existe en `next dev`. En producción toda ruta
// bajo /exploracion da 404 y no viaja a la tienda. Hoy guarda el juguete (base
// de un futuro footer), la mesa usada del taller (variante de /a-pedido) y el
// recorrido del taller (ADR 012, pasa a /a-pedido en su tarea 5); se borra
// cuando los tres tengan su lugar.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutExploracion({ children }: LayoutProps<'/exploracion'>) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
