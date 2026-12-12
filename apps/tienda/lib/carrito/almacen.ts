/**
 * Dónde vive el carrito mientras comprás: en la memoria de la página y en el navegador
 * (localStorage), así sobrevive a recargar y se ve igual en dos pestañas. Se lee con
 * useSyncExternalStore (components/carrito/CarritoProvider). Las cuentas, en cuentas.ts.
 */
import { cantidadDe, leerGuardado, mover, poner, reponer, type Carrito, type Existencia, type Linea } from './cuentas.ts';

const clave = 'zuco:carrito:1';
/** Cuánto queda a mano el "Deshacer" después de sacar algo. */
const paraDeshacer = 7000;

export type Punto = { x: number; y: number };

export type EstadoCarrito = {
  carrito: Carrito;
  /** Lo último que entró, para animarlo. `vez` cambia siempre, aunque sea la misma pieza. */
  ultimo: { id: string; vez: number; desde?: Punto } | null;
  /** Lo último que salió entero, mientras se puede deshacer. */
  sacada: { linea: Linea; indice: number; vez: number } | null;
};

const vacio: EstadoCarrito = { carrito: [], ultimo: null, sacada: null };

export function crearAlmacen(existenciaDe: (id: string) => Existencia | undefined) {
  let estado = vacio;
  let cargado = false;
  let vez = 0;
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const oyentes = new Set<() => void>();

  /** null si el navegador no deja guardar (privada, bloqueado): se compra igual, en memoria. */
  function leer(): Carrito | null {
    try {
      return leerGuardado(window.localStorage.getItem(clave));
    } catch {
      return null;
    }
  }

  function cambiar(nuevo: Partial<EstadoCarrito>) {
    estado = { ...estado, ...nuevo };
    if (nuevo.carrito) {
      try {
        window.localStorage.setItem(clave, JSON.stringify(nuevo.carrito));
      } catch {
        // ídem: queda en memoria
      }
    }
    oyentes.forEach((o) => o());
  }

  function alCambiarOtraPestana(e: StorageEvent) {
    if (e.key === clave || e.key === null) {
      estado = { ...estado, carrito: leer() ?? estado.carrito, ultimo: null, sacada: null };
      oyentes.forEach((o) => o());
    }
  }

  function sacar(id: string) {
    const indice = estado.carrito.findIndex((l) => l.id === id);
    if (indice < 0) return;
    vez += 1;
    clearTimeout(reloj);
    reloj = setTimeout(() => cambiar({ sacada: null }), paraDeshacer);
    cambiar({
      carrito: poner(estado.carrito, id, 0),
      ultimo: null,
      sacada: { linea: estado.carrito[indice], indice, vez },
    });
  }

  return {
    suscribir(oyente: () => void) {
      oyentes.add(oyente);
      if (oyentes.size === 1) {
        window.addEventListener('storage', alCambiarOtraPestana);
        // Mientras nadie miraba (la página quedó escondida) otra pestaña pudo agregar algo.
        const ahora = leer();
        if (cargado && ahora && JSON.stringify(ahora) !== JSON.stringify(estado.carrito)) {
          estado = { carrito: ahora, ultimo: null, sacada: null };
        }
      }
      return () => {
        oyentes.delete(oyente);
        if (oyentes.size === 0) window.removeEventListener('storage', alCambiarOtraPestana);
      };
    },
    foto(): EstadoCarrito {
      if (!cargado) {
        cargado = true;
        estado = { ...vacio, carrito: leer() ?? [] };
      }
      return estado;
    },
    /** En el servidor no hay carrito: la página sale igual para todos. */
    fotoServidor: () => vacio,

    /** Suma una. `desde`: de dónde sale volando (el centro del botón). */
    agregar(id: string, desde?: Punto) {
      const existencia = existenciaDe(id);
      if (!existencia) return;
      const carrito = mover(estado.carrito, id, 1, existencia);
      if (carrito === estado.carrito) return;
      vez += 1;
      cambiar({ carrito, ultimo: { id, vez, desde }, sacada: estado.sacada?.linea.id === id ? null : estado.sacada });
    },
    /** Resta una. La última sale entera, con su "Deshacer". */
    restar(id: string) {
      const existencia = existenciaDe(id);
      if (!existencia) return;
      const carrito = mover(estado.carrito, id, -1, existencia);
      if (cantidadDe(carrito, id) === 0) sacar(id);
      else cambiar({ carrito, ultimo: null });
    },
    sacar,
    deshacer() {
      if (!estado.sacada) return;
      const { linea, indice } = estado.sacada;
      cambiar({ carrito: reponer(estado.carrito, linea, indice), ultimo: null, sacada: null });
    },
  };
}

export type Almacen = ReturnType<typeof crearAlmacen>;
