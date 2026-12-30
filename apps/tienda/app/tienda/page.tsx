import type { Metadata } from 'next';
import { Suspense } from 'react';
import CarritoProvider from '@/components/carrito/CarritoProvider';
import AnclasSuaves from '@/components/tienda/AnclasSuaves';
import Llegada from '@/components/tienda/Llegada';
import Tienda from '@/components/tienda/Tienda';
import { puertaTienda } from '@/components/compartido/textos';
import { leerCatalogo } from '@/lib/server/catalogo';
import PanelConEnvio from './PanelConEnvio';
import styles from './page.module.css';

// /tienda: estantes por colección (ADR 016 y su enmienda), con el catálogo de Firestore
// (ADR 022), leído en el servidor. Se llega desde "Ver la tienda" de la home (decanta en
// naranja antes de navegar) y desde el taller (/a-pedido).
//
// Trabajo del visitante: comprar. Secciones y recurso del castor de cada una:
// - Llegada (amarillo): la vidriera, con Zúko que saluda (bienvenida); huella en "Abrí la caja".
// - Carteles (cuelgan de la tabla, pegados arriba): la navegación; sin recurso.
// - La caja cerrada (naranja): la card mordida de la secreta.
// - Estantes (franjas de color plano): la cola (deslizá) al extremo de cada tabla.
// - De series (teal oscuro): hasta que haya preventa con fecha, cards como las demás.
// - El último estante (teal, A pedido): vacío; Zúko sentado espera, y el pie de página.
// - El carrito (ADR 017): un panel al costado, que abre Zúko desde el botón flotante. Guarda
//   lo elegido en el navegador y cotiza el envío a domicilio (ADR 021); todavía no hay pago,
//   y el panel lo dice.
export const metadata: Metadata = {
  title: 'Tienda · Zuco',
  description: puertaTienda.linea,
};

// El catálogo se lee cuando entra la visita (la caché dura menos de 5 minutos: ver
// lib/server/catalogo.ts), así que la página lo espera adentro de un <Suspense>.
export default function PaginaTienda() {
  return (
    <Suspense fallback={<div className={styles.esperando} aria-busy="true" />}>
      <TiendaConCatalogo />
    </Suspense>
  );
}

async function TiendaConCatalogo() {
  const catalogo = await leerCatalogo();
  return (
    <CarritoProvider vendibles={catalogo.vendibles}>
      <AnclasSuaves className={styles.pagina}>
        <Llegada catalogo={catalogo} />
        <Tienda catalogo={catalogo} />
      </AnclasSuaves>
      <PanelConEnvio />
    </CarritoProvider>
  );
}
