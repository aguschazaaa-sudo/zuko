// Tests de crearPedido contra el emulador de Firestore (tarea 5.4; spec `pedidos`
// y `catalogo-y-stock`). Llaman al NÚCLEO con el `db` del emulador: sin App Check
// real y sin firebase-functions-test.
//
// Cada test que prueba un rechazo mira también que NO se escribió nada (stock,
// pedidos, idempotencia, contador), y lleva su control positivo: la misma
// llamada, bien hecha, funciona. Así un rechazo no se confunde con "todo rompe".

import assert from "node:assert/strict";
import {randomBytes, randomUUID} from "node:crypto";
import {after, beforeEach, describe, it} from "node:test";
import {Timestamp} from "firebase-admin/firestore";
import {pedido as esquemaPedido} from "../contratos/index.js";
import {CotizadorFalso} from "../dominio/index.js";
import type {Cotizador, ResultadoCotizacion} from "../dominio/index.js";
import {AHORA, DIA, HORA, MINUTO, existe} from "../dominio/ayudas-de-prueba.js";
import {cerrarEmulador, dbEmulador, limpiarEmulador} from "../test/emulador.js";
import {
  CON_APP_CHECK,
  PRECIO,
  PRODUCTO,
  SIN_APP_CHECK,
  VARIANTE,
  ahoraFijo,
  compra,
  contar,
  leerStock,
  rechazaLlamada,
  resolverTodas,
  sembrarConfig,
  sembrarProducto,
} from "../test/fase5-fixtures.js";
import {CotizadorAndreani} from "./comun/cotizador-andreani.js";
import {crearPedidoNucleo} from "./crearPedido.js";
import {aErrorDeLlamada} from "./comun/llamada.js";
import {hashDeToken} from "./comun/token.js";

const PROYECTO = "demo-zuco-crearpedido";
const db = dbEmulador(PROYECTO);

/** Costo de envío de prueba del cotizador falso. */
const ENVIO = 100000;

function crear(datos: unknown, ctx = CON_APP_CHECK, cotizador: Cotizador = new CotizadorFalso({costoBase: ENVIO})) {
  return crearPedidoNucleo(db, ctx, datos, {cotizador, ahoraMs: ahoraFijo});
}

/** Un cotizador que hace fallar el test si lo llaman: prueba que la clave de idempotencia se mira antes. */
const cotizadorProhibido: Cotizador = {
  async cotizar(): Promise<ResultadoCotizacion> {
    throw new Error("No se tendría que cotizar el envío de una clave que ya existe");
  },
};

/** El rechazo de una llamada, ya traducido a lo que vería el navegador: código, mensaje y detalles. */
async function rechazoDe(promesa: Promise<unknown>) {
  try {
    await promesa;
  } catch (error) {
    const traducido = aErrorDeLlamada(error);
    return {code: traducido.code, message: traducido.message, details: traducido.details};
  }
  throw new assert.AssertionError({message: "Tendría que haberse rechazado y no se rechazó"});
}

async function leerPedido(pedidoId: string) {
  const snap = await db.collection("pedidos").doc(pedidoId).get();
  assert.ok(snap.exists, "el pedido tendría que existir");
  return existe(snap.data(), "el contenido del pedido");
}

beforeEach(() => limpiarEmulador(PROYECTO));
after(() => cerrarEmulador(PROYECTO));

