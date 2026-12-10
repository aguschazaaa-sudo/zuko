import type { Metadata } from 'next';
import HeroMesa from '@/components/taller/HeroMesa';
import { puertaPedido } from '@/components/compartido/textos';

// /a-pedido: el taller. Se llega desde "Pedir un diseño" de la home, que decanta
// la pantalla hacia el teal antes de navegar (compartido/EnlaceQueDecanta).
// El h1 es el título de la ficha ("Diseño a pedido"); el formulario de pedido
// todavía no existe: TODO(ruta) en components/taller/HojaBoceto.tsx.
export const metadata: Metadata = {
  title: 'Diseño a pedido · Zuco',
  description: puertaPedido.linea,
};

export default function PaginaAPedido() {
  return (
    <main>
      <HeroMesa />
    </main>
  );
}
