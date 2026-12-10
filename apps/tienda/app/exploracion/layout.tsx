import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

// Laboratorio de la exploración del hero (2026-12-10): sólo existe en `next dev`.
// En producción toda ruta bajo /exploracion da 404, así no viaja a la tienda
// aunque el front se publique desde esta rama. Se borra cuando Agus elija el hero.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutExploracion({ children }: LayoutProps<'/exploracion'>) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
