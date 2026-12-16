// Tests del contrato (packages/contratos, copiado a ./contratos). Corren en CI
// con `npm test` (node:test), compilados a lib/ por tsc.
//
// Regla de estos tests: cada rechazo lleva su CONTROL POSITIVO (el mismo caso,
// bien formado, pasa) y se mira que el rechazo sea POR LA RAZÓN que se prueba
// (el campo de más, la ruta del error), no por cualquier otra cosa.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ajusteStock,
  cambioDeEstado,
  chancesSuman100,
  configTienda,
  estadoPedido,
  pedido,
  pedidoSeguimiento,
  producto,
  productoEntrada,
  respuestaSeguimiento,
  solicitudCompra,
  versionPublica,
  type RespuestaSeguimiento,
} from "./contratos/index.js";

// --- Ayudas ------------------------------------------------------------------

type Hallazgo = { code: string; path: PropertyKey[]; keys?: string[] };
type Resultado = { success: boolean; error?: { issues: readonly unknown[] } };

function hallazgosDe(resultado: Resultado): Hallazgo[] {
  assert.equal(resultado.success, false, "tendría que haberse rechazado y pasó");
  return (resultado.error?.issues ?? []) as Hallazgo[];
}

/** Rechazado porque llegó un campo que el esquema no tiene (no porque otra cosa estuviera mal). */
function rechazaPorCampoDeMas(resultado: Resultado, campo: string) {
  const hay = hallazgosDe(resultado).some((h) => h.code === "unrecognized_keys" && h.keys?.includes(campo));
  assert.ok(hay, `tendría que rechazarse por el campo de más "${campo}"`);
}

/** Rechazado con un error en esa ruta, por ejemplo "comprador.email". */
function rechazaEn(resultado: Resultado, ruta: string) {
  const rutas = hallazgosDe(resultado).map((h) => h.path.join("."));
  assert.ok(rutas.includes(ruta), `tendría que rechazarse en "${ruta}", y se rechazó en: ${rutas.join(" | ")}`);
}

const ahora = { toMillis: () => 1800000000000 };

// --- Fixtures: todo inventado para el test, nada es un dato del negocio --------

const solicitudValida = () => ({
  lineas: [{ productoId: "figura-1", varianteId: "roja", cantidad: 2 }],
  medioPago: "transferencia",
  envio: {
    modo: "sucursal",
    correo: "correo_argentino",
    puntoRetiro: {
      tipo: "sucursal",
      id: "S-1",
      nombre: "Sucursal de prueba",
      direccion: "Calle Falsa 123",
      horario: "Lunes a viernes de 9 a 17",
    },
  },
  comprador: { nombre: "Ana", apellido: "Prueba", email: "ana@example.com", whatsapp: "+54 9 11 5555-0000" },
  claveIdempotencia: "3f2b8c1e-9a4d-4e67-8b15-c0d2a7e91f43",
});

const pedidoValido = () => ({
  numero: "Z-0001",
  estado: "esperando_pago",
  medioPago: "transferencia",
  comprador: { nombre: "Ana", apellido: "Prueba", email: "ana@example.com", whatsapp: "+54 9 11 5555-0000" },
  envio: { modo: "a_convenir", costo: 0, cotizacion: { fuente: "falsa", version: "test" } },
  lineas: [
    {
      productoId: "figura-1",
      varianteId: "roja",
      tipo: "figura",
      nombre: "Figura de prueba",
      precioUnitario: 1500000,
      cantidad: 3,
      deStock: 1,
      aImprimir: 2,
    },
  ],
  subtotal: 4500000,
  descuentos: [],
  costoEnvio: 0,
  total: 4500000,
  venceEn: ahora,
  reservaVenceEn: ahora,
  reservaActiva: true,
  requiereRevision: false,
  seguimientoHash: "a".repeat(64),
  creadoEn: ahora,
  actualizadoEn: ahora,
});

const cajaValida = () => ({
  tipo: "caja",
  nombre: "Caja sorpresa de prueba",
  slug: "caja-de-prueba",
  activo: true,
  limitada: false,
  fotos: [],
  variantes: { unica: { atributos: {}, activa: true, precio: 2000000 } },
  versiones: [
    { id: "v1", nombre: "Figura uno", chance: 50, secreta: false },
    { id: "v2", nombre: "Figura dos", chance: 45, secreta: false },
    { id: "v3", nombre: "La secreta", foto: "secreta.webp", chance: 5, secreta: true },
  ],
});

// --- La solicitud de compra (spec `pedidos`) ----------------------------------

