import { coleccionDe, productosDe } from '@/lib/catalogo-simulado';
import CajaSerie from './CajaSerie';
import CardProducto from './CardProducto';
import Carteles from './Carteles';
import Estante from './Estante';
import TicketDrop from './TicketDrop';
import UltimoEstante from './UltimoEstante';
import { estantes } from './datos';

// La tienda: los carteles (pegados arriba mientras dura este bloque), la caja cerrada,
// los estantes y, al final, el que está vacío.
export default function Tienda() {
  return (
    <div>
      <Carteles />
      <CajaSerie />

      {estantes.map((def) => {
        const col = coleccionDe(def.id);
        const piezas = productosDe(def.id);
        return (
          <Estante
            key={def.id}
            ancla={def.ancla}
            titulo={col.nombre}
            bajada={def.bajada ?? col.bajada}
            banda={def.banda}
            lado={def.lado}
            cantidad={piezas.length}
          >
            {piezas.map((p) => (
              <li key={p.id}>
                {def.forma === 'tickets' ? <TicketDrop producto={p} /> : <CardProducto producto={p} />}
              </li>
            ))}
          </Estante>
        );
      })}

      <UltimoEstante />
    </div>
  );
}