describe("crearPedido: el total lo calcula el servidor", () => {
  it("rechaza un total del navegador y guarda el del servidor (control positivo)", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});

    // Control negativo: un total (o un costo de envío) de más se rechaza entero y no se escribe nada.
    await rechazaLlamada(crear(compra({total: 100})), "invalid-argument");
    const envioConCosto = {modo: "a_convenir", costo: 1};
    await rechazaLlamada(crear(compra({envio: envioConCosto})), "invalid-argument");
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal(await contar(db, "idempotencia"), 0);
    assert.equal(await leerStock(db), 5);

    // Control positivo: la misma compra sin el campo falso se crea con el total del servidor.
    const cotizador = new CotizadorFalso({costoBase: ENVIO});
    const respuesta = await crear(compra(), CON_APP_CHECK, cotizador);
    assert.equal(respuesta.total, PRECIO + ENVIO);

    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.total, PRECIO + ENVIO);
    assert.equal(guardado.subtotal, PRECIO);
    assert.equal(guardado.costoEnvio, ENVIO);
    // El cotizador recibió el destino y las líneas, y ningún costo.
    assert.equal(cotizador.llamadas.length, 1);
    assert.equal("costo" in cotizador.llamadas[0].envio, false);
    // Y el documento que quedó cumple el contrato.
    assert.ok(esquemaPedido.safeParse(guardado).success, "el pedido guardado tiene que cumplir el contrato");
  });

  it("un total conocido: cupón, descuento por medio de pago y envío", async () => {
    // 2 × 1.500.000 = 3.000.000; cupón −300.000; medio de pago −10 % de 2.700.000; envío 800.000.
    await sembrarConfig(db, {descuentoMedioPago: {transferencia: {tipo: "porcentaje", porcentaje: 10}}});
    await sembrarProducto(db, PRODUCTO, {stock: 10});
    await db.collection("cupones").doc("DESCUENTO").set({
      descuento: {tipo: "monto", monto: 300000},
      activo: true,
      usosMaximos: 5,
      usosReservados: 0,
    });
    const dosUnidades = [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 2}];
    const cotizador = new CotizadorFalso({costoBase: 800000});

    const conCupon = await crear(compra({lineas: dosUnidades, cupon: "DESCUENTO"}), CON_APP_CHECK, cotizador);
    assert.equal(conCupon.total, 3230000);
    assert.equal((await db.collection("cupones").doc("DESCUENTO").get()).get("usosReservados"), 1);

    // Control negativo: sin el cupón el total es otro (10 % de 3.000.000 = 300.000; + 800.000).
    const sinCupon = await crear(compra({lineas: dosUnidades}), CON_APP_CHECK, cotizador);
    assert.equal(sinCupon.total, 3500000);
    assert.notEqual(sinCupon.total, conCupon.total);
    assert.equal((await db.collection("cupones").doc("DESCUENTO").get()).get("usosReservados"), 1);
  });
});