describe("solicitudCompra", () => {
  it("una solicitud bien formada pasa (control positivo de todo lo que sigue)", () => {
    assert.equal(solicitudCompra.safeParse(solicitudValida()).success, true);
  });

  it("cantidad 0, no entera o negativa se rechaza, en la línea que corresponde", () => {
    for (const cantidad of [0, 1.5, -1]) {
      const s = solicitudValida();
      s.lineas[0] = { ...s.lineas[0], cantidad };
      rechazaEn(solicitudCompra.safeParse(s), "lineas.0.cantidad");
    }
    const grande = solicitudValida();
    grande.lineas[0] = { ...grande.lineas[0], cantidad: 5000 };
    assert.equal(solicitudCompra.safeParse(grande).success, true, "sin tope por persona (ADR 011, N13)");
  });

  it("un total, un precio o un costo de envío del navegador NO se ignora en silencio: se rechaza por campo de más", () => {
    rechazaPorCampoDeMas(solicitudCompra.safeParse({ ...solicitudValida(), total: 100 }), "total");
    rechazaPorCampoDeMas(solicitudCompra.safeParse({ ...solicitudValida(), subtotal: 100 }), "subtotal");

    const conPrecio = solicitudValida();
    conPrecio.lineas[0] = { ...conPrecio.lineas[0], precioUnitario: 100 } as (typeof conPrecio.lineas)[0];
    rechazaPorCampoDeMas(solicitudCompra.safeParse(conPrecio), "precioUnitario");

    const conCosto = { ...solicitudValida(), envio: { ...solicitudValida().envio, costo: 100 } };
    rechazaPorCampoDeMas(solicitudCompra.safeParse(conCosto), "costo");
  });

  it("un mail inválido se rechaza, y uno válido pasa", () => {
    for (const email of ["no-es-un-mail", "ana@", "", "ana@@example.com"]) {
      const s = solicitudValida();
      rechazaEn(solicitudCompra.safeParse({ ...s, comprador: { ...s.comprador, email } }), "comprador.email");
    }
  });

  it("sin WhatsApp (o con uno que no es un teléfono) se rechaza", () => {
    const { whatsapp: _quitado, ...sinWhatsapp } = solicitudValida().comprador;
    rechazaEn(solicitudCompra.safeParse({ ...solicitudValida(), comprador: sinWhatsapp }), "comprador.whatsapp");
    const s = solicitudValida();
    rechazaEn(
      solicitudCompra.safeParse({ ...s, comprador: { ...s.comprador, whatsapp: "hola" } }),
      "comprador.whatsapp",
    );
  });

  it("sin líneas, o con la misma variante en dos líneas, se rechaza", () => {
    rechazaEn(solicitudCompra.safeParse({ ...solicitudValida(), lineas: [] }), "lineas");
    const s = solicitudValida();
    rechazaEn(solicitudCompra.safeParse({ ...s, lineas: [s.lineas[0], s.lineas[0]] }), "lineas");
  });

  it("un medio de pago inventado y una clave de idempotencia corta se rechazan", () => {
    rechazaEn(solicitudCompra.safeParse({ ...solicitudValida(), medioPago: "bitcoin" }), "medioPago");
    rechazaEn(solicitudCompra.safeParse({ ...solicitudValida(), claveIdempotencia: "corta" }), "claveIdempotencia");
  });

  it("la clave de idempotencia pide 22 a 128 caracteres: una de 16 repetidos no pasa, un UUID y 16 bytes en base64url sí", () => {
    for (const claveIdempotencia of ["aaaaaaaaaaaaaaaa", "a".repeat(21), "a".repeat(129), "clave con espacios 1234567", "clave/con/barras/1234567"]) {
      rechazaEn(solicitudCompra.safeParse({ ...solicitudValida(), claveIdempotencia }), "claveIdempotencia");
    }
    for (const claveIdempotencia of [
      "3f2b8c1e-9a4d-4e67-8b15-c0d2a7e91f43", // UUID con guiones
      "3f2b8c1e9a4d4e678b15c0d2a7e91f43", // UUID sin guiones
      "q83vA2n_K0xWb-1ZtYhL9g", // 16 bytes en base64url (22 caracteres)
      "a".repeat(22),
      "a".repeat(128),
    ]) {
      assert.equal(solicitudCompra.safeParse({ ...solicitudValida(), claveIdempotencia }).success, true, claveIdempotencia);
    }
  });

  it("cada modo de envío pide lo suyo: a sucursal sin punto de retiro, o a domicilio sin dirección, se rechaza", () => {
    const base = solicitudValida();
    const { puntoRetiro: _punto, ...sinPunto } = base.envio;
    assert.equal(solicitudCompra.safeParse({ ...base, envio: sinPunto }).success, false);
    assert.equal(solicitudCompra.safeParse({ ...base, envio: { modo: "domicilio", correo: "correo_argentino" } }).success, false);

    const direccion = { calle: "Calle Falsa", numero: "123", localidad: "Ciudad", provincia: "Provincia", cp: "1234" };
    const domicilio = { ...base, envio: { modo: "domicilio", correo: "correo_argentino", direccion } };
    assert.equal(solicitudCompra.safeParse(domicilio).success, true);
    assert.equal(solicitudCompra.safeParse({ ...base, envio: { modo: "a_convenir" } }).success, true);
    // A domicilio con un punto de retiro de más: otro campo que no le corresponde.
    const mezcla = { ...base, envio: { ...domicilio.envio, puntoRetiro: base.envio.puntoRetiro } };
    rechazaPorCampoDeMas(solicitudCompra.safeParse(mezcla), "puntoRetiro");
  });

  it("el DNI se pide por Andreani, no se acepta por Correo Argentino", () => {
    const base = solicitudValida();
    const porAndreani = { ...base, envio: { ...base.envio, correo: "andreani" } };
    rechazaEn(solicitudCompra.safeParse(porAndreani), "comprador.dni");
    const conDni = { ...porAndreani, comprador: { ...base.comprador, dni: "12345678" } };
    assert.equal(solicitudCompra.safeParse(conDni).success, true);
    rechazaEn(
      solicitudCompra.safeParse({ ...base, comprador: { ...base.comprador, dni: "12345678" } }),
      "comprador.dni",
    );
  });

  it("el DNI se acepta SÓLO por Andreani: a convenir o sin correo, con DNI, se rechaza", () => {
    const base = solicitudValida();
    const comprador = { ...base.comprador, dni: "12345678" };
    // Control positivo: sin DNI, a convenir y sin correo pasa.
    assert.equal(solicitudCompra.safeParse({ ...base, envio: { modo: "a_convenir" } }).success, true);
    rechazaEn(solicitudCompra.safeParse({ ...base, envio: { modo: "a_convenir" }, comprador }), "comprador.dni");
    const direccion = { calle: "Calle Falsa", numero: "123", localidad: "Ciudad", provincia: "Provincia", cp: "1234" };
    rechazaEn(solicitudCompra.safeParse({ ...base, envio: { modo: "domicilio", direccion }, comprador }), "comprador.dni");
    // Andreani con DNI y a convenir con Andreani y DNI: el correo lo exige, pasa.
    const andreani = { ...base, envio: { modo: "a_convenir", correo: "andreani" }, comprador };
    assert.equal(solicitudCompra.safeParse(andreani).success, true);
  });
});

