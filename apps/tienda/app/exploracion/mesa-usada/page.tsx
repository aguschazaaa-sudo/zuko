import HeroMesa from '@/components/taller/HeroMesa';

// La mesa del taller con rastros de uso (cortes, grafito, soporte, filamento),
// para compararla con /a-pedido (Agus, 2026-12-10); sólo en next dev
export default function PaginaMesaUsada() {
  return (
    <main>
      <HeroMesa conRastros />
    </main>
  );
}