describe("crearPedido: la compra", () => {
  it("falta el WhatsApp: se rechaza y no aparta stock", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 3});
    const sinWhatsapp = {nombre: "Ana", apellido: "De Prueba", email: "comprador@example.com"};

    await rechazaLlamada(crear(compra({comprador: sinWhatsapp})), "invalid-argument");
    assert.equal(await leerStock(db), 3);
    assert.equal(await contar(db, "pedidos"), 0);

    await crear(compra()); // control positivo
    assert.equal(await leerStock(db), 2);
  });

  it("piden 3 y hay 1: deStock 1, aImprimir 2, stock en 0, y sin fecha prometida", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 1});

    const respuesta = await crear(compra({lineas: [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 3}]}));
    const guardado = await leerPedido(respuesta.pedidoId);
    const linea = guardado.lineas[0];
    assert.equal(linea.deStock, 1);
    assert.equal(linea.aImprimir, 2);
    assert.equal(linea.cantidad, 3);
    assert.equal(linea.precioUnitario, PRECIO);
    assert.equal(await leerStock(db), 0);
    // Preventa apagada: lo que se imprime no tiene plazo prometido.
    assert.equal("fechaPrometida" in guardado, false);
  });

  it("preventa prendida: la fecha sólo si hay algo para imprimir", async () => {
    const fecha = Timestamp.fromDate(new Date("2027-02-10T00:00:00Z"));
    await sembrarConfig(db, {preventa: {activa: true, fechaEntrega: fecha}});
    await sembrarProducto(db, PRODUCTO, {stock: 1});

    // Sólo lo que ya está impreso: sin fecha (control negativo).
    const impreso = await crear(compra());
    assert.equal("fechaPrometida" in (await leerPedido(impreso.pedidoId)), false);

    // Sin stock, algo se imprime: lleva la fecha de la preventa (control positivo).
    const aImprimir = await crear(compra());
    const guardado = await leerPedido(aImprimir.pedidoId);
    assert.equal(guardado.lineas[0].aImprimir, 1);
    assert.equal(guardado.fechaPrometida.toMillis(), fecha.toMillis());
  });

  it("cambia el precio después de comprar: el pedido de ayer conserva el suyo", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    const respuesta = await crear(compra());

    await db
      .collection("productos")
      .doc(PRODUCTO)
      .update({[`variantes.${VARIANTE}.precio`]: PRECIO * 2});

    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.lineas[0].precioUnitario, PRECIO);
    // Control: el producto sí cambió, y un pedido nuevo toma el precio nuevo.
    const nuevo = await crear(compra());
    assert.equal((await leerPedido(nuevo.pedidoId)).lineas[0].precioUnitario, PRECIO * 2);
  });

  it("un producto o una variante apagados se rechazan sin tocar el stock", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 4, activo: false});
    await rechazaLlamada(crear(compra()), "failed-precondition", "producto_apagado");
    await sembrarProducto(db, PRODUCTO, {stock: 4, varianteActiva: false});
    await rechazaLlamada(crear(compra()), "failed-precondition", "variante_apagada");
    assert.equal(await leerStock(db), 4);
    assert.equal(await contar(db, "pedidos"), 0);

    await sembrarProducto(db, PRODUCTO, {stock: 4}); // control positivo
    await crear(compra());
    assert.equal(await leerStock(db), 3);
  });

  it("un cupón de un solo uso: el segundo pedido se rechaza y no aparta stock", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    await db.collection("cupones").doc("UNICO").set({
      descuento: {tipo: "monto", monto: 1000},
      activo: true,
      usosMaximos: 1,
      usosReservados: 0,
    });

    const primero = await crear(compra({cupon: "UNICO"}));
    assert.equal((await leerPedido(primero.pedidoId)).descuentos[0].codigo, "UNICO");
    assert.equal(await leerStock(db), 4);

    await rechazaLlamada(crear(compra({cupon: "UNICO"})), "failed-precondition", "cupon_invalido");
    await rechazaLlamada(crear(compra({cupon: "NO-EXISTE"})), "failed-precondition", "cupon_invalido");
    assert.equal(await leerStock(db), 4);
    assert.equal((await db.collection("cupones").doc("UNICO").get()).get("usosReservados"), 1);
  });
});

describe("crearPedido: los relojes y el medio de pago", () => {
  it("transferencia: reserva y pedido vencen a las 72 horas, y el stock baja", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    const respuesta = await crear(compra());

    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.reservaVenceEn.toMillis(), AHORA + 72 * HORA);
    assert.equal(guardado.venceEn.toMillis(), AHORA + 72 * HORA);
    assert.equal(guardado.reservaActiva, true);
    assert.equal(guardado.estado, "esperando_pago");
    assert.equal(guardado.requiereRevision, false);
    assert.equal(respuesta.venceEn, new Date(AHORA + 72 * HORA).toISOString());
    assert.equal(await leerStock(db), 1);
  });

  it("Mercado Pago con plazos: la reserva vence a los 15 minutos y el pedido más tarde", async () => {
    await sembrarConfig(db, {
      plazos: {
        transferencia: {reservaMinutos: 4320, pedidoMinutos: 4320},
        mercadopago: {reservaMinutos: 15, pedidoMinutos: 1440},
      },
    });
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    const respuesta = await crear(compra({medioPago: "mercadopago"}));

    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.reservaVenceEn.toMillis(), AHORA + 15 * MINUTO);
    assert.equal(guardado.venceEn.toMillis(), AHORA + 1440 * MINUTO);
    assert.equal(await leerStock(db), 1);
  });

  it("Mercado Pago sin plazos cargados: se rechaza y no se escribe nada", async () => {
    await sembrarConfig(db); // sólo la transferencia tiene plazos
    await sembrarProducto(db, PRODUCTO, {stock: 2});

    await rechazaLlamada(crear(compra({medioPago: "mercadopago"})), "failed-precondition", "plazos_no_cargados");
    assert.equal(await leerStock(db), 2);
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal(await contar(db, "idempotencia"), 0);
    assert.equal(await contar(db, "contadores"), 0);

    await crear(compra()); // control positivo: la transferencia, con sus plazos, anda
    assert.equal(await leerStock(db), 1);
  });

  it("sin config/tienda no hay plazos: se rechaza (falla cerrado)", async () => {
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    await rechazaLlamada(crear(compra()), "failed-precondition", "plazos_no_cargados");
    assert.equal(await leerStock(db), 2);
    assert.equal(await contar(db, "pedidos"), 0);
  });
});