// --- El pedido y sus estados --------------------------------------------------

describe("pedido", () => {
  it("un pedido bien formado pasa", () => {
    assert.equal(pedido.safeParse(pedidoValido()).success, true);
  });

  it("los estados son los del ADR 011 más devuelto, y uno inventado no existe", () => {
    assert.deepEqual(
      [...estadoPedido.options].sort(),
      [
        "cancelado", "comprobante_recibido", "devuelto", "en_produccion", "entregado",
        "enviado", "esperando_pago", "listo", "pagado", "vencido",
      ],
    );
    assert.equal(estadoPedido.safeParse("devuelto").success, true);
    assert.equal(estadoPedido.safeParse("reembolsado").success, false);
  });

  it("deStock más aImprimir tiene que dar la cantidad", () => {
    const p = pedidoValido();
    p.lineas[0] = { ...p.lineas[0], deStock: 1, aImprimir: 1 };
    rechazaEn(pedido.safeParse(p), "lineas.0");
  });

  it("el hash de seguimiento tiene que ser un SHA-256: un token en claro se rechaza", () => {
    rechazaEn(pedido.safeParse({ ...pedidoValido(), seguimientoHash: "token-en-claro" }), "seguimientoHash");
  });

  it("los dos relojes admiten null (pedido firme) pero no faltar", () => {
    assert.equal(pedido.safeParse({ ...pedidoValido(), venceEn: null, reservaVenceEn: null }).success, true);
    const { venceEn: _quitado, ...sinReloj } = pedidoValido();
    rechazaEn(pedido.safeParse(sinReloj), "venceEn");
  });

  it("la plata es un entero: un precio con coma se rechaza", () => {
    rechazaEn(pedido.safeParse({ ...pedidoValido(), total: 4500000.5 }), "total");
  });
});

