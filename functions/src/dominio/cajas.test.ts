// Tests de las cajas sorpresa (tarea 4.3). Nombres y chances de prueba.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { versionPublica, versionesPrivadas, type VersionEntrada } from "../contratos/index.js";
import { existe, rechazaCon } from "./ayudas-de-prueba.js";
import { esIdReservado, separarVersiones, validarVersiones } from "./cajas.js";

const NOMBRE_SECRETO = "Figura-Que-No-Se-Publica";
const FOTO_SECRETA = "fotos/secreta-que-no-se-publica.webp";

const version = (id: string, chance: number, campos: Partial<VersionEntrada> = {}): VersionEntrada => ({
  id,
  chance,
  nombre: `Versión ${id}`,
  secreta: false,
  ...campos,
});

/** 60 + 35 + 5: la secreta al 5 por ciento (el ejemplo de la spec). */
const cajaConSecreta = (): VersionEntrada[] => [
  version("comun", 60, { foto: "fotos/comun.webp" }),
  version("rara", 35),
  version("secreta", 5, { nombre: NOMBRE_SECRETO, foto: FOTO_SECRETA, secreta: true }),
];

describe("validarVersiones", () => {
  it("Chances que no suman 100: 50, 30 y 10 por ciento se rechazan", () => {
    rechazaCon("chances_no_suman_100", () =>
      validarVersiones([version("a", 50), version("b", 30), version("c", 10)]),
    );
  });

  it("Chances que suman 100 pasan (control positivo del anterior)", () => {
    assert.doesNotThrow(() => validarVersiones([version("a", 50), version("b", 30), version("c", 20)]));
    assert.doesNotThrow(() => validarVersiones(cajaConSecreta()));
  });

  it("Suma en centésimas enteras: 33,33 + 33,33 + 33,34 da 100 justo, y 33,33 tres veces no", () => {
    validarVersiones([version("a", 33.33), version("b", 33.33), version("c", 33.34)]);
    rechazaCon("chances_no_suman_100", () =>
      validarVersiones([version("a", 33.33), version("b", 33.33), version("c", 33.33)]),
    );
  });

  it("Pasarse de 100 también se rechaza, y una caja sin versiones no suma nada", () => {
    rechazaCon("chances_no_suman_100", () => validarVersiones([version("a", 60), version("b", 50)]));
    rechazaCon("chances_no_suman_100", () => validarVersiones([]));
  });

  it("Dos versiones con el mismo id se rechazan", () => {
    rechazaCon("versiones_repetidas", () => validarVersiones([version("a", 50), version("a", 50)]));
  });

  it("Un id que Firestore reserva se rechaza, y uno común con guion bajo no", () => {
    rechazaCon("id_reservado", () => validarVersiones([version("__proto__", 100)]));
    rechazaCon("id_reservado", () => validarVersiones([version("__nombre__", 100)]));
    validarVersiones([version("version_1", 100)]);
    assert.equal(esIdReservado("__proto__"), true);
    assert.equal(esIdReservado("a__b"), false);
    assert.equal(esIdReservado("__sola"), false);
  });
});

describe("separarVersiones: La figura secreta no se publica", () => {
  it("Leer una caja con secreta: se ve que hay una al 5 por ciento y nada dice cuál es", () => {
    const { publicas } = separarVersiones(cajaConSecreta());
    const secreta = existe(
      publicas.find((v) => v.secreta),
      "la versión secreta pública",
    );
    assert.deepEqual(secreta, { id: "secreta", chance: 5, secreta: true });
    assert.deepEqual(Object.keys(secreta).sort(), ["chance", "id", "secreta"]);
    // Nada, en ningún lado del documento público, delata el nombre ni la foto.
    const textoPublico = JSON.stringify(publicas);
    assert.equal(textoPublico.includes(NOMBRE_SECRETO), false);
    assert.equal(textoPublico.includes(FOTO_SECRETA), false);
  });

  it("El nombre y la foto de la secreta van al documento privado (control positivo)", () => {
    const { privadas } = separarVersiones(cajaConSecreta());
    assert.deepEqual(privadas, { secretas: { secreta: { nombre: NOMBRE_SECRETO, foto: FOTO_SECRETA } } });
  });

  it("Las que no son secretas se publican con su nombre y su foto, y no pasan al privado", () => {
    const { publicas, privadas } = separarVersiones(cajaConSecreta());
    assert.deepEqual(publicas[0], {
      id: "comun",
      chance: 60,
      secreta: false,
      nombre: "Versión comun",
      foto: "fotos/comun.webp",
    });
    // Sin foto: la clave no existe (Firestore no acepta `undefined`).
    assert.equal("foto" in existe(publicas[1]), false);
    assert.deepEqual(Object.keys(privadas.secretas), ["secreta"]);
  });

  it("Lo que sale cumple los esquemas estrictos del contrato (una secreta con nombre no los cumpliría)", () => {
    const { publicas, privadas } = separarVersiones(cajaConSecreta());
    for (const publica of publicas) {
      assert.equal(versionPublica.safeParse(publica).success, true);
    }
    assert.equal(versionesPrivadas.safeParse(privadas).success, true);
    // Control negativo: la misma secreta CON nombre, como saldría de un armado a mano, no pasa.
    assert.equal(
      versionPublica.safeParse({ id: "secreta", chance: 5, secreta: true, nombre: NOMBRE_SECRETO }).success,
      false,
    );
  });

  it("Una secreta sin foto no deja una foto vacía en el privado", () => {
    const { privadas } = separarVersiones([
      version("comun", 90),
      version("secreta", 10, { nombre: NOMBRE_SECRETO, secreta: true }),
    ]);
    assert.deepEqual(privadas.secretas["secreta"], { nombre: NOMBRE_SECRETO });
  });

  it("Una caja sin secretas deja el privado vacío", () => {
    const { privadas } = separarVersiones([version("a", 50), version("b", 50)]);
    assert.deepEqual(privadas, { secretas: {} });
  });

  it("No separa nada si las chances no suman 100", () => {
    rechazaCon("chances_no_suman_100", () => separarVersiones([version("a", 50), version("b", 30)]));
  });
});
