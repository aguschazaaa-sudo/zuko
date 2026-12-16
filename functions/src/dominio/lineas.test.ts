// Tests de partir líneas (tarea 4.2) y de soltar / volver a apartar.
// Productos y precios de prueba: no son datos del negocio.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lineaPedido } from "../contratos/index.js";
import { existe, rechazaCon } from "./ayudas-de-prueba.js";
import {
  partirLineas,
  reapartarLineas,
  stockALiberar,
  type DisponibilidadLeida,
  type ProductoVendible,
  type VarianteVendible,
} from "./lineas.js";

const figura = (campos: Partial<ProductoVendible> & Pick<ProductoVendible, "variantes">): ProductoVendible => ({
  tipo: "figura",
  nombre: "Figura de prueba",
  activo: true,
  limitada: false,
  ...campos,
});

/** Cada test arma su propio catálogo: ninguno comparte estado con otro. */
const catalogoDePrueba = (): Record<string, ProductoVendible | undefined> => ({
  figura: figura({
    variantes: {
      roja: { activa: true, precio: 1500000, stock: 1, atributos: { color: "rojo" } },
      azul: { activa: true, precio: 1600000, stock: 5, atributos: { color: "azul" } },
      vieja: { activa: false, precio: 1000000, stock: 9, atributos: {} },
      sinStock: { activa: true, precio: 1200000, stock: 0, atributos: {} },
    },
  }),
  edicion: figura({
    nombre: "Edición limitada de prueba",
    limitada: true,
    variantes: { unica: { activa: true, precio: 3000000, stock: 1, atributos: {} } },
  }),
  agotada: figura({
    limitada: true,
    variantes: { unica: { activa: true, precio: 3000000, stock: 0, atributos: {} } },
  }),
  apagado: figura({ activo: false, variantes: { unica: { activa: true, precio: 1000000, stock: 3, atributos: {} } } }),
  caja: figura({
    tipo: "caja",
    nombre: "Caja sorpresa de prueba",
    variantes: { unica: { activa: true, precio: 2000000, stock: 0, atributos: {} } },
  }),
  cajaLimitada: figura({
    tipo: "caja",
    limitada: true,
    variantes: { unica: { activa: true, precio: 2000000, stock: 0, atributos: {} } },
  }),
});

const pedir = (productoId: string, varianteId: string, cantidad: number) => ({ productoId, varianteId, cantidad });

/** La variante del catálogo de prueba, para cambiarle el precio o el stock en un test. */
const varianteDe = (
  catalogo: Record<string, ProductoVendible | undefined>,
  productoId: string,
  varianteId: string,
): VarianteVendible => existe(existe(catalogo[productoId], productoId).variantes[varianteId], varianteId);

