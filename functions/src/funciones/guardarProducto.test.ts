// Tests de guardarProducto contra el emulador de Firestore (tarea 5.4; spec
// `catalogo-y-stock`). Llaman al núcleo, con o sin admin en el contexto.
//
// La regla que más importa: guardar un producto NUNCA toca el stock. Se prueba
// con la entrada (un `stock` se rechaza), con lo guardado (una edición conserva
// el stock) y, sobre todo, con una reserva en vuelo (crearPedido a la vez).

import assert from "node:assert/strict";
import {after, beforeEach, describe, it} from "node:test";
import {CotizadorFalso} from "../dominio/index.js";
import type {Cotizador, EntradaCotizador, ResultadoCotizacion} from "../dominio/index.js";
import {existe} from "../dominio/ayudas-de-prueba.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  COMO_ADMIN,
  COMO_CUENTA_COMUN,
  CON_APP_CHECK,
  PRECIO,
  PRODUCTO,
  VARIANTE,
  ahoraFijo,
  compra,
  contar,
  leerStock,
  rechazaLlamada,
  resolverTodas,
  sembrarAdmin,
  sembrarConfig,
  sembrarProducto,
} from "../test/fase5-fixtures.js";
import {crearPedidoNucleo} from "./crearPedido.js";
import {guardarProductoNucleo} from "./guardarProducto.js";

const PROYECTO = "demo-zuco-guardarproducto";
const db = dbEmulador(PROYECTO);

function guardar(datos: unknown, ctx = COMO_ADMIN) {
  return guardarProductoNucleo(db, ctx, datos, {ahoraMs: ahoraFijo});
}

/** Una figura con dos colores, sin `productoId`: se crea. */
function figuraNueva(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    tipo: "figura",
    nombre: "Zuko con bufanda",
    slug: "zuko-con-bufanda",
    activo: true,
    limitada: false,
    fotos: [],
    variantes: {
      rojo: {atributos: {color: "rojo"}, activa: true, precio: 1500000},
      azul: {atributos: {color: "azul"}, activa: true, precio: 1600000},
    },
    ...cambios,
  };
}

async function leerProducto(productoId: string) {
  const snap = await db.collection("productos").doc(productoId).get();
  assert.ok(snap.exists, "el producto tendría que existir");
  return existe(snap.data(), "el contenido del producto");
}

/** Un cotizador que avisa cuando lo llaman y espera a que el test lo suelte: deja a `crearPedido` con el producto leído y sin escribir. */
class CotizadorConPausa implements Cotizador {
  readonly entro: Promise<void>;
  private readonly puerta: Promise<void>;
  private avisar!: () => void;
  private soltar!: () => void;

  constructor() {
    this.entro = new Promise<void>((resolver) => {
      this.avisar = resolver;
    });
    this.puerta = new Promise<void>((resolver) => {
      this.soltar = resolver;
    });
  }

  async cotizar(_entrada: EntradaCotizador): Promise<ResultadoCotizacion> {
    this.avisar();
    await this.puerta;
    return {tipo: "a_convenir", cotizacion: {fuente: "prueba", version: "pausa"}};
  }

  liberar(): void {
    this.soltar();
  }
}

const esperar = (milisegundos: number): Promise<void> => new Promise((resolver) => setTimeout(resolver, milisegundos));

beforeEach(async () => {
  await limpiarEmulador(PROYECTO);
  await sembrarAdmin(db);
});
after(() => cerrarEmulador(PROYECTO));

describe("guardarProducto: sólo un admin", () => {
  it("un anónimo y una cuenta sin habilitar se rechazan sin escribir; el admin puede", async () => {
    await rechazaLlamada(guardar(figuraNueva(), {appCheck: true}), "unauthenticated");
    await rechazaLlamada(guardar(figuraNueva(), COMO_CUENTA_COMUN), "permission-denied");
    assert.equal(await contar(db, "productos"), 0);

    const respuesta = await guardar(figuraNueva()); // control positivo
    assert.equal(await contar(db, "productos"), 1);
    assert.ok((await db.collection("productos").doc(respuesta.productoId).get()).exists);
  });
});