// --- Catálogo y cajas (spec `catalogo-y-stock`) -------------------------------

describe("productoEntrada (guardarProducto)", () => {
  it("una caja con chances que suman 100 pasa", () => {
    assert.equal(productoEntrada.safeParse(cajaValida()).success, true);
  });

  it("chances que suman 90 se rechazan", () => {
    const c = cajaValida();
    c.versiones[1] = { ...c.versiones[1], chance: 35 };
    assert.equal(productoEntrada.safeParse(c).success, false);
  });

  it("chances con decimales que suman 100 pasan, sin errores de coma flotante", () => {
    assert.equal(chancesSuman100([33.33, 33.33, 33.34]), true);
    assert.equal(chancesSuman100([0.1, 0.2, 99.7]), true);
    assert.equal(chancesSuman100([33.33, 33.33, 33.33]), false);
  });

  it("mandar `stock` en una variante se rechaza: el stock sólo lo toca ajustarStock", () => {
    const f = {
      tipo: "figura", nombre: "Figura", slug: "figura", activo: true, limitada: false, fotos: [],
      variantes: { roja: { atributos: { color: "rojo" }, activa: true, precio: 1500000 } },
    };
    assert.equal(productoEntrada.safeParse(f).success, true);
    const conStock = { ...f, variantes: { roja: { ...f.variantes.roja, stock: 99 } } };
    rechazaPorCampoDeMas(productoEntrada.safeParse(conStock), "stock");
  });

  it("un precio con coma, o en cero, se rechaza", () => {
    for (const precio of [1500000.5, 0]) {
      const c = cajaValida();
      c.variantes = { unica: { atributos: {}, activa: true, precio } };
      rechazaEn(productoEntrada.safeParse(c), "variantes.unica.precio");
    }
  });

  it("una figura con versiones, o un producto sin variantes, se rechaza", () => {
    const { versiones } = cajaValida();
    const figura = {
      tipo: "figura", nombre: "Figura", slug: "figura", activo: true, limitada: false, fotos: [],
      variantes: { roja: { atributos: {}, activa: true, precio: 1500000 } },
    };
    rechazaPorCampoDeMas(productoEntrada.safeParse({ ...figura, versiones }), "versiones");
    assert.equal(productoEntrada.safeParse({ ...figura, variantes: {} }).success, false);
  });
});

describe("producto (lo que se lee en público)", () => {
  const cajaPublica = () => ({
    ...cajaValida(),
    variantes: { unica: { atributos: {}, activa: true, precio: 2000000, stock: 0 } },
    versiones: [
      { id: "v1", nombre: "Figura uno", chance: 50, secreta: false },
      { id: "v2", nombre: "Figura dos", chance: 45, secreta: false },
      { id: "v3", chance: 5, secreta: true },
    ],
    creadoEn: ahora,
    actualizadoEn: ahora,
  });

  it("una caja con la secreta sin nombre ni foto pasa: se ve que hay una al 5 por ciento", () => {
    const leida = producto.safeParse(cajaPublica());
    assert.equal(leida.success, true);
  });

  it("una versión secreta con nombre o con foto en lo público se rechaza", () => {
    assert.equal(versionPublica.safeParse({ id: "v3", chance: 5, secreta: true }).success, true);
    rechazaPorCampoDeMas(versionPublica.safeParse({ id: "v3", chance: 5, secreta: true, nombre: "La secreta" }), "nombre");
    rechazaPorCampoDeMas(versionPublica.safeParse({ id: "v3", chance: 5, secreta: true, foto: "secreta.webp" }), "foto");
    const c = cajaPublica();
    c.versiones[2] = { id: "v3", nombre: "La secreta", chance: 5, secreta: true } as (typeof c.versiones)[2];
    assert.equal(producto.safeParse(c).success, false);
  });
});

// --- Las llamadas de la gestión -----------------------------------------------