describe("crearPedido: App Check", () => {
  it("sin App Check se rechaza sin crear pedido ni apartar stock", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 2});

    await rechazaLlamada(crear(compra(), SIN_APP_CHECK), "failed-precondition");
    assert.equal(await leerStock(db), 2);
    for (const coleccion of ["pedidos", "idempotencia", "contadores"]) {
      assert.equal(await contar(db, coleccion), 0, coleccion);
    }

    await crear(compra(), CON_APP_CHECK); // control positivo
    assert.equal(await leerStock(db), 1);
  });
});

describe("crearPedido: el envío", () => {
  it("con el cotizador de producción: a convenir se acepta en cero; sucursal y domicilio se rechazan", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 3});

    // Es el de producción sin tabla ni `config/envios` cargados; con ellos, en envios.test.ts.
    const deProduccion = new CotizadorAndreani(() => db);
    // Control negativo: el domicilio no se puede cotizar, y no se escribe nada.
    await rechazaLlamada(crear(compra(), CON_APP_CHECK, deProduccion), "failed-precondition", "envio_no_cotizable");
    assert.equal(await leerStock(db), 3);
    assert.equal(await contar(db, "pedidos"), 0);

    // Control positivo: a convenir cuesta cero y queda dicho con qué se cotizó.
    const respuesta = await crear(compra({envio: {modo: "a_convenir"}}), CON_APP_CHECK, deProduccion);
    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.costoEnvio, 0);
    assert.equal(guardado.total, PRECIO);
    assert.equal(guardado.envio.modo, "a_convenir");
    assert.equal(guardado.envio.cotizacion.fuente, "a_convenir");
  });

  it("a sucursal: el pedido guarda el punto de retiro entero", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 3});
    const puntoRetiro = {
      tipo: "sucursal",
      id: "suc-prueba-1",
      nombre: "Sucursal de Prueba",
      direccion: "Calle de Prueba 456, Ciudad de Prueba",
      horario: "Lunes a viernes de 9 a 17",
    };
    const respuesta = await crear(compra({envio: {modo: "sucursal", puntoRetiro}}));
    const guardado = await leerPedido(respuesta.pedidoId);
    assert.deepEqual(guardado.envio.puntoRetiro, puntoRetiro);
    assert.equal(guardado.envio.modo, "sucursal");
    assert.equal("direccion" in guardado.envio, false);
  });
});

