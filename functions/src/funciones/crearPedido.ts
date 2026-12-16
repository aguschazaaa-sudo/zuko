// crearPedido (tarea 5.1; spec `pedidos` y `catalogo-y-stock`; ADR 011, secciones
// 2, 3 y 8; ADR 004, reglas 1 y 4).
//
// El navegador manda QUÉ compra; el servidor calcula CUÁNTO. Todo pasa en UNA
// transacción: la clave de idempotencia, la config, los productos de las líneas,
// el cupón, el contador de números y la escritura del pedido, del stock y del
// cupón. O queda todo, o no queda nada.
//
// Orden de las lecturas: primero la clave de idempotencia (si ya existe se
// devuelve lo mismo y no se mira nada más, ni siquiera se cotiza el envío: spec
// `pedidos`, "La clave SHALL mirarse antes de comparar el costo de envío"), y
// después, de un solo `getAll`, todo lo demás. Las escrituras vienen al final.
//
// IDEMPOTENCIA Y EL TOKEN. El pedido guarda sólo el hash del token (ADR 011,
// sección 6), así que el token no se puede recuperar del pedido. Para devolver
// "el mismo link" en un reintento, la respuesta entera (con el token en claro)
// queda en `idempotencia/{clave}`: ninguna regla de Firestore deja leer esa
// colección (`firestore.rules`, y la spec `acceso-y-reglas`), así que sólo la
// leen las functions. Lleva `expiraEn` (24 horas) para que una política de TTL de
// Firestore la borre: el token en claro no tiene por qué quedarse en la base más
// que lo que dura un reintento. Si la política de TTL todavía no está activa, o
// el borrado se demora (Firestore puede tardar hasta un día más), el documento
// sigue respondiendo lo mismo: el vencimiento es sólo limpieza, nunca decide.
// Pasado el borrado, la misma clave crearía un pedido nuevo: a las 24 horas ya
// no es un reintento de una respuesta perdida.
//
// LA HUELLA. La clave sola no alcanza: quien la conozca (o la repita por error)
// podría mandar OTRO carrito y recibir el pedido y el token del primero. Por eso
// `idempotencia/{clave}` guarda también la huella (SHA-256) de la solicitud
// canónica, sin la clave misma. Un reintento con la misma clave y otra huella se
// rechaza con `clave_reutilizada` y NO devuelve nada del pedido guardado.
//
// LA COTIZACIÓN VA AFUERA DE LA TRANSACCIÓN. Un cotizador real hace I/O, y el
// callback de una transacción se repite (hasta 10 veces) ante contención: cotizar
// adentro repetiría esa I/O. Pero la cotización depende de peso y medidas de cada
// variante, que se leen en la transacción. Entonces: la transacción corre hasta
// donde necesita el costo (validando todo lo demás, sin escribir); si todavía no
// hay una cotización de ESAS líneas, aborta con `FaltaCotizar`, se cotiza una
// sola vez afuera y la transacción vuelve a correr con el resultado. Adentro se
// compara que las líneas a cotizar sean las mismas que se cotizaron: si el
// catálogo cambió en el medio, se cotiza de nuevo (hasta MAXIMO_COTIZACIONES).
// Una clave que ya existe nunca llega a cotizar. Costo en lecturas de Firestore:
// la primera pasada lee lo mismo que la segunda (N productos + 4 documentos), así
// que un pedido nuevo lee ~2x. Es un pedido por compra, no por visita.
//
// TODO(dato): el envío. Hoy no hay cotizador real (ADR 021, otro cambio). La
// envoltura usa `cotizadorProvisorio`: acepta sólo "a convenir" y rechaza
// sucursal y domicilio, antes que cobrar un envío inventado.

