// Datos sembrados para los tests de la fase 8 (verSeguimiento y solicitarArrepentimiento).
// NO es un test (no termina en `.test.ts`). Los valores de quien compra son
// inventados y reconocibles a propósito: los tests los buscan en la respuesta y
// tienen que NO aparecer. Nada de esto es un dato real.

import {Timestamp, type Firestore} from "firebase-admin/firestore";
import {pedido as esquemaPedido} from "../contratos/index.js";
import {generarTokenSeguimiento, hashDeToken} from "../funciones/comun/token.js";

export const DIA_MS = 24 * 60 * 60 * 1000;

/** Una hora fija: 2027-01-15T12:00:00Z. Los tests no leen el reloj. */
export const AHORA_MS = Date.UTC(2027, 0, 15, 12, 0, 0);

/** Lo que de quien compra NO puede salir en el seguimiento (control negativo). */
export const DATOS_PERSONALES = {
  nombre: "Nombrecito",
  apellido: "Apellidosecreto",
  email: "comprador.secreto@example.com",
  whatsapp: "+54 9 11 5555-0199",
  dni: "30111222",
  calle: "Calle Falsa",
  numeroCalle: "742",
  localidad: "Localidad Secreta",
  provincia: "Provincia Secreta",
  cp: "B1636",
  referencia: "Timbre roto",
} as const;

/** Un pedido válido según el contrato (los tests lo verifican). Los `Timestamp` son de Firestore de verdad. */
export function pedidoSembrado(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  const creado = Timestamp.fromMillis(AHORA_MS - 3 * DIA_MS);
  return {
    numero: "Z-0042",
    estado: "pagado",
    medioPago: "transferencia",
    comprador: {
      nombre: DATOS_PERSONALES.nombre,
      apellido: DATOS_PERSONALES.apellido,
      email: DATOS_PERSONALES.email,
      whatsapp: DATOS_PERSONALES.whatsapp,
      dni: DATOS_PERSONALES.dni,
    },
    envio: {
      modo: "domicilio",
      correo: "correo_argentino",
      direccion: {
        calle: DATOS_PERSONALES.calle,
        numero: DATOS_PERSONALES.numeroCalle,
        localidad: DATOS_PERSONALES.localidad,
        provincia: DATOS_PERSONALES.provincia,
        cp: DATOS_PERSONALES.cp,
        referencia: DATOS_PERSONALES.referencia,
      },
      costo: 350000,
      cotizacion: {fuente: "tabla-de-prueba", version: "v0"},
    },
    lineas: [
      {
        productoId: "fig-castor",
        varianteId: "v-verde",
        tipo: "figura",
        nombre: "Castor sentado",
        atributos: {color: "verde"},
        precioUnitario: 1234500,
        cantidad: 3,
        deStock: 1,
        aImprimir: 2,
      },
      {
        productoId: "caja-sorpresa",
        varianteId: "v-unica",
        tipo: "caja",
        nombre: "Caja sorpresa",
        precioUnitario: 987600,
        cantidad: 1,
        deStock: 1,
        aImprimir: 0,
      },
    ],
    subtotal: 4691100,
    descuentos: [],
    costoEnvio: 350000,
    total: 5041100,
    venceEn: null,
    reservaVenceEn: null,
    reservaActiva: false,
    requiereRevision: false,
    fechaPrometida: Timestamp.fromMillis(AHORA_MS + 20 * DIA_MS),
    seguimientoHash: "0".repeat(64), // los tests lo pisan con el hash del token que siembran
    creadoEn: creado,
    actualizadoEn: creado,
    ...cambios,
  };
}

export interface PedidoSembrado {
  id: string;
  token: string;
  hash: string;
  datos: Record<string, unknown>;
}

/** Siembra un pedido con un token nuevo y devuelve el token (lo que lleva el link) y el hash (lo que se guarda). */
export async function sembrarPedido(
  db: Firestore,
  cambios: Record<string, unknown> = {},
  id = "pedido-1",
): Promise<PedidoSembrado> {
  const token = generarTokenSeguimiento();
  const hash = hashDeToken(token);
  const datos = pedidoSembrado({...cambios, seguimientoHash: hash});
  // El fixture tiene que cumplir el contrato: si no, los tests probarían contra un pedido imposible.
  const validado = esquemaPedido.safeParse(datos);
  if (!validado.success) {
    throw new Error(`El pedido sembrado no cumple el contrato: ${validado.error.message}`);
  }
  await db.collection("pedidos").doc(id).set(datos);
  return {id, token, hash, datos};
}

/** Cambia un carácter de un token por otro distinto, del mismo alfabeto (base64url). */
export function tokenConUnCaracterCambiado(token: string): string {
  const posicion = Math.floor(token.length / 2);
  const original = token.charAt(posicion);
  const nuevo = original === "A" ? "B" : "A";
  return token.slice(0, posicion) + nuevo + token.slice(posicion + 1);
}
