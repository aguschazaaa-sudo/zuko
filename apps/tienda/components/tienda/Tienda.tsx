import { coleccionDe } from '@/lib/catalogo/presentacion';
import type { Catalogo } from '@/lib/catalogo/tipos';
import CajaSerie from './CajaSerie';
import CardProducto from './CardProducto';
import Carteles from './Carteles';
import Estante from './Estante';
import TicketDrop from './TicketDrop';
import UltimoEstante from './UltimoEstante';
import { estantes, productosDe } from './datos';

// La tienda: los carteles (pegados arriba mientras dura este bloque), la caja cerrada,
// los estantes y, al final, el que está vacío.
export default function Tienda({ catalogo }: { catalogo: Catalogo }) {
  return (
    <div>
      <Carteles />
      {catalogo.caja && <CajaSerie caja={catalogo.caja} />}

      {estantes.map((def) => {
        const col = coleccionDe(def.id);
        const piezas = productosDe(catalogo, def.id);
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
                {/* Un drop (con fecha) va como ticket. Hoy ningún producto lo trae: el backend
                    todavía no guarda la fecha de la preventa (ADR 022). */}
                {p.disponibilidad.tipo === 'drop' ? <TicketDrop producto={p} /> : <CardProducto producto={p} />}
              </li>
            ))}
          </Estante>
        );
      })}

      <UltimoEstante />
    </div>
  );
}