describe("crearPedido: concurrencia", () => {
  it("dos pedidos a la vez por la última unidad de una limitada: se crea uno, el stock queda en 0", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 1, limitada: true});

    const resultados = await resolverTodas([crear(compra()), crear(compra())]);
    const creados = resultados.filter((r) => r.ok);
    const rechazados = resultados.filter((r) => !r.ok);
    assert.equal(creados.length, 1);
    assert.equal(rechazados.length, 1);
    for (const r of rechazados) {
      if (!r.ok) await rechazaLlamada(Promise.reject(r.error), "failed-precondition", "sin_stock_limitada");
    }
    assert.equal(await leerStock(db), 0); // control: nunca -1
    assert.equal(await contar(db, "pedidos"), 1);
  });

  it("cuatro pedidos a la vez por una unidad de una limitada: pasa exactamente uno", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 1, limitada: true});

    const resultados = await resolverTodas([crear(compra()), crear(compra()), crear(compra()), crear(compra())]);
    assert.equal(resultados.filter((r) => r.ok).length, 1);
    for (const r of resultados) {
      if (!r.ok) await rechazaLlamada(Promise.reject(r.error), "failed-precondition", "sin_stock_limitada");
    }
    assert.equal(await leerStock(db), 0);
    assert.equal(await contar(db, "pedidos"), 1);
  });

  it("dos pedidos a la vez por la última unidad de una NO limitada: los dos pasan, uno se imprime y el stock no baja de 0", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 1, limitada: false});

    const resultados = await resolverTodas([crear(compra()), crear(compra())]);
    assert.equal(resultados.filter((r) => r.ok).length, 2);
    assert.equal(await leerStock(db), 0);
    const lineas = (await db.collection("pedidos").get()).docs.map((d) => d.get("lineas")[0] as {deStock: number; aImprimir: number});
    assert.deepEqual(lineas.map((l) => l.deStock).sort(), [0, 1]);
    assert.deepEqual(lineas.map((l) => l.aImprimir).sort(), [0, 1]);
  });

  it("pedidos a la vez reciben números distintos y el contador los cuenta", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 20});

    const resultados = await resolverTodas([1, 2, 3, 4, 5].map(() => crear(compra())));
    const numeros = resultados.map((r) => (r.ok ? r.valor.numero : "FALLÓ"));
    assert.equal(new Set(numeros).size, 5, `números repetidos o fallidos: ${numeros.join(", ")}`);
    assert.deepEqual([...numeros].sort(), ["Z-0001", "Z-0002", "Z-0003", "Z-0004", "Z-0005"]);
    assert.equal((await db.collection("contadores").doc("pedidos").get()).get("ultimo"), 5);
    assert.equal(await leerStock(db), 15);
  });
});

