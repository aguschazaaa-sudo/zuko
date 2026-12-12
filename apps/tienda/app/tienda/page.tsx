import type { Metadata } from 'next';
import AnclasSuaves from '@/components/tienda/AnclasSuaves';
import Llegada from '@/components/tienda/Llegada';
import Tienda from '@/components/tienda/Tienda';
import { puertaTienda } from '@/components/compartido/textos';
import styles from './page.module.css';

// /tienda: estantes por colección (ADR 016 y su enmienda), con un catálogo SIMULADO
// (lib/catalogo-simulado.ts). Se llega desde "Ver la tienda" de la home (decanta en
// naranja antes de navegar) y desde el taller (/a-pedido).
//
// Trabajo del visitante: comprar. Secciones y recurso del castor de cada una:
// - Llegada (amarillo): la vidriera, con Zúko que saluda (bienvenida); huella en "Abrí la caja".
// - Carteles (cuelgan de la tabla, pegados arriba): la navegación; sin recurso.
// - La caja cerrada (naranja): la card mordida de la secreta.
// - Estantes (franjas de color plano): la cola (deslizá) al extremo de cada tabla.
// - De series (teal oscuro): tickets de drop, con su fecha.
// - El último estante (teal, A pedido): vacío; Zúko sentado espera, y el pie de página.
// Todavía no hay carrito: "Agregar" lo dice (components/tienda/BotonMordida).
export const metadata: Metadata = {
  title: 'Tienda · Zuco',
  description: puertaTienda.linea,
};

export default function PaginaTienda() {
  return (
    <AnclasSuaves className={styles.pagina}>
      <Llegada />
      <Tienda />
    </AnclasSuaves>
  );
}