import {createHash} from "node:crypto";
import {Timestamp} from "firebase-admin/firestore";
import type {DocumentSnapshot, Firestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import {
  configTienda as esquemaConfig,
  cupon as esquemaCupon,
  pedido as esquemaPedido,
  producto as esquemaProducto,
  respuestaCrearPedido,
  solicitudCompra,
  transicion as esquemaTransicion,
  type ConfigTienda,
  type CompradorPedido,
  type Cotizacion,
  type Cupon,
  type EnvioPedido,
  type EnvioSolicitud,
  type Producto,
  type RespuestaCrearPedido,
  type SolicitudCompra,
} from "../contratos/index.js";
import {
  calcularFechaPrometida,
  calcularRelojes,
  calcularTotal,
  ErrorDeDominio,
  esIdReservado,
  evaluarCupon,
  partirLineas,
  resolverCostoDeEnvio,
  type CatalogoLeido,
  type Cotizador,
  type EntradaCotizador,
  type ItemACotizar,
  type ResultadoCotizacion,
} from "../dominio/index.js";
import {REGION, aErrorDeLlamada, contextoDe, exigirAppCheck} from "./comun/llamada.js";
import type {Contexto} from "./comun/llamada.js";
import {firestoreDeProduccion, sinIndefinidos} from "./comun/fase5-ayudas.js";
import {generarTokenSeguimiento, hashDeToken} from "./comun/token.js";

/** Cuánto vive `idempotencia/{clave}` antes de que el TTL la borre. Es técnico, no una regla del negocio. */
export const VIDA_IDEMPOTENCIA_MS = 24 * 60 * 60 * 1000;

/** Contra un conflicto de escritura entre pedidos (el contador es de todos): más intentos que los 5 de siempre. */
const INTENTOS_DE_TRANSACCION = 10;

export interface OpcionesCrearPedido {
  /** Quien calcula el costo del envío. En producción, `cotizadorProvisorio` hasta que exista el real. */
  cotizador: Cotizador;
  /** La hora, en milisegundos. Sólo los tests la fijan. */
  ahoraMs?: () => number;
}

/**
 * El cotizador de hoy: no hay tabla de envíos todavía (ADR 021 es otro cambio).
 *  - "A convenir": se acepta y cuesta cero; se arregla por WhatsApp (design.md,
 *    "Open Questions": si cobra cero o frena el pedido; `resolverCostoDeEnvio` ya
 *    elige cero).
 *  - Sucursal y domicilio: se rechazan. Un costo inventado sería plata mal cobrada.
 */
export const cotizadorProvisorio: Cotizador = {
  async cotizar(entrada: EntradaCotizador): Promise<ResultadoCotizacion> {
    if (entrada.envio.modo === "a_convenir") {
      return {tipo: "a_convenir", cotizacion: {fuente: "a_convenir", version: "sin-cotizador"}};
    }
    return {
      tipo: "error",
      codigo: "servicio_no_disponible",
      mensaje: "Todavía no se puede calcular el envío a sucursal ni a domicilio: elegí «a convenir».",
    };
  },
};

/** El código del cupón se usa como id de documento: una barra o un id reservado abrirían otra ruta. */
function codigoDeCuponLeible(codigo: string | undefined): string | undefined {
  if (codigo === undefined) return undefined;
  if (codigo.includes("/") || codigo === "." || codigo === ".." || esIdReservado(codigo)) return undefined;
  return codigo;
}

function leerConfig(snap: DocumentSnapshot): ConfigTienda {
  // Sin config no hay plazos, y `calcularRelojes` rechaza el medio de pago: falla cerrado.
  if (!snap.exists) {
    return {plazos: {}, preventa: {activa: false, fechaEntrega: null}};
  }
  const analisis = esquemaConfig.safeParse(snap.data());
  if (!analisis.success) {
    logger.error("config/tienda no cumple el contrato", {motivos: analisis.error.issues.length});
    throw new HttpsError("failed-precondition", "La configuración de la tienda está mal cargada.");
  }
  return analisis.data;
}

function leerCupon(snap: DocumentSnapshot | undefined): Cupon | undefined {
  if (snap === undefined || !snap.exists) return undefined;
  const analisis = esquemaCupon.safeParse(snap.data());
  // Un cupón mal cargado se trata como si no existiera: no se aplica un descuento que no se entiende.
  return analisis.success ? analisis.data : undefined;
}

function leerUltimoNumero(snap: DocumentSnapshot): number {
  const ultimo: unknown = snap.exists ? snap.get("ultimo") : 0;
  if (typeof ultimo !== "number" || !Number.isSafeInteger(ultimo) || ultimo < 0) {
    logger.error("contadores/pedidos tiene un valor que no es un entero");
    throw new HttpsError("internal", "Algo salió mal.");
  }
  return ultimo;
}

function respuestaGuardada(datos: unknown): RespuestaCrearPedido {
  const contenido =
    typeof datos === "object" && datos !== null ? (datos as {respuesta?: unknown}).respuesta : undefined;
  const analisis = respuestaCrearPedido.safeParse(contenido);
  if (!analisis.success) {
    logger.error("Un documento de idempotencia no tiene una respuesta válida");
    throw new HttpsError("internal", "Algo salió mal.");
  }
  return analisis.data;
}

/** Lo que el pedido guarda del envío: lo que eligió quien compra, más el costo y con qué se cotizó. */
function envioDelPedido(envio: EnvioSolicitud, costo: number, cotizacion: Cotizacion): EnvioPedido {
  const base = {
    modo: envio.modo,
    ...(envio.correo !== undefined ? {correo: envio.correo} : {}),
    costo,
    cotizacion,
  };
  if (envio.modo === "sucursal") {
    return {...base, puntoRetiro: envio.puntoRetiro};
  }
  if (envio.modo === "domicilio") {
    return {...base, direccion: envio.direccion};
  }
  return envio.direccion !== undefined ? {...base, direccion: envio.direccion} : base;
}

function esYaExiste(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const codigo = (error as {code?: unknown}).code;
  return codigo === 6 || codigo === "already-exists";
}

/** JSON con las claves ordenadas y sin `undefined`: la misma solicitud da siempre el mismo texto. */
function canonico(valor: unknown): string {
  if (Array.isArray(valor)) {
    return `[${valor.map((elemento) => canonico(elemento)).join(",")}]`;
  }
  if (typeof valor === "object" && valor !== null) {
    const objeto = valor as Record<string, unknown>;
    const claves = Object.keys(objeto)
      .filter((clave) => objeto[clave] !== undefined)
      // Por punto de código, no con localeCompare: la huella tiene que dar lo mismo en
      // cualquier máquina, y el orden de localeCompare depende del idioma del sistema.
      .sort((a, b) => Number(a > b) - Number(a < b));
    return `{${claves.map((clave) => `${JSON.stringify(clave)}:${canonico(objeto[clave])}`).join(",")}}`;
  }
  return JSON.stringify(valor) ?? "null";
}

/**
 * La huella de lo que se compra: SHA-256 de la solicitud ya validada y normalizada
 * (el esquema recorta espacios), sin la clave de idempotencia. Dos intentos de la
 * misma compra dan la misma huella; cualquier cambio de carrito, cupón, medio de
 * pago, envío o datos de quien compra, otra.
 */
export function huellaDeSolicitud(solicitud: SolicitudCompra): string {
  const {claveIdempotencia: _clave, ...compra} = solicitud;
  return createHash("sha256").update(canonico(compra)).digest("hex");
}

/**
 * Del comprador, sólo lo que el contrato del pedido admite, campo por campo.
 * El DNI se copia únicamente si el envío va por Andreani (el contrato de la
 * solicitud ya lo exige así; esto es el cinturón: un campo que se cuele no se guarda).
 */
function compradorDelPedido(solicitud: SolicitudCompra): CompradorPedido {
  const {nombre, apellido, email, whatsapp, dni} = solicitud.comprador;
  const comprador: CompradorPedido = {nombre, apellido, email, whatsapp};
  if (dni !== undefined && solicitud.envio.correo === "andreani") {
    comprador.dni = dni;
  }
  return comprador;
}

/** Las líneas tal como las ve el cotizador. Se arma igual cada vez: se compara por su JSON. */
function itemsParaCotizar(solicitud: SolicitudCompra, catalogo: Record<string, Producto | undefined>): ItemACotizar[] {
  return solicitud.lineas.map((linea) => {
    const variante = (catalogo[linea.productoId] as Producto).variantes[linea.varianteId];
    const item: ItemACotizar = {
      productoId: linea.productoId,
      varianteId: linea.varianteId,
      cantidad: linea.cantidad,
    };
    if (variante.pesoGramos !== undefined) item.pesoGramos = variante.pesoGramos;
    if (variante.medidasMm !== undefined) item.medidasMm = variante.medidasMm;
    return item;
  });
}

/** Una cotización ya hecha, con las líneas con las que se hizo. */
interface CotizacionPrevia {
  items: ItemACotizar[];
  resultado: ResultadoCotizacion;
}

/**
 * La transacción llegó al costo del envío sin una cotización de estas líneas. No es
 * un error de nadie: le pide a quien la corre que cotice afuera y la vuelva a correr.
 * Se aborta antes de escribir nada.
 */
class FaltaCotizar extends Error {
  constructor(readonly items: ItemACotizar[]) {
    super("Falta cotizar el envío");
  }
}

/** Tope técnico de cotizaciones por llamada: sólo se repite si el catálogo cambió en el medio. */
const MAXIMO_COTIZACIONES = 3;

/**
 * El núcleo: lo que llaman la envoltura y los tests. `datos` es lo que mandó el
 * navegador, sin validar.
 */
export async function crearPedidoNucleo(
  db: Firestore,
  ctx: Contexto,
  datos: unknown,
  opciones: OpcionesCrearPedido,
): Promise<RespuestaCrearPedido> {
  // 1. App Check, antes que nada: sin él no se lee ni se valida ni se escribe.
  exigirAppCheck(ctx);

  // 2. La entrada. El esquema es estricto: un campo de más (un `total`, un costo
  //    de envío) se rechaza entero en vez de ignorarse (contratos/solicitud.ts).
  const analisis = solicitudCompra.safeParse(datos);
  if (!analisis.success) {
    throw new HttpsError("invalid-argument", "La compra no es válida.", {
      motivos: analisis.error.issues.map((problema) => ({
        ruta: problema.path.map(String).join("."),
        mensaje: problema.message,
      })),
    });
  }
  const solicitud = analisis.data;
  if (esIdReservado(solicitud.claveIdempotencia)) {
    throw new HttpsError("invalid-argument", "La clave de idempotencia no es válida.");
  }

  const huella = huellaDeSolicitud(solicitud);

  const ejecutar = (cotizacionPrevia: CotizacionPrevia | undefined): Promise<RespuestaCrearPedido> =>
    db.runTransaction(
      async (tx) => {
        const ahoraMs = (opciones.ahoraMs ?? Date.now)();
        const ahora = Timestamp.fromMillis(ahoraMs);

        // 3. Idempotencia: lo primero que se mira. La misma clave con la misma
        //    huella es un reintento: se devuelve lo guardado. Con otra huella (o
        //    sin ninguna) es OTRA compra que quiere colarse por una clave ajena:
        //    se rechaza y no se devuelve nada del pedido ni el token.
        const refIdempotencia = db.collection("idempotencia").doc(solicitud.claveIdempotencia);
        const previa = await tx.get(refIdempotencia);
        if (previa.exists) {
          if (previa.get("huella") !== huella) {
            throw new HttpsError("failed-precondition", "Esa clave ya se usó en otra compra.", {
              codigo: "clave_reutilizada",
            });
          }
          return respuestaGuardada(previa.data());
        }

        // 4. Todas las lecturas, juntas y antes de escribir. Un id de producto
        //    reservado (`__x__`) no es un documento válido: se trata como inexistente.
        const idsProducto = [...new Set(solicitud.lineas.map((linea) => linea.productoId))];
        const idsLeibles = idsProducto.filter((id) => !esIdReservado(id));
        const codigoCupon = codigoDeCuponLeible(solicitud.cupon);
        const refConfig = db.collection("config").doc("tienda");
        const refContador = db.collection("contadores").doc("pedidos");
        const refsProducto = idsLeibles.map((id) => db.collection("productos").doc(id));
        const refCupon = codigoCupon === undefined ? undefined : db.collection("cupones").doc(codigoCupon);
        const lecturas = await tx.getAll(
          refConfig,
          refContador,
          ...refsProducto,
          ...(refCupon === undefined ? [] : [refCupon]),
        );
        const snapConfig = lecturas[0];
        const snapContador = lecturas[1];
        const snapCupon = refCupon === undefined ? undefined : lecturas[lecturas.length - 1];

        // `Object.create(null)`: un id como "__proto__" cumple la regla de ids
        // y en un objeto común cambiaría el prototipo en vez de ser una clave.
        const catalogo: Record<string, Producto | undefined> = Object.create(null);
        idsLeibles.forEach((id, i) => {
          const snap = lecturas[2 + i];
          if (!snap.exists) return;
          const leido = esquemaProducto.safeParse(snap.data());
          if (!leido.success) {
            logger.error("Un producto no cumple el contrato", {productoId: id});
            throw new HttpsError("failed-precondition", `El producto ${id} está mal cargado.`);
          }
          catalogo[id] = leido.data;
        });

        const config = leerConfig(snapConfig);
        const cuponLeido = leerCupon(snapCupon);
        const ultimoNumero = leerUltimoNumero(snapContador);

        // 5. Las decisiones. Cualquier rechazo acá aborta sin haber escrito nada.
        if (solicitud.cupon !== undefined) {
          const evaluacion = evaluarCupon(cuponLeido, ahoraMs);
          if (!evaluacion.vale) {
            // Inexistente, apagado, todavía no vigente, vencido o sin usos: la MISMA
            // respuesta para todos. El motivo diría qué códigos existen (un código
            // "todavia_no" es un cupón de una campaña que se está por lanzar).
            throw new HttpsError("failed-precondition", "El cupón no se puede usar.", {
              codigo: "cupon_invalido",
            });
          }
        }

        const relojes = calcularRelojes(solicitud.medioPago, config.plazos, ahoraMs);
        const partidas = partirLineas(solicitud.lineas, catalogo as CatalogoLeido);

        // El costo del envío. La cotización se hace AFUERA de la transacción (ver el
        // encabezado): acá sólo se usa, y sólo si es de estas mismas líneas.
        const itemsACotizar = itemsParaCotizar(solicitud, catalogo);
        if (
          cotizacionPrevia === undefined ||
          JSON.stringify(cotizacionPrevia.items) !== JSON.stringify(itemsACotizar)
        ) {
          throw new FaltaCotizar(itemsACotizar);
        }
        const cotizado = resolverCostoDeEnvio(cotizacionPrevia.resultado);

        const desglose = calcularTotal(
          {
            subtotal: partidas.subtotal,
            costoEnvio: cotizado.costo,
            medioPago: solicitud.medioPago,
            cupon:
              solicitud.cupon !== undefined && cuponLeido !== undefined
                ? {codigo: solicitud.cupon, descuento: cuponLeido.descuento}
                : undefined,
          },
          config,
        );
        const fechaPrometidaMs = calcularFechaPrometida(config.preventa, partidas.lineas);

        // 6. El stock nuevo de cada variante, calculado sobre lo que esta transacción leyó.
        const camposDeStock: Record<string, Record<string, number>> = Object.create(null);
        for (const movimiento of partidas.tomarDeStock) {
          const actual = (catalogo[movimiento.productoId] as Producto).variantes[movimiento.varianteId].stock;
          const nuevo = actual - movimiento.cantidad;
          if (!Number.isSafeInteger(nuevo) || nuevo < 0) {
            throw new ErrorDeDominio("stock_insuficiente", "El stock no alcanza.");
          }
          if (camposDeStock[movimiento.productoId] === undefined) {
            camposDeStock[movimiento.productoId] = {};
          }
          camposDeStock[movimiento.productoId][`variantes.${movimiento.varianteId}.stock`] = nuevo;
        }

        // 7. Los documentos, validados contra el contrato ANTES de escribir.
        const token = generarTokenSeguimiento();
        const refPedido = db.collection("pedidos").doc();
        const numero = `Z-${String(ultimoNumero + 1).padStart(4, "0")}`;
        const docPedido = sinIndefinidos({
          numero,
          estado: "esperando_pago" as const,
          medioPago: solicitud.medioPago,
          comprador: compradorDelPedido(solicitud),
          envio: envioDelPedido(solicitud.envio, cotizado.costo, cotizado.cotizacion),
          lineas: partidas.lineas,
          subtotal: desglose.subtotal,
          descuentos: desglose.descuentos,
          costoEnvio: desglose.costoEnvio,
          total: desglose.total,
          venceEn: Timestamp.fromMillis(relojes.venceEnMs),
          reservaVenceEn: Timestamp.fromMillis(relojes.reservaVenceEnMs),
          reservaActiva: true,
          requiereRevision: false,
          fechaPrometida: fechaPrometidaMs === undefined ? undefined : Timestamp.fromMillis(fechaPrometidaMs),
          seguimientoHash: hashDeToken(token),
          creadoEn: ahora,
          actualizadoEn: ahora,
        });
        const docTransicion = {de: null, a: "esperando_pago" as const, quien: "comprador", cuando: ahora};
        const respuesta = respuestaCrearPedido.parse({
          pedidoId: refPedido.id,
          numero,
          token,
          total: desglose.total,
          medioPago: solicitud.medioPago,
          venceEn: new Date(relojes.venceEnMs).toISOString(),
        });

        const pedidoValido = esquemaPedido.safeParse(docPedido);
        const transicionValida = esquemaTransicion.safeParse(docTransicion);
        if (!pedidoValido.success || !transicionValida.success) {
          // Es un error nuestro, no de quien compra: se registra qué campos, sin valores.
          logger.error("El pedido a escribir no cumple el contrato", {
            campos: [
              ...(pedidoValido.success ? [] : pedidoValido.error.issues.map((p) => p.path.map(String).join("."))),
              ...(transicionValida.success ? [] : transicionValida.error.issues.map((p) => `transicion.${p.path.map(String).join(".")}`)),
            ],
          });
          throw new HttpsError("internal", "Algo salió mal.");
        }

        // 8. Las escrituras, todas juntas al final.
        tx.create(refIdempotencia, {
          respuesta,
          huella,
          creadoEn: ahora,
          expiraEn: Timestamp.fromMillis(ahoraMs + VIDA_IDEMPOTENCIA_MS),
        });
        tx.create(refPedido, docPedido);
        tx.create(refPedido.collection("transiciones").doc(), docTransicion);
        tx.set(refContador, {ultimo: ultimoNumero + 1});
        for (const productoId of Object.keys(camposDeStock)) {
          tx.update(db.collection("productos").doc(productoId), camposDeStock[productoId]);
        }
        if (refCupon !== undefined && cuponLeido !== undefined) {
          tx.update(refCupon, {usosReservados: cuponLeido.usosReservados + 1});
        }

        return respuesta;
      },
      {maxAttempts: INTENTOS_DE_TRANSACCION},
    );

  const ejecutarConReintento = async (cotizacionPrevia: CotizacionPrevia | undefined): Promise<RespuestaCrearPedido> => {
    try {
      return await ejecutar(cotizacionPrevia);
    } catch (error) {
      if (!esYaExiste(error)) throw error;
    }
    // Dos llamadas con la misma clave a la vez: una crea `idempotencia/{clave}` y a la
    // otra le dice "ya existe". Se vuelve a correr y esta vez la ve, y devuelve lo mismo
    // (o la rechaza, si la huella es otra).
    return ejecutar(cotizacionPrevia);
  };

  let cotizacionPrevia: CotizacionPrevia | undefined;
  let cotizaciones = 0;
  for (;;) {
    try {
      return await ejecutarConReintento(cotizacionPrevia);
    } catch (error) {
      if (!(error instanceof FaltaCotizar)) throw error;
      if (cotizaciones >= MAXIMO_COTIZACIONES) {
        logger.error("El catálogo cambió en cada intento de cotizar el envío");
        throw new HttpsError("aborted", "El catálogo está cambiando. Probá de nuevo en un momento.");
      }
      cotizaciones += 1;
      cotizacionPrevia = {
        items: error.items,
        resultado: await opciones.cotizador.cotizar({envio: solicitud.envio, lineas: error.items}),
      };
    }
  }
}

/** La function que llama la tienda. App Check lo exige Firebase (`enforceAppCheck`) y otra vez el núcleo. */
export const crearPedido = onCall({region: REGION, enforceAppCheck: true}, async (req) => {
  try {
    return await crearPedidoNucleo(firestoreDeProduccion(), contextoDe(req), req.data, {
      cotizador: cotizadorProvisorio,
    });
  } catch (error) {
    throw aErrorDeLlamada(error);
  }
});