describe("ajusteStock y cambioDeEstado", () => {
  it("ajustarStock: sumar y restar enteros pasa; cero y coma, no", () => {
    const base = { productoId: "figura-1", varianteId: "roja" };
    assert.equal(ajusteStock.safeParse({ ...base, delta: 3 }).success, true);
    assert.equal(ajusteStock.safeParse({ ...base, delta: -5 }).success, true);
    rechazaEn(ajusteStock.safeParse({ ...base, delta: 0 }), "delta");
    rechazaEn(ajusteStock.safeParse({ ...base, delta: 1.5 }), "delta");
  });

  it("cambiarEstado: cada acción pide lo suyo, y una acción inventada se rechaza", () => {
    assert.equal(cambioDeEstado.safeParse({ accion: "confirmar_transferencia", pedidoId: "p1", montoRecibido: 4500000 }).success, true);
    rechazaEn(cambioDeEstado.safeParse({ accion: "confirmar_transferencia", pedidoId: "p1" }), "montoRecibido");
    assert.equal(cambioDeEstado.safeParse({ accion: "cancelar", pedidoId: "p1", motivo: "arrepentimiento" }).success, true);
    rechazaEn(cambioDeEstado.safeParse({ accion: "cancelar", pedidoId: "p1" }), "motivo");
    assert.equal(cambioDeEstado.safeParse({ accion: "regalar", pedidoId: "p1" }).success, false);
    // Un admin no cambia el estado a mano: el destino lo decide la tabla, no el llamador.
    rechazaPorCampoDeMas(cambioDeEstado.safeParse({ accion: "marcar_listo", pedidoId: "p1", estado: "entregado" }), "estado");
  });
});

// --- El seguimiento: ningún dato personal (spec `seguimiento-y-arrepentimiento`) --

describe("respuestaSeguimiento", () => {
  const vista = () => ({
    numero: "Z-0001",
    estado: "pagado",
    lineas: [{ nombre: "Figura de prueba", tipo: "figura", cantidad: 2, deStock: 1, aImprimir: 1 }],
    fechas: { creadoEn: "2027-01-05T12:00:00Z" },
  });

  it("una respuesta con la lista blanca pasa, y la de 'no encontrado' es sólo { encontrado: false }", () => {
    assert.equal(respuestaSeguimiento.safeParse({ encontrado: true, pedido: vista() }).success, true);
    assert.equal(respuestaSeguimiento.safeParse({ encontrado: false }).success, true);
    rechazaPorCampoDeMas(respuestaSeguimiento.safeParse({ encontrado: false, motivo: "no existe" }), "motivo");
  });

  it("mail, teléfono, nombre, DNI, dirección o comprador en la respuesta se rechazan", () => {
    for (const dato of ["email", "whatsapp", "telefono", "nombre", "dni", "direccion", "comprador", "envio"]) {
      const respuesta = { encontrado: true, pedido: { ...vista(), [dato]: "dato personal" } };
      rechazaPorCampoDeMas(respuestaSeguimiento.safeParse(respuesta), dato);
    }
  });

  it("la lista blanca está fija: agregar un campo obliga a tocar este test", () => {
    assert.deepEqual(Object.keys(pedidoSeguimiento.shape), ["numero", "estado", "lineas", "fechas", "fechaPrometida", "codigoCorreo"]);
  });

  it("el tipo no tiene ningún dato personal (lo verifica tsc, en la compilación)", () => {
    function mirar(r: RespuestaSeguimiento): string {
      if (!r.encontrado) return "";
      // @ts-expect-error el pedido del seguimiento no tiene `email`
      const mail: unknown = r.pedido.email;
      // @ts-expect-error ni `comprador`
      const quien: unknown = r.pedido.comprador;
      return `${String(mail)}${String(quien)}`;
    }
    assert.equal(mirar({ encontrado: false }), "");
  });
});

// --- La configuración: la forma, sin ningún valor inventado ---------------------

describe("configTienda", () => {
  const sinValores = () => ({ plazos: {}, preventa: { activa: false, fechaEntrega: null } });

  it("una configuración vacía de valores es válida: nada se inventa, y faltar significa 'sin cargar'", () => {
    assert.equal(configTienda.safeParse(sinValores()).success, true);
  });

  it("una preventa prendida sin fecha se rechaza", () => {
    rechazaEn(configTienda.safeParse({ ...sinValores(), preventa: { activa: true, fechaEntrega: null } }), "preventa");
    assert.equal(configTienda.safeParse({ ...sinValores(), preventa: { activa: true, fechaEntrega: ahora } }).success, true);
  });

  it("un plazo cuya reserva dura más que el pedido se rechaza", () => {
    const con = (reservaMinutos: number) => ({ ...sinValores(), plazos: { mercadopago: { reservaMinutos, pedidoMinutos: 60 } } });
    assert.equal(configTienda.safeParse(con(15)).success, true);
    rechazaEn(configTienda.safeParse(con(90)), "plazos.mercadopago");
  });
});
