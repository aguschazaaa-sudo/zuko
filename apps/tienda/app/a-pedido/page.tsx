import type { Metadata } from 'next';
import Recorrido from '@/components/recorrido/Recorrido';
import { puertaPedido } from '@/components/compartido/textos';

// /a-pedido: el recorrido del taller (ADR 012). Se llega desde "Pedir un diseño"
// de la home, que decanta la pantalla hacia el teal antes de navegar
// (compartido/EnlaceQueDecanta); el recorrido arranca de ese mismo teal.
// El h1 es el título de la ficha ("Diseño a pedido"), en la llegada; el
// formulario de pedido todavía no existe: TODO(ruta) en
// components/taller/HojaBoceto.tsx.
export const metadata: Metadata = {
  title: 'Diseño a pedido · Zuco',
  description: puertaPedido.linea,
};

export default function PaginaAPedido() {
  return (
    <main>
      <Recorrido />
    </main>
  );
}
