// Punto de entrada de las Cloud Functions de Zuco (ADR 008).
//
// Las siete del backend de pedidos (ADR 011, openspec/changes/backend-de-pedidos) y
// las dos del envío (ADR 021): son las únicas que escriben en Firestore. Las de
// Mercado Pago van en otro cambio, carril D, con el contrato del ADR 004.
//
// La región (REGION en funciones/comun/llamada.ts) va con la ubicación de
// Firestore: us-east4, elegida por Agus el 2026-12-16 (ADR 019, enmienda).

import {setGlobalOptions} from "firebase-functions";

// Tope de contenedores por function: acota el costo de un pico inesperado.
setGlobalOptions({maxInstances: 10});

// Quien compra (desde la tienda, con App Check).
export {crearPedido} from "./funciones/crearPedido.js";
export {cotizarEnvio} from "./funciones/cotizarEnvio.js";
export {verSeguimiento} from "./funciones/verSeguimiento.js";
export {solicitarArrepentimiento} from "./funciones/solicitarArrepentimiento.js";

// La gestión (sólo admin: existe admins/{uid}).
export {guardarProducto} from "./funciones/guardarProducto.js";
export {ajustarStock} from "./funciones/ajustarStock.js";
export {cambiarEstado} from "./funciones/cambiarEstado.js";

// Programada: cada 30 minutos suelta reservas y vence pedidos sin pagar.
export {vencerPedidos} from "./funciones/vencerPedidos.js";

// Programada: cada hora mantiene la tabla de Andreani. Sin `config/envios` no hace nada.
export {actualizarAndreani} from "./funciones/actualizarAndreani.js";
