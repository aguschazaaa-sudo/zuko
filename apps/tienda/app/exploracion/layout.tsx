import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

// Laboratorio (2026-12-10): sólo existe en `next dev`. En producción toda ruta
// bajo /exploracion da 404 y no viaja a la tienda. Hoy guarda el juguete (base
// de un futuro footer) y el taller experimental (tres propuestas para /tienda: ADR 016,
// enmienda). Cada uno se borra cuando Agus decide su lugar.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutExploracion({ children }: LayoutProps<'/exploracion'>) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
