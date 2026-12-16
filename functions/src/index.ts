// Punto de entrada de las Cloud Functions de Zuco (ADR 008).
//
// Las siete del backend de pedidos (ADR 011, openspec/changes/backend-de-pedidos):
// son las únicas que escriben en Firestore. Las de Mercado Pago van en otro
// cambio, carril D, con el contrato del ADR 004.
//
// La región (REGION en funciones/comun/llamada.ts) va con la ubicación de
// Firestore, que todavía no se eligió — TODO(dato) (ADR 002, design.md decisión 6).

import {setGlobalOptions} from "firebase-functions";

// Tope de contenedores por function: acota el costo de un pico inesperado.
setGlobalOptions({maxInstances: 10});

// Quien compra (desde la tienda, con App Check).
export {crearPedido} from "./funciones/crearPedido.js";
export {verSeguimiento} from "./funciones/verSeguimiento.js";
export {solicitarArrepentimiento} from "./funciones/solicitarArrepentimiento.js";

// La gestión (sólo admin: existe admins/{uid}).
export {guardarProducto} from "./funciones/guardarProducto.js";
export {ajustarStock} from "./funciones/ajustarStock.js";
export {cambiarEstado} from "./funciones/cambiarEstado.js";

// Programada: cada 30 minutos suelta reservas y vence pedidos sin pagar.
export {vencerPedidos} from "./funciones/vencerPedidos.js";
