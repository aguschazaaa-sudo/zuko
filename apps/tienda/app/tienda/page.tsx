import type { Metadata } from 'next';
import Cierre from '@/components/tienda/Cierre';
import Llegada from '@/components/tienda/Llegada';
import Tienda from '@/components/tienda/Tienda';
import { puertaTienda } from '@/components/compartido/textos';
import styles from './page.module.css';

// /tienda: estantes por colección (ADR 016). Agus la eligió el 2026-12-11 entre
// tres variantes exploradas con un catálogo SIMULADO (lib/catalogo-simulado.ts):
// es el punto de partida, no la versión final. Se llega desde "Ver la tienda" de la
// home (decanta en naranja antes de navegar) y desde el taller (/a-pedido).
//
// Trabajo del visitante: comprar. Secciones y recurso del castor de cada una:
// - Llegada (amarillo): Zúko saluda (bienvenida) sobre la tabla; huella en "Abrí la caja".
// - Filtros (crema, pegados arriba): sin recurso; el vacío, Zúko sentado (espera).
// - La caja cerrada (naranja): dientes (sorpresa) anclados a la secreta.
// - Estantes (franjas de color plano): la cola (deslizá) al extremo de cada tabla.
// - De series (teal oscuro): tickets de drop, con su fecha.
// - Cierre (crema): Zúko contento (recomienda) y el botón de agregar la caja.
// Todavía no hay carrito: "Agregar" lo dice (components/tienda/BotonMordida).
export const metadata: Metadata = {
  title: 'Tienda · Zuco',
  description: puertaTienda.linea,
};

export default function PaginaTienda() {
  return (
    <main className={styles.pagina}>
      <Llegada />
      <Tienda />
      <Cierre />
    </main>
  );
}