describe("crearPedido: idempotencia", () => {
  it("la misma clave en serie: un pedido, el stock baja una vez y el mismo link", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    const datos = compra();

    const primera = await crear(datos);
    // La segunda llamada no cotiza: la clave se mira ANTES del costo del envío.
    const segunda = await crear(datos, CON_APP_CHECK, cotizadorProhibido);

    assert.equal(segunda.pedidoId, primera.pedidoId);
    assert.equal(segunda.token, primera.token);
    assert.deepEqual(segunda, primera);
    assert.equal(await contar(db, "pedidos"), 1);
    assert.equal(await leerStock(db), 4);
    assert.equal((await db.collection("contadores").doc("pedidos").get()).get("ultimo"), 1);

    // Control negativo: otra clave es otra compra, con otro pedido y otro link.
    const otra = await crear(compra());
    assert.notEqual(otra.pedidoId, primera.pedidoId);
    assert.notEqual(otra.token, primera.token);
    assert.equal(await contar(db, "pedidos"), 2);
    assert.equal(await leerStock(db), 3);
  });

  it("la misma clave a la vez: un pedido, el stock baja una vez y las dos respuestas traen el mismo link", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    const datos = compra();

    const resultados = await resolverTodas([crear(datos), crear(datos), crear(datos)]);
    const respuestas = resultados.map((r) => {
      assert.ok(r.ok, "las tres llamadas tienen que responder");
      return r.ok ? r.valor : undefined;
    });
    const primera = existe(respuestas[0], "la primera respuesta");
    for (const respuesta of respuestas) {
      assert.deepEqual(respuesta, primera);
    }
    assert.equal(await contar(db, "pedidos"), 1);
    assert.equal(await contar(db, "idempotencia"), 1);
    assert.equal(await leerStock(db), 4);
    assert.equal((await db.collection("contadores").doc("pedidos").get()).get("ultimo"), 1);
  });

  it("la misma clave con OTRO carrito se rechaza y no devuelve el pedido ni el token del primero", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    const datos = compra();
    const primera = await crear(datos);

    // Control positivo: la misma clave y los mismos datos devuelven lo mismo (y siguen devolviéndolo).
    assert.deepEqual(await crear(datos), primera);

    // Cada cambio de lo que se compra, con la MISMA clave, es otra compra: se rechaza.
    const cambios: Record<string, Record<string, unknown>> = {
      "otra cantidad": {lineas: [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 2}]},
      "otro medio de pago": {medioPago: "mercadopago"},
      "otro envío": {envio: {modo: "a_convenir"}},
      "otro comprador": {comprador: {...(datos.comprador as object), email: "otra-persona@example.com"}},
      "con cupón": {cupon: "CUALQUIERA"},
    };
    for (const [nombre, cambio] of Object.entries(cambios)) {
      const rechazo = await rechazoDe(crear({...datos, ...cambio}));
      assert.equal(rechazo.code, "failed-precondition", nombre);
      assert.deepEqual(rechazo.details, {codigo: "clave_reutilizada"}, nombre);
      // Control negativo: nada del primer pedido viaja en el rechazo.
      const texto = JSON.stringify(rechazo);
      assert.equal(texto.includes(primera.token), false, `${nombre}: el token no puede viajar`);
      assert.equal(texto.includes(primera.pedidoId), false, `${nombre}: el id del pedido no puede viajar`);
      assert.equal(texto.includes(primera.numero), false, `${nombre}: el número no puede viajar`);
    }

    // Y no se tocó nada: un pedido, el stock bajó una sola vez, la clave sigue siendo la del primero.
    assert.equal(await contar(db, "pedidos"), 1);
    assert.equal(await contar(db, "idempotencia"), 1);
    assert.equal(await leerStock(db), 4);
    assert.deepEqual(await crear(datos), primera);
  });

  it("la misma clave a la vez con carritos distintos: pasa uno solo y el otro se rechaza sin ver al primero", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    const unaUnidad = compra();
    const dosUnidades = {...unaUnidad, lineas: [{productoId: PRODUCTO, varianteId: VARIANTE, cantidad: 2}]};

    const resultados = await resolverTodas([crear(unaUnidad), crear(dosUnidades)]);
    const creados = resultados.filter((r) => r.ok);
    assert.equal(creados.length, 1);
    for (const r of resultados) {
      if (!r.ok) await rechazaLlamada(Promise.reject(r.error), "failed-precondition", "clave_reutilizada");
    }
    assert.equal(await contar(db, "pedidos"), 1);
    assert.equal(await contar(db, "idempotencia"), 1);
  });

  it("una clave de poca entropía se rechaza en el esquema, y un UUID (con o sin guiones) pasa", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});

    for (const clave of ["aaaaaaaaaaaaaaaa", "corta", "una clave con espacios 123456", "a".repeat(21)]) {
      await rechazaLlamada(crear(compra({claveIdempotencia: clave})), "invalid-argument");
    }
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal(await contar(db, "idempotencia"), 0);

    // Control positivo: formatos reales.
    await crear(compra({claveIdempotencia: randomUUID()}));
    await crear(compra({claveIdempotencia: randomUUID().replaceAll("-", "")}));
    await crear(compra({claveIdempotencia: randomBytes(16).toString("base64url")}));
    assert.equal(await contar(db, "pedidos"), 3);
  });
});

