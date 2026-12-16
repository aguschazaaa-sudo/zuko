// GENERADO desde packages/contratos/src/solicitud.ts: no editar a mano.
// Se regenera con: bash scripts/sincronizar_contratos.sh

// La solicitud de compra: lo que la tienda manda a `crearPedido` (spec `pedidos`).
//
// El navegador manda QUÉ compra, nunca CUÁNTO. Por eso este esquema no tiene
// ningún campo de precio, subtotal, descuento, costo de envío ni total, y es
// ESTRICTO: si un navegador (o un script) manda uno de esos campos, la llamada
// se rechaza entera en vez de ignorarse en silencio. El total lo calcula el
// servidor (ADR 004, regla 4).

import { z } from "zod";
import { cantidadPositiva, centavos, fechaIso, idDocumento, medioPago, textoCorto } from "./comun.js";
import { envioSolicitud } from "./envio.js";

/**
 * Tope técnico de líneas distintas por pedido: acota el tamaño de la
 * transacción (cada línea lee un producto) contra un script con App Check.
 * NO es una regla del negocio: las unidades por línea no tienen tope (ADR 011, N13).
 */
export const MAXIMO_LINEAS_POR_PEDIDO = 100;

export const lineaSolicitud = z.strictObject({
  productoId: idDocumento,
  varianteId: idDocumento,
  /** Entera y de 1 para arriba: ni 0, ni 1,5, ni negativa. */
  cantidad: cantidadPositiva,
});
export type LineaSolicitud = z.infer<typeof lineaSolicitud>;

const WHATSAPP = /^[0-9+()\-\s]{6,32}$/;

/** Quien compra: invitado, sin cuenta. Mail y WhatsApp obligatorios (ADR 011, N3). */
export const compradorSolicitud = z.strictObject({
  nombre: textoCorto,
  apellido: textoCorto,
  email: z.email().max(254),
  // Sin formato de país fijo: se pide para escribirle, no para validarlo.
  whatsapp: z.string().trim().regex(WHATSAPP, "El WhatsApp sólo lleva números, +, espacios, guiones y paréntesis"),
  // Sólo si el envío va por Andreani (ADR 021, sección 6); si no, no se pide.
  dni: z.string().trim().regex(/^[0-9]{6,9}$/, "El DNI son entre 6 y 9 números").optional(),
});
export type CompradorSolicitud = z.infer<typeof compradorSolicitud>;

/**
 * Una clave por intento de compra, generada por el navegador con aleatoriedad
 * de verdad (`crypto.randomUUID()`, o 16 bytes al azar en base64url). Es el id
 * de `idempotencia/{clave}`: quien la conoce puede pedir la respuesta guardada,
 * así que una clave adivinable (o repetida entre compras) es una puerta.
 * 22 caracteres es lo que da base64url de 16 bytes; un UUID, con o sin guiones,
 * mide 32 o 36. El largo y el alfabeto no prueban la entropía, pero cierran lo
 * obvio ("aaaaaaaa...", un contador, un email).
 */
export const claveIdempotencia = z
  .string()
  .regex(
    /^[A-Za-z0-9_-]{22,128}$/,
    "La clave son entre 22 y 128 letras, números, guion y guion bajo (un UUID o 16 bytes al azar en base64url)",
  );

export const solicitudCompra = z
  .strictObject({
    lineas: z.array(lineaSolicitud).min(1).max(MAXIMO_LINEAS_POR_PEDIDO),
    medioPago,
    /** El código que escribió la persona. Si existe y vale, lo decide el servidor. */
    cupon: textoCorto.optional(),
    envio: envioSolicitud,
    comprador: compradorSolicitud,
    claveIdempotencia,
  })
  // Dos líneas de la misma variante: el carrito las junta. Si llegan separadas,
  // el stock se partiría dos veces sobre el mismo documento.
  .refine(
    (s) => new Set(s.lineas.map((l) => `${l.productoId}/${l.varianteId}`)).size === s.lineas.length,
    { message: "Una variante va en una sola línea", path: ["lineas"] },
  )
  // El DNI es un dato personal (ADR 021, sección 6): se acepta SÓLO si el envío
  // va por Andreani, y entonces tiene que estar. Con cualquier otro correo, o
  // sin correo (a convenir, o todavía sin elegir), un DNI se rechaza en vez de
  // guardarse "por las dudas": lo que no hace falta no se guarda.
  .superRefine((s, ctx) => {
    const correo = s.envio.correo;
    if (correo === "andreani" && s.comprador.dni === undefined) {
      ctx.addIssue({ code: "custom", message: "Andreani pide el DNI", path: ["comprador", "dni"] });
    }
    if (correo !== "andreani" && s.comprador.dni !== undefined) {
      ctx.addIssue({ code: "custom", message: "El DNI se pide sólo si el envío va por Andreani", path: ["comprador", "dni"] });
    }
  });
export type SolicitudCompra = z.infer<typeof solicitudCompra>;

/**
 * Lo que devuelve `crearPedido`. Con la misma `claveIdempotencia` devuelve lo
 * mismo, incluido el `token`: es el único momento en que el token viaja en
 * claro (el pedido guarda sólo su hash).
 */
export const respuestaCrearPedido = z.strictObject({
  pedidoId: idDocumento,
  numero: textoCorto,
  /** Va en el link `/seguimiento/{token}`. */
  token: textoCorto,
  /** Lo que calculó el servidor, para mostrarlo: nunca lo que mandó el navegador. */
  total: centavos,
  medioPago,
  /** Cuándo se cae el pedido si no se paga. */
  venceEn: fechaIso.nullable(),
});
export type RespuestaCrearPedido = z.infer<typeof respuestaCrearPedido>;
