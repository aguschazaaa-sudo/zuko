'use client';

import { createContext, useContext } from 'react';
import type { Almacen, EstadoCarrito } from '@/lib/carrito/almacen';
import type { LineaVista, Resumen } from '@/lib/carrito/cuentas';
import type { Vendible } from '@/lib/deposito-simulado';

// Cómo se usa el carrito desde una pieza (ADR 017). Lo pone CarritoProvider, en /tienda.
export type LineaCarrito = LineaVista<Vendible>;

export type ValorCarrito = Resumen<Vendible> &
  Pick<EstadoCarrito, 'ultimo' | 'sacada'> &
  Pick<Almacen, 'agregar' | 'restar' | 'sacar' | 'deshacer'> & {
    buscar: (id: string) => Vendible | undefined;
    cantidadDe: (id: string) => number;
    entraOtra: (id: string) => boolean;
  };

export const ContextoCarrito = createContext<ValorCarrito | null>(null);

export function useCarrito(): ValorCarrito {
  const carrito = useContext(ContextoCarrito);
  if (!carrito) throw new Error('Falta <CarritoProvider> más arriba.');
  return carrito;
}