describe("crearPedido: el DNI", () => {
  const COMPRADOR = {nombre: "Ana", apellido: "De Prueba", email: "comprador@example.com", whatsapp: "+54 9 11 5555 0000"};
  const DOMICILIO = {
    calle: "Calle de Prueba",
    numero: "123",
    localidad: "Ciudad de Prueba",
    provincia: "Provincia de Prueba",
    cp: "1000",
  };

  it("a convenir, o sin correo, con DNI: se rechaza y no se guarda nada", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 3});
    const conDni = {...COMPRADOR, dni: "30111222"};

    await rechazaLlamada(crear(compra({envio: {modo: "a_convenir"}, comprador: conDni})), "invalid-argument");
    await rechazaLlamada(crear(compra({envio: {modo: "domicilio", direccion: DOMICILIO}, comprador: conDni})), "invalid-argument");
    await rechazaLlamada(
      crear(compra({envio: {modo: "domicilio", correo: "correo_argentino", direccion: DOMICILIO}, comprador: conDni})),
      "invalid-argument",
    );
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal(await leerStock(db), 3);

    // Control positivo: los mismos envíos, sin DNI, se crean y el pedido no tiene DNI.
    const respuesta = await crear(compra({envio: {modo: "a_convenir"}, comprador: COMPRADOR}));
    assert.equal("dni" in (await leerPedido(respuesta.pedidoId)).comprador, false);
  });

  it("por Andreani el DNI se pide y se guarda; sin él se rechaza", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 3});
    const envio = {modo: "domicilio", correo: "andreani", direccion: DOMICILIO};

    // Control negativo: Andreani sin DNI.
    await rechazaLlamada(crear(compra({envio, comprador: COMPRADOR})), "invalid-argument");
    assert.equal(await contar(db, "pedidos"), 0);

    // Control positivo: con DNI queda en el pedido (y sólo ahí: no viaja en la respuesta).
    const respuesta = await crear(compra({envio, comprador: {...COMPRADOR, dni: "30111222"}}));
    const guardado = await leerPedido(respuesta.pedidoId);
    assert.equal(guardado.comprador.dni, "30111222");
    assert.equal(guardado.envio.correo, "andreani");
    assert.equal(JSON.stringify(respuesta).includes("30111222"), false);
  });
});

describe("crearPedido: el cupón no cuenta qué códigos existen", () => {
  it("inexistente, apagado, futuro, vencido y agotado dan EXACTAMENTE el mismo rechazo", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 10});
    const base = {descuento: {tipo: "monto", monto: 1000}, activo: true, usosReservados: 0};
    await db.collection("cupones").doc("APAGADO").set({...base, activo: false});
    await db.collection("cupones").doc("FUTURO").set({...base, desde: Timestamp.fromMillis(AHORA + 30 * DIA)});
    await db.collection("cupones").doc("VENCIDO").set({...base, hasta: Timestamp.fromMillis(AHORA - DIA)});
    await db.collection("cupones").doc("AGOTADO").set({...base, usosMaximos: 1, usosReservados: 1});
    await db.collection("cupones").doc("VIGENTE").set(base);

    const rechazos: Awaited<ReturnType<typeof rechazoDe>>[] = [];
    for (const codigo of ["NO-EXISTE", "APAGADO", "FUTURO", "VENCIDO", "AGOTADO"]) {
      rechazos.push(await rechazoDe(crear(compra({cupon: codigo}))));
    }
    // Control: es un rechazo del cupón (y no otra cosa) y no dice el motivo.
    assert.equal(rechazos[0].code, "failed-precondition");
    assert.deepEqual(rechazos[0].details, {codigo: "cupon_invalido"});
    for (const rechazo of rechazos) {
      assert.deepStrictEqual(rechazo, rechazos[0]);
    }
    assert.equal(await contar(db, "pedidos"), 0);
    assert.equal(await leerStock(db), 10);

    // Control positivo: un cupón vigente sí se aplica (el rechazo no era "todo cupón falla").
    const respuesta = await crear(compra({cupon: "VIGENTE"}));
    assert.equal((await leerPedido(respuesta.pedidoId)).descuentos[0].codigo, "VIGENTE");
  });
});

