// Cajas sorpresa (tarea 4.3; spec `catalogo-y-stock`, "Las cajas sorpresa se venden
// de lotes armados" y "La figura secreta no se publica").
//
// Una caja lleva una lista de versiones con su chance en porcentaje. `guardarProducto`
// recibe esa lista CON los nombres (también el de la secreta) y tiene que escribir en
// dos lugares distintos:
//   - `productos/{id}` (lectura pública): de una secreta, sólo `id` y `chance`.
//   - `productos/{id}/privado/versiones` (sólo admin): el nombre y la foto de cada secreta.
//
// Si una secreta se colara al documento público con su nombre, cualquiera la leería
// desde el navegador. Por eso la separación es una función propia, con su test, y no
// un armado a mano dentro de la function.

import {
  chancesSuman100,
  type VersionEntrada,
  type VersionPublica,
  type VersionesPrivadas,
} from "../contratos/index.js";
import { ErrorDeDominio } from "./errores.js";

/**
 * Firestore reserva los nombres de campo del estilo `__algo__` (y `__proto__` en un
 * objeto de JavaScript cambia el prototipo en vez de crear una propiedad). Un id
 * así no puede ser una clave de mapa: se rechaza antes de guardar nada.
 * Sirve también para ids de variante, que son claves del mapa `variantes`.
 */
export function esIdReservado(id: string): boolean {
  return /^__.*__$/.test(id);
}

/**
 * Las versiones de una caja: ids que no se repiten ni están reservados, y chances
 * que suman 100 exactos (en centésimas enteras, como el contrato: 33,33 + 33,33 +
 * 33,34 da 100 justo; con números con coma daría 100,00000000000001).
 */
export function validarVersiones(versiones: readonly { id: string; chance: number }[]): void {
  const ids = new Set<string>();
  for (const version of versiones) {
    if (esIdReservado(version.id)) {
      throw new ErrorDeDominio("id_reservado", `El id de versión ${version.id} está reservado por Firestore`);
    }
    if (ids.has(version.id)) {
      throw new ErrorDeDominio("versiones_repetidas", `Dos versiones tienen el id ${version.id}`);
    }
    ids.add(version.id);
  }
  if (versiones.length === 0 || !chancesSuman100(versiones.map((version) => version.chance))) {
    throw new ErrorDeDominio("chances_no_suman_100", "Las chances de las versiones tienen que sumar 100");
  }
}

export interface VersionesSeparadas {
  /** Va a `productos/{id}.versiones`: lo que lee cualquiera. */
  publicas: VersionPublica[];
  /** Va a `productos/{id}/privado/versiones`: sólo un admin. */
  privadas: VersionesPrivadas;
}

/**
 * Separa lo que se publica de lo que no. Valida primero: nunca devuelve un par
 * armado a partir de versiones que no suman 100.
 *
 * Las claves que no tienen valor (`foto` ausente) se OMITEN: Firestore no acepta
 * `undefined` en un documento.
 */
export function separarVersiones(versiones: readonly VersionEntrada[]): VersionesSeparadas {
  validarVersiones(versiones);

  const publicas: VersionPublica[] = [];
  const secretas: VersionesPrivadas["secretas"] = {};

  for (const version of versiones) {
    if (version.secreta) {
      publicas.push({ id: version.id, chance: version.chance, secreta: true });
      secretas[version.id] =
        version.foto === undefined ? { nombre: version.nombre } : { nombre: version.nombre, foto: version.foto };
    } else {
      publicas.push(
        version.foto === undefined
          ? { id: version.id, chance: version.chance, secreta: false, nombre: version.nombre }
          : { id: version.id, chance: version.chance, secreta: false, nombre: version.nombre, foto: version.foto },
      );
    }
  }

  return { publicas, privadas: { secretas } };
}