describe("guardarProducto: crear", () => {
  it("un producto con dos colores guarda las dos variantes con su precio y stock 0", async () => {
    const respuesta = await guardar(figuraNueva());
    const producto = await leerProducto(respuesta.productoId);

    assert.equal(producto.variantes.rojo.precio, 1500000);
    assert.equal(producto.variantes.azul.precio, 1600000);
    assert.equal(producto.variantes.rojo.stock, 0);
    assert.equal(producto.variantes.azul.stock, 0);
    assert.equal(producto.tipo, "figura");
    assert.equal("versiones" in producto, false);
    assert.equal((await db.collection("productos").doc(respuesta.productoId).collection("privado").get()).size, 0);
  });

  it("un precio con coma se rechaza y no se escribe nada", async () => {
    const conComa = {rojo: {atributos: {}, activa: true, precio: 1500000.5}};
    await rechazaLlamada(guardar(figuraNueva({variantes: conComa})), "invalid-argument");
    assert.equal(await contar(db, "productos"), 0);

    const entero = {rojo: {atributos: {}, activa: true, precio: 1500000}};
    await guardar(figuraNueva({variantes: entero})); // control positivo
    assert.equal(await contar(db, "productos"), 1);
  });

  it("un `stock` en la entrada se rechaza: el stock no entra por acá", async () => {
    const conStock = {rojo: {atributos: {}, activa: true, precio: 1500000, stock: 999}};
    await rechazaLlamada(guardar(figuraNueva({variantes: conStock})), "invalid-argument");
    assert.equal(await contar(db, "productos"), 0);
  });

  it("un id reservado de Firestore se rechaza, de producto o de variante", async () => {
    await rechazaLlamada(guardar(figuraNueva({productoId: "__reservado__"})), "invalid-argument", "id_reservado");
    const variantes = {__reservada__: {atributos: {}, activa: true, precio: 1500000}};
    await rechazaLlamada(guardar(figuraNueva({variantes})), "invalid-argument", "id_reservado");
    assert.equal(await contar(db, "productos"), 0);
  });
});

describe("guardarProducto: editar", () => {
  it("cambiar el precio conserva el stock; una variante nueva nace con stock 0", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 7});
    const edicion = figuraNueva({
      productoId: PRODUCTO,
      slug: PRODUCTO,
      variantes: {
        [VARIANTE]: {atributos: {}, activa: true, precio: PRECIO + 500},
        nueva: {atributos: {color: "verde"}, activa: true, precio: 1700000},
      },
    });
    await guardar(edicion);

    const producto = await leerProducto(PRODUCTO);
    assert.equal(producto.variantes[VARIANTE].precio, PRECIO + 500); // lo que cambió, cambió
    assert.equal(producto.variantes[VARIANTE].stock, 7); // el stock, no
    assert.equal(producto.variantes.nueva.stock, 0);
  });

  it("nada se borra: omitir una variante se rechaza, apagarla anda y sigue existiendo", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 3});
    const sinNada = figuraNueva({productoId: PRODUCTO, slug: PRODUCTO, variantes: {otra: {atributos: {}, activa: true, precio: 1000}}});
    await rechazaLlamada(guardar(sinNada), "failed-precondition");
    assert.equal(await leerStock(db), 3);
    assert.equal((await leerProducto(PRODUCTO)).variantes[VARIANTE].precio, PRECIO);

    const apagada = figuraNueva({
      productoId: PRODUCTO,
      slug: PRODUCTO,
      variantes: {[VARIANTE]: {atributos: {}, activa: false, precio: PRECIO}},
    });
    await guardar(apagada); // control positivo
    const producto = await leerProducto(PRODUCTO);
    assert.equal(producto.variantes[VARIANTE].activa, false);
    assert.equal(producto.variantes[VARIANTE].stock, 3);
  });

  it("un productoId que no existe se rechaza, y un producto no cambia de tipo", async () => {
    await rechazaLlamada(guardar(figuraNueva({productoId: "no-existe"})), "not-found", "producto_inexistente");
    assert.equal(await contar(db, "productos"), 0);

    await sembrarProducto(db, PRODUCTO, {stock: 1});
    const comoCaja = {
      productoId: PRODUCTO,
      tipo: "caja",
      nombre: "Caja",
      slug: PRODUCTO,
      activo: true,
      limitada: false,
      fotos: [],
      variantes: {[VARIANTE]: {atributos: {}, activa: true, precio: PRECIO}},
      versiones: [{id: "v1", chance: 100, nombre: "Zuko", secreta: false}],
    };
    await rechazaLlamada(guardar(comoCaja), "failed-precondition", "tipo_inmutable");
    assert.equal((await leerProducto(PRODUCTO)).tipo, "figura");
  });
});

