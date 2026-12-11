import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

// Laboratorio (2026-12-10): sólo existe en `next dev`. En producción toda ruta
// bajo /exploracion da 404 y no viaja a la tienda. Hoy sólo guarda el juguete
// (base de un futuro footer); se borra cuando el juguete tenga su lugar. (La
// exploración de la tienda del 2026-12-11 pasó por acá y ya se borró: ADR 016.)
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutExploracion({ children }: LayoutProps<'/exploracion'>) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
