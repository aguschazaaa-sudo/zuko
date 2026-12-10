import Recorrido from '@/components/recorrido/Recorrido';

// El recorrido del taller (ADR 012) mientras se arma: la mesa usada como
// llegada y la cámara que baja por la mesa. Pasa a /a-pedido en la tarea 5;
// sólo en next dev
export default function PaginaRecorrido() {
  return (
    <main>
      <Recorrido />
    </main>
  );
}