describe("guardarProducto: cajas sorpresa", () => {
  const variantes = {unica: {atributos: {}, activa: true, precio: 2000000}};
  const caja = (versiones: unknown): Record<string, unknown> => ({
    tipo: "caja",
    nombre: "Caja sorpresa",
    slug: "caja-sorpresa",
    activo: true,
    limitada: false,
    fotos: [],
    variantes,
    versiones,
  });

  it("chances que no suman 100 se rechazan; con 100 se guarda (control positivo)", async () => {
    const mal = [
      {id: "a", chance: 50, nombre: "Zuko a", secreta: false},
      {id: "b", chance: 30, nombre: "Zuko b", secreta: false},
      {id: "c", chance: 10, nombre: "Zuko c", secreta: false},
    ];
    await rechazaLlamada(guardar(caja(mal)), "invalid-argument");
    assert.equal(await contar(db, "productos"), 0);

    const bien = [mal[0], mal[1], {id: "c", chance: 20, nombre: "Zuko c", secreta: false}];
    await guardar(caja(bien));
    assert.equal(await contar(db, "productos"), 1);
  });

  it("la secreta: el documento público guarda sólo la chance, y su nombre va al privado", async () => {
    const versiones = [
      {id: "comun", chance: 60, nombre: "Zuko común", secreta: false},
      {id: "rara", chance: 35, nombre: "Zuko raro", foto: "rara.webp", secreta: false},
      {id: "dorada", chance: 5, nombre: "Zuko dorado secreto", foto: "dorada-secreta.webp", secreta: true},
    ];
    const respuesta = await guardar(caja(versiones));
    const publico = await leerProducto(respuesta.productoId);

    // Se ve que hay una secreta al 5 %...
    const secreta = publico.versiones.find((v: {id: string}) => v.id === "dorada");
    assert.deepEqual(secreta, {id: "dorada", chance: 5, secreta: true});
    // ...y en el documento público no hay ningún dato que diga cuál es (control negativo).
    const texto = JSON.stringify(publico);
    assert.equal(texto.includes("dorado"), false);
    assert.equal(texto.includes("dorada-secreta"), false);
    // Las no secretas se muestran enteras.
    assert.ok(texto.includes("Zuko común"));

    // Control positivo: el nombre y la foto están en el documento privado.
    const privado = await db.collection("productos").doc(respuesta.productoId).collection("privado").doc("versiones").get();
    assert.deepEqual(privado.get("secretas"), {dorada: {nombre: "Zuko dorado secreto", foto: "dorada-secreta.webp"}});
  });
});

describe("guardarProducto: contra una reserva en vuelo", () => {
  it("crearPedido ya leyó el producto y guardarProducto entra en medio: el stock final refleja la reserva", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 1, limitada: true});

    // crearPedido lee el producto (stock 1) y se queda esperando, antes de escribir.
    const pausa = new CotizadorConPausa();
    const pedido = crearPedidoNucleo(db, CON_APP_CHECK, compra(), {cotizador: pausa, ahoraMs: ahoraFijo});
    // Si crearPedido se rechazara antes de cotizar, que el test falle ahí y no se quede esperando.
    await Promise.race([pausa.entro, pedido.then(() => undefined)]);

    // El admin guarda un cambio de precio mientras tanto.
    const edicion = figuraNueva({
      productoId: PRODUCTO,
      slug: PRODUCTO,
      limitada: true,
      variantes: {[VARIANTE]: {atributos: {}, activa: true, precio: PRECIO + 1}},
    });
    const guardado = guardar(edicion);
    const todas = resolverTodas<unknown>([pedido, guardado]); // ya con sus manejadores puestos
    await esperar(300); // que guardarProducto arranque su transacción de verdad
    pausa.liberar();

    const resultados = await todas;
    for (const resultado of resultados) {
      assert.ok(resultado.ok, "las dos tienen que terminar bien");
    }

    // Control negativo: si el guardado hubiera pisado con el stock viejo, quedaría en 1.
    assert.equal(await leerStock(db), 0);
    // Control positivo: el cambio del admin sí quedó, y el pedido existe con su unidad apartada.
    assert.equal((await leerProducto(PRODUCTO)).variantes[VARIANTE].precio, PRECIO + 1);
    const pedidos = await db.collection("pedidos").get();
    assert.equal(pedidos.size, 1);
    assert.equal(pedidos.docs[0].get("lineas")[0].deStock, 1);
  });

  it("crearPedido y guardarProducto a la vez, varias veces: el stock nunca vuelve para atrás", async () => {
    await sembrarConfig(db);
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      await sembrarProducto(db, PRODUCTO, {stock: 1, limitada: true});
      const edicion = figuraNueva({
        productoId: PRODUCTO,
        slug: PRODUCTO,
        limitada: true,
        variantes: {[VARIANTE]: {atributos: {}, activa: true, precio: PRECIO + vuelta + 1}},
      });
      const resultados = await resolverTodas<unknown>([
        crearPedidoNucleo(db, CON_APP_CHECK, compra(), {cotizador: new CotizadorFalso(), ahoraMs: ahoraFijo}),
        guardar(edicion),
      ]);
      for (const resultado of resultados) {
        assert.ok(resultado.ok, `vuelta ${vuelta}: las dos tienen que terminar bien`);
      }
      assert.equal(await leerStock(db), 0, `vuelta ${vuelta}`);
    }
  });
});