describe("crearPedido: la cotización del envío", () => {
  it("cada llamada cotiza UNA vez, aunque la transacción se repita por contención", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 20});

    // Un cotizador por llamada, para contar cuántas veces cotizó cada una.
    const cotizadores = [1, 2, 3, 4, 5].map(() => new CotizadorFalso({costoBase: ENVIO}));
    const resultados = await resolverTodas(cotizadores.map((cotizador) => crear(compra(), CON_APP_CHECK, cotizador)));
    assert.equal(resultados.filter((r) => r.ok).length, 5);
    assert.equal(await contar(db, "pedidos"), 5);
    for (const [i, cotizador] of cotizadores.entries()) {
      assert.equal(cotizador.llamadas.length, 1, `la llamada ${i} cotizó ${cotizador.llamadas.length} veces`);
    }
  });

  it("si otro pedido toca el contador mientras se cotiza, la cotización no se repite", { timeout: 30000 }, async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});

    // El cotizador hace lo que haría una llamada lenta con un pedido ajeno en el medio:
    // adelanta el contador. Cotizando DENTRO de la transacción, eso la hacía repetirse
    // (y volver a cotizar); cotizando afuera, la transacción todavía no empezó.
    const falso = new CotizadorFalso({costoBase: ENVIO});
    const conPedidoAjeno: Cotizador = {
      async cotizar(entrada) {
        await db.collection("contadores").doc("pedidos").set({ultimo: 7});
        return falso.cotizar(entrada);
      },
    };
    const respuesta = await crear(compra(), CON_APP_CHECK, conPedidoAjeno);
    assert.equal(falso.llamadas.length, 1);
    assert.equal(respuesta.numero, "Z-0008");
    assert.equal((await db.collection("contadores").doc("pedidos").get()).get("ultimo"), 8);
  });

  it("una clave que ya existe no cotiza ni una vez, ni con otros datos", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});
    const datos = compra();
    await crear(datos);

    const falso = new CotizadorFalso({costoBase: ENVIO});
    await crear(datos, CON_APP_CHECK, falso);
    await rechazaLlamada(crear({...datos, medioPago: "mercadopago"}, CON_APP_CHECK, falso), "failed-precondition", "clave_reutilizada");
    assert.equal(falso.llamadas.length, 0);
  });

  it("si cambian el peso o las medidas mientras se cotiza, se cotiza de nuevo con lo vigente", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 5});

    const falso = new CotizadorFalso({costoBase: ENVIO});
    let primera = true;
    const conCambioEnElMedio: Cotizador = {
      async cotizar(entrada) {
        if (primera) {
          primera = false;
          await db
            .collection("productos")
            .doc(PRODUCTO)
            .update({[`variantes.${VARIANTE}.pesoGramos`]: 250});
        }
        return falso.cotizar(entrada);
      },
    };
    const respuesta = await crear(compra(), CON_APP_CHECK, conCambioEnElMedio);
    // Dos cotizaciones: la primera con las líneas viejas (sin peso) y la segunda con el peso nuevo.
    assert.equal(falso.llamadas.length, 2);
    assert.equal(falso.llamadas[0].lineas[0].pesoGramos, undefined);
    assert.equal(falso.llamadas[1].lineas[0].pesoGramos, 250);
    assert.ok(respuesta.pedidoId);
    assert.equal(await contar(db, "pedidos"), 1);
  });
});

describe("crearPedido: el token de seguimiento", () => {
  it("el pedido guarda el hash y NO el token en claro", async () => {
    await sembrarConfig(db);
    await sembrarProducto(db, PRODUCTO, {stock: 2});
    const respuesta = await crear(compra());

    const guardado = await leerPedido(respuesta.pedidoId);
    // Control positivo: el hash del token que recibió quien compró está guardado.
    assert.equal(guardado.seguimientoHash, hashDeToken(respuesta.token));
    assert.match(guardado.seguimientoHash, /^[0-9a-f]{64}$/);

    // Control negativo: el token en claro no está en ningún lado del pedido ni de su historial.
    assert.equal(JSON.stringify(guardado).includes(respuesta.token), false);
    const transiciones = await db.collection("pedidos").doc(respuesta.pedidoId).collection("transiciones").get();
    assert.equal(transiciones.size, 1);
    assert.equal(JSON.stringify(transiciones.docs[0].data()).includes(respuesta.token), false);
    assert.equal(transiciones.docs[0].get("de"), null);
    assert.equal(transiciones.docs[0].get("a"), "esperando_pago");

    // El token sí vive en `idempotencia/{clave}` (ninguna regla deja leerla), con su vencimiento para el TTL.
    const clave = (await db.collection("idempotencia").get()).docs[0];
    assert.equal(clave.get("respuesta.token"), respuesta.token);
    assert.equal((clave.get("expiraEn") as Timestamp).toMillis(), AHORA + 24 * HORA);
  });
});
