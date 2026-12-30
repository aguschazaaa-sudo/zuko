// El dominio puro de los pedidos: las reglas del negocio sin Firebase adentro.
// Las functions importan de acá (`../dominio/index.js`). Funciones deterministas:
// la hora entra como parámetro (milisegundos), nunca se lee del reloj.
//
// Ayudas de los tests (`ayudas-de-prueba.ts`) NO se reexportan.

export * from "./errores.js";
export * from "./total.js";
export * from "./lineas.js";
export * from "./stock.js";
export * from "./cupones.js";
export * from "./cajas.js";
export * from "./relojes.js";
export * from "./transiciones.js";
export * from "./arrepentimiento.js";
export * from "./cotizador.js";
export * from "./andreani.js";
export * from "./sucursales.js";
