/**
 * Del documento `productos/{id}` de Firestore a lo que dibuja la tienda (ADR 022).
 * Puro: no lee Firestore ni importa @/marca (la foto se resuelve con lo que le pasen),
 * así se testea con `node --test`.
 *
 * Un documento que no cumple el contrato, o que la tienda no sabe mostrar, se saltea y
 * queda anotado en `problemas`: una tienda con un producto de menos es mejor que una
 * tienda caída. Uno apagado se saltea sin anotar: está así a propósito.
 */
import type { StaticImageData } from 'next/image';
import { producto as esquemaProducto, type Producto as ProductoGuardado } from '../contratos/index.ts';
import type { Existencia } from '../carrito/cuentas.ts';
import { colorDe, esElegido, esIdColeccion, esNuevo } from './presentacion.ts';
import type { Caja, Catalogo, Disponibilidad, Foto, IdColeccion, Producto, Vendible } from './tipos.ts';

/** Un documento tal como llega de Firestore, sin validar. */
export type DocumentoCrudo = { id: string; data: unknown };

/** Traduce el texto de una foto guardada. null: la tienda no sabe mostrarla. */
export type ResolverFoto = (texto: string) => { foto: Foto; otras?: StaticImageData[] } | null;

/** `marca:vistas/{pose}/{angulo}`: un render propio, que vive en @/marca (productos-prueba.ts del backend). */
const CLAVE_MARCA = /^marca:vistas\/([a-z-]+)\/([a-z-]+)$/;

export function leerClaveMarca(texto: string): { pose: string; angulo: string } | null {
  const m = CLAVE_MARCA.exec(texto);
  return m ? { pose: m[1], angulo: m[2] } : null;
}

/** Sin stock y no limitada: se imprime a pedido. Limitada: lo que queda, y no vuelve. */
export function disponibilidadDe(limitada: boolean, stock: number): Disponibilidad {
  if (limitada) return { tipo: 'limitada', quedan: stock };
  return stock > 0 ? { tipo: 'stock', quedan: stock } : { tipo: 'a-pedido' };
}

function existenciaDe(limitada: boolean, stock: number): Existencia {
  return limitada ? { tipo: 'tirada', quedan: stock } : { tipo: 'se-repone', impresas: stock };
}

/** "1 cada 12 cajas", con la chance en porcentaje (8,32 → 12). */
export function decirChance(chance: number): string {
  const cada = Math.max(1, Math.round(100 / chance));
  return cada === 1 ? 'casi siempre' : `1 cada ${cada} cajas`;
}

/** La primera variante prendida, por id (siempre la misma). */
function varianteDe(p: ProductoGuardado) {
  const ids = Object.keys(p.variantes).sort((a, b) => a.localeCompare(b));
  for (const id of ids) {
    const v = p.variantes[id];
    if (v.activa) return { id, ...v };
  }
  return null;
}

export function traducir(docs: readonly DocumentoCrudo[], resolverFoto: ResolverFoto): { catalogo: Catalogo; problemas: string[] } {
  const problemas: string[] = [];
  const productos: Producto[] = [];
  const vendibles: Vendible[] = [];
  let caja: Caja | null = null;

  for (const doc of docs) {
    const analisis = esquemaProducto.safeParse(doc.data);
    if (!analisis.success) {
      problemas.push(`productos/${doc.id}: no cumple el contrato (${analisis.error.issues[0]?.message ?? 'sin detalle'})`);
      continue;
    }
    const p = analisis.data;
    if (!p.activo) continue;

    const variante = varianteDe(p);
    if (!variante) continue; // todas apagadas: no hay nada para vender

    if (p.coleccion === undefined || !esIdColeccion(p.coleccion)) {
      problemas.push(`productos/${doc.id} (${p.slug}): la tienda no tiene la colección "${p.coleccion ?? ''}"`);
      continue;
    }
    const coleccion: IdColeccion = p.coleccion;

    const portada = p.fotos[0] === undefined ? null : resolverFoto(p.fotos[0]);
    if (!portada) {
      problemas.push(`productos/${doc.id} (${p.slug}): no tiene una foto que la tienda sepa mostrar`);
      continue;
    }

    const precio = variante.precio / 100;
    const medida = variante.atributos.tamano ?? '';

    if (p.tipo === 'caja') {
      if (caja) {
        problemas.push(`productos/${doc.id} (${p.slug}): hay más de una caja; la tienda muestra sólo la primera`);
        continue;
      }
      const secreta = p.versiones.find((v) => v.secreta);
      const poses: Producto[] = [];
      for (const v of p.versiones) {
        if (v.secreta) continue;
        const foto = (v.foto === undefined ? null : resolverFoto(v.foto)) ?? portada;
        poses.push({
          id: `${p.slug}-${v.id}`,
          nombre: v.nombre,
          coleccion,
          precio,
          foto: foto.foto,
          otras: foto.otras,
          color: colorDe(v.id),
          disponibilidad: disponibilidadDe(p.limitada, variante.stock),
          medida,
        });
      }
      caja = {
        id: p.slug,
        coleccion,
        nombre: p.nombre,
        precio,
        versiones: poses.length,
        chanceSecreta: secreta ? decirChance(secreta.chance) : null,
        poses,
      };
      vendibles.push({
        id: p.slug,
        productoId: doc.id,
        varianteId: variante.id,
        nombre: `Caja ${p.nombre}`,
        precio,
        foto: portada.foto,
        color: 'amarillo',
        detalle: 'Cerrada: no sabés cuál te toca',
        existencia: existenciaDe(p.limitada, variante.stock),
      });
      continue;
    }

    const pieza: Producto = {
      id: p.slug,
      nombre: p.nombre,
      coleccion,
      precio,
      foto: portada.foto,
      otras: portada.otras,
      color: colorDe(p.slug),
      disponibilidad: disponibilidadDe(p.limitada, variante.stock),
      medida,
      nota: p.descripcion,
      elegido: esElegido(p.slug),
      nuevo: esNuevo(p.slug),
    };
    productos.push(pieza);
    vendibles.push({
      id: p.slug,
      productoId: doc.id,
      varianteId: variante.id,
      nombre: p.nombre,
      precio,
      foto: portada.foto,
      color: pieza.color,
      detalle: medida,
      existencia: existenciaDe(p.limitada, variante.stock),
    });
  }

  return { catalogo: { productos, caja, vendibles }, problemas };
}
