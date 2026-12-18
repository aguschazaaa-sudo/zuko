'use client';

import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { crearAlmacen } from '@/lib/carrito/almacen';
import { entraOtra, resumir } from '@/lib/carrito/cuentas';
import type { Vendible } from '@/lib/catalogo/tipos';
import { ContextoCarrito, type ValorCarrito } from './contexto';

// El carrito para toda la pantalla (ADR 017): junta lo que la persona eligió (almacen) con
// lo que hay (lo que se vende, leído de Firestore: ADR 022) y reparte el resultado. Lo
// monta app/tienda/page.tsx, que le pasa `vendibles` ya leídos en el servidor.
export default function CarritoProvider({ vendibles, children }: { vendibles: Vendible[]; children: ReactNode }) {
  const buscarVendible = useMemo(() => {
    const porId = new Map(vendibles.map((v) => [v.id, v]));
    return (id: string) => porId.get(id);
  }, [vendibles]);
  // El almacén se crea una vez, con lo que se vendía al abrir la página.
  const [almacen] = useState(() => crearAlmacen((id) => buscarVendible(id)?.existencia));
  const estado = useSyncExternalStore(almacen.suscribir, almacen.foto, almacen.fotoServidor);

  const valor = useMemo<ValorCarrito>(() => {
    const resumen = resumir(estado.carrito, buscarVendible);
    const cantidadDe = (id: string) => resumen.lineas.find((l) => l.id === id)?.cantidad ?? 0;
    return {
      ...resumen,
      ultimo: estado.ultimo,
      // Su lugar entre lo que se ve: lo que el catálogo no conoce no se dibuja.
      sacada: estado.sacada && {
        ...estado.sacada,
        indice: estado.carrito.slice(0, estado.sacada.indice).filter((l) => buscarVendible(l.id)).length,
      },
      agregar: almacen.agregar,
      restar: almacen.restar,
      sacar: almacen.sacar,
      deshacer: almacen.deshacer,
      buscar: buscarVendible,
      cantidadDe,
      entraOtra: (id) => {
        const v = buscarVendible(id);
        return v ? entraOtra(cantidadDe(id), v.existencia) : false;
      },
    };
  }, [estado, almacen, buscarVendible]);

  return <ContextoCarrito.Provider value={valor}>{children}</ContextoCarrito.Provider>;
}