describe("partirLineas", () => {
  it("Piden 3 y hay 1", () => {
    const partidas = partirLineas([pedir("figura", "roja", 3)], catalogoDePrueba());
    assert.equal(partidas.lineas[0]?.deStock, 1);
    assert.equal(partidas.lineas[0]?.aImprimir, 2);
    assert.deepEqual(partidas.tomarDeStock, [{ productoId: "figura", varianteId: "roja", cantidad: 1 }]);
    assert.equal(partidas.hayAImprimir, true);
  });

  it("Si hay de sobra, todo sale del stock y no se imprime nada (control positivo del caso anterior)", () => {
    const partidas = partirLineas([pedir("figura", "azul", 3)], catalogoDePrueba());
    assert.equal(partidas.lineas[0]?.deStock, 3);
    assert.equal(partidas.lineas[0]?.aImprimir, 0);
    assert.equal(partidas.hayAImprimir, false);
  });

  it("Sin nada en stock, una figura no limitada se imprime entera y no mueve el stock", () => {
    const partidas = partirLineas([pedir("figura", "sinStock", 2)], catalogoDePrueba());
    assert.equal(partidas.lineas[0]?.deStock, 0);
    assert.equal(partidas.lineas[0]?.aImprimir, 2);
    assert.deepEqual(partidas.tomarDeStock, []);
  });

  it("Cambia el precio después de comprar: la línea guarda el del momento", () => {
    const catalogo = catalogoDePrueba();
    const partidas = partirLineas([pedir("figura", "azul", 2)], catalogo);
    // Un admin sube el precio de la variante mientras el pedido de ayer sigue vivo.
    varianteDe(catalogo, "figura", "azul").precio = 9900000;
    assert.equal(partidas.lineas[0]?.precioUnitario, 1600000);
    assert.equal(partidas.subtotal, 3200000);
    assert.equal(partidas.lineas[0]?.nombre, "Figura de prueba");
  });

  it("El subtotal suma precio por cantidad de todas las líneas", () => {
    const partidas = partirLineas([pedir("figura", "roja", 1), pedir("figura", "azul", 2)], catalogoDePrueba());
    assert.equal(partidas.subtotal, 1500000 + 2 * 1600000);
  });

  it("Las líneas son válidas para el contrato (y guardan los atributos de la variante)", () => {
    const partidas = partirLineas([pedir("figura", "roja", 3), pedir("caja", "unica", 1)], catalogoDePrueba());
    for (const linea of partidas.lineas) {
      assert.equal(lineaPedido.safeParse(linea).success, true);
    }
    assert.deepEqual(partidas.lineas[0]?.atributos, { color: "rojo" });
    // Una variante sin opciones no lleva el campo de atributos.
    assert.equal("atributos" in (partidas.lineas[1] ?? {}), false);
    assert.equal(partidas.lineas[1]?.tipo, "caja");
  });

  describe("limitadas", () => {
    it("La última unidad de una limitada: piden 2 y queda 1", () => {
      rechazaCon("sin_stock_limitada", () => partirLineas([pedir("edicion", "unica", 2)], catalogoDePrueba()));
    });

    it("Control positivo: piden 1 y queda 1, pasa y baja el stock", () => {
      const partidas = partirLineas([pedir("edicion", "unica", 1)], catalogoDePrueba());
      assert.equal(partidas.lineas[0]?.deStock, 1);
      assert.equal(partidas.lineas[0]?.aImprimir, 0);
    });

    it("Una limitada sin stock se rechaza, no se manda a imprimir", () => {
      rechazaCon("sin_stock_limitada", () => partirLineas([pedir("agotada", "unica", 1)], catalogoDePrueba()));
    });

    it("Una limitada rechazada tira abajo el pedido entero, aunque las otras líneas estén bien", () => {
      rechazaCon("sin_stock_limitada", () =>
        partirLineas([pedir("figura", "azul", 1), pedir("agotada", "unica", 1)], catalogoDePrueba()),
      );
    });
  });

  describe("cajas sorpresa", () => {
    it("Una caja sin lote armado: la línea entera queda en aImprimir", () => {
      const partidas = partirLineas([pedir("caja", "unica", 2)], catalogoDePrueba());
      assert.equal(partidas.lineas[0]?.deStock, 0);
      assert.equal(partidas.lineas[0]?.aImprimir, 2);
    });

    it("Una caja limitada sin lote armado: la línea se rechaza", () => {
      rechazaCon("sin_stock_limitada", () => partirLineas([pedir("cajaLimitada", "unica", 1)], catalogoDePrueba()));
    });

    it("Una caja con algunas selladas toma las que hay y el resto se imprime", () => {
      const catalogo = catalogoDePrueba();
      varianteDe(catalogo, "caja", "unica").stock = 1;
      const partidas = partirLineas([pedir("caja", "unica", 3)], catalogo);
      assert.equal(partidas.lineas[0]?.deStock, 1);
      assert.equal(partidas.lineas[0]?.aImprimir, 2);
    });
  });

  describe("lo que no se puede vender", () => {
    it("Una variante apagada se rechaza (control positivo: la activa del mismo producto pasa)", () => {
      rechazaCon("variante_apagada", () => partirLineas([pedir("figura", "vieja", 1)], catalogoDePrueba()));
      assert.equal(partirLineas([pedir("figura", "azul", 1)], catalogoDePrueba()).lineas.length, 1);
    });

    it("Un producto apagado se rechaza aunque su variante esté activa", () => {
      rechazaCon("producto_apagado", () => partirLineas([pedir("apagado", "unica", 1)], catalogoDePrueba()));
    });

    it("Un producto o una variante que no existen se rechazan", () => {
      rechazaCon("producto_inexistente", () => partirLineas([pedir("nadie", "unica", 1)], catalogoDePrueba()));
      rechazaCon("variante_inexistente", () => partirLineas([pedir("figura", "nadie", 1)], catalogoDePrueba()));
    });

    it("Un id que coincide con una propiedad del prototipo no cuenta como existente", () => {
      rechazaCon("producto_inexistente", () => partirLineas([pedir("constructor", "unica", 1)], catalogoDePrueba()));
      rechazaCon("producto_inexistente", () => partirLineas([pedir("__proto__", "unica", 1)], catalogoDePrueba()));
      rechazaCon("variante_inexistente", () => partirLineas([pedir("figura", "toString", 1)], catalogoDePrueba()));
    });

    it("Cantidades que no son enteros de 1 para arriba se rechazan", () => {
      rechazaCon("cantidad_invalida", () => partirLineas([pedir("figura", "azul", 0)], catalogoDePrueba()));
      rechazaCon("cantidad_invalida", () => partirLineas([pedir("figura", "azul", 1.5)], catalogoDePrueba()));
      rechazaCon("cantidad_invalida", () => partirLineas([pedir("figura", "azul", -2)], catalogoDePrueba()));
    });

    it("Dos líneas de la misma variante, o ninguna línea, se rechazan", () => {
      rechazaCon("linea_duplicada", () =>
        partirLineas([pedir("figura", "azul", 1), pedir("figura", "azul", 1)], catalogoDePrueba()),
      );
      rechazaCon("sin_lineas", () => partirLineas([], catalogoDePrueba()));
    });

    it("Un precio que no es entero de centavos mayor que cero se rechaza", () => {
      const catalogo = catalogoDePrueba();
      const azul = varianteDe(catalogo, "figura", "azul");
      azul.precio = 0;
      rechazaCon("monto_invalido", () => partirLineas([pedir("figura", "azul", 1)], catalogo));
      azul.precio = 10.5;
      rechazaCon("monto_invalido", () => partirLineas([pedir("figura", "azul", 1)], catalogo));
    });

    it("Un stock corrupto (negativo) se trata como cero: no se vende de más", () => {
      const catalogo = catalogoDePrueba();
      varianteDe(catalogo, "figura", "azul").stock = -4;
      const partidas = partirLineas([pedir("figura", "azul", 2)], catalogo);
      assert.equal(partidas.lineas[0]?.deStock, 0);
      assert.equal(partidas.lineas[0]?.aImprimir, 2);
    });
  });
});

