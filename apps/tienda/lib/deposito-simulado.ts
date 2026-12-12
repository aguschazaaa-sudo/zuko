/**
 * El depósito SIMULADO (ADR 017): qué se puede comprar y cuánto hay, sacado del catálogo
 * simulado. Nada de esto es un dato. Cuando haya catálogo real (ADR 011) se borra, y el
 * carrito recibe lo mismo de ahí: quien lo usa es CarritoProvider, y sólo pide buscar por id.
 */
import type { Existencia } from './carrito/cuentas';
import { coleccionDe, idCajaSerie1, productos, type ColorPose, type Disponibilidad, type Producto } from './catalogo-simulado';

/** Algo que se puede agregar: una pieza suelta o una caja cerrada. */
export type Vendible = {
  id: string;
  nombre: string;
  /** ARS, sin centavos, como el catálogo simulado. */
  precio: number;
  foto: Producto['foto'];
  color: ColorPose;
  /** La línea chica debajo del nombre. */
  detalle: string;
  existencia: Existencia;
};

function existenciaInicial(d: Disponibilidad): Existencia | null {
  switch (d.tipo) {
    case 'stock':
      return { tipo: 'se-repone', impresas: d.quedan };
    case 'a-pedido':
      return { tipo: 'se-repone', impresas: 0 };
    case 'limitada':
      return { tipo: 'tirada', quedan: d.quedan };
    case 'drop':
      return null; // antes del drop no se vende
  }
}

function inventario(): Map<string, Vendible> {
  const todo = new Map<string, Vendible>();
  const serie = coleccionDe('zuko-serie-1');
  todo.set(idCajaSerie1, {
    id: idCajaSerie1,
    nombre: `Caja ${serie.nombre}`,
    precio: serie.caja!.precio,
    foto: productos[0].foto,
    color: 'amarillo',
    detalle: 'Cerrada: no sabés cuál te toca',
    existencia: { tipo: 'se-repone', impresas: 12 }, // TODO(dato): inventado.
  });
  for (const p of productos) {
    // La Serie 1 se vende sólo en caja cerrada (ADR 016, enmienda).
    const existencia = p.coleccion === 'zuko-serie-1' ? null : existenciaInicial(p.disponibilidad);
    if (!existencia) continue;
    const { id, nombre, precio, foto, color } = p;
    todo.set(id, { id, nombre, precio, foto, color, detalle: `${p.medida} · ${p.material}`, existencia });
  }
  return todo;
}

const deposito = inventario();

/** Lo que se puede comprar, con cuánto hay. undefined: eso no se vende. */
export const buscarVendible = (id: string): Vendible | undefined => deposito.get(id);
