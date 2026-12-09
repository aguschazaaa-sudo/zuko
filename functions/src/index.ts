// Punto de entrada de las Cloud Functions de Zuco (ADR 008).
//
// Todavía no hay ninguna function: cada una entra con la feature que la usa.
// Las de cobros (crear el cobro, el webhook de Mercado Pago, confirmar una
// transferencia) van por el carril D, con el contrato de ADR 004.
//
// La región va con la ubicación de Firestore, que se elige al crear el
// proyecto y no se cambia después — TODO(dato) (ADR 002).

import {setGlobalOptions} from "firebase-functions";

// Tope de contenedores por function: acota el costo de un pico inesperado.
setGlobalOptions({maxInstances: 10});