describe("stockALiberar", () => {
  it("Devuelve sólo el deStock de cada línea, no lo que se imprimió para el pedido", () => {
    const { lineas } = partirLineas([pedir("figura", "roja", 3), pedir("figura", "sinStock", 2)], catalogoDePrueba());
    // roja: 1 de stock y 2 a imprimir; sinStock: 0 de stock y 2 a imprimir.
    assert.deepEqual(stockALiberar(lineas), [{ productoId: "figura", varianteId: "roja", cantidad: 1 }]);
  });
});

describe("reapartarLineas (entrar a pagado sin reserva)", () => {
  const lineaLiberada = (productoId: string, cantidad: number) => ({
    productoId,
    varianteId: "unica",
    tipo: "figura" as const,
    nombre: "Figura de prueba",
    precioUnitario: 1000000,
    cantidad,
    // Al soltar la reserva el stock volvió; la línea conserva cómo se había partido.
    deStock: cantidad,
    aImprimir: 0,
  });
  const hay = (stock: number, limitada: boolean): DisponibilidadLeida => ({
    "figura/unica": { stock, limitada },
  });

  it("Pago tardío de algo que se repone: lo que no hay pasa a aImprimir", () => {
    const resultado = reapartarLineas([lineaLiberada("figura", 3)], hay(1, false));
    assert.equal(resultado.lineas[0]?.deStock, 1);
    assert.equal(resultado.lineas[0]?.aImprimir, 2);
    assert.deepEqual(resultado.tomarDeStock, [{ productoId: "figura", varianteId: "unica", cantidad: 1 }]);
    assert.equal(resultado.faltaLimitada, false);
  });

  it("Pago tardío de una limitada agotada: se parte igual y queda marcado para revisar", () => {
    const resultado = reapartarLineas([lineaLiberada("figura", 2)], hay(0, true));
    assert.equal(resultado.lineas[0]?.aImprimir, 2);
    assert.equal(resultado.faltaLimitada, true);
    // Control negativo: la misma falta en una no limitada NO marca revisión.
    assert.equal(reapartarLineas([lineaLiberada("figura", 2)], hay(0, false)).faltaLimitada, false);
  });

  it("Una limitada con stock alcanza sin marcar nada (control positivo)", () => {
    const resultado = reapartarLineas([lineaLiberada("figura", 2)], hay(2, true));
    assert.equal(resultado.lineas[0]?.deStock, 2);
    assert.equal(resultado.faltaLimitada, false);
  });

  it("Una variante que no se encuentra se trata como limitada sin stock: a revisar", () => {
    const resultado = reapartarLineas([lineaLiberada("figura", 1)], {});
    assert.equal(resultado.lineas[0]?.deStock, 0);
    assert.equal(resultado.faltaLimitada, true);
  });

  it("La cantidad no cambia y deStock más aImprimir siempre la suma", () => {
    const resultado = reapartarLineas([lineaLiberada("figura", 5)], hay(3, false));
    const linea = existe(resultado.lineas[0], "la línea");
    assert.equal(linea.cantidad, 5);
    assert.equal(linea.deStock + linea.aImprimir, 5);
  });
});
