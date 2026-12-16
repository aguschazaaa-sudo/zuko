// Los rechazos del dominio. El dominio es código puro (sin Firebase): cuando una
// regla del negocio dice que no, lanza un ErrorDeDominio con un `codigo` estable.
// Las functions lo traducen a su error de llamada (HttpsError) y los tests
// preguntan por el código, no por el texto.
//
// Dentro de una transacción, lanzar es lo que se quiere: aborta sin escribir nada.

export type CodigoErrorDominio =
  // Entradas que no son lo que dicen ser (un monto con coma, una cantidad en cero).
  | "monto_invalido"
  | "cantidad_invalida"
  // Líneas de un pedido (spec `pedidos` y `catalogo-y-stock`).
  | "sin_lineas"
  | "linea_duplicada"
  | "producto_inexistente"
  | "producto_apagado"
  | "variante_inexistente"
  | "variante_apagada"
  | "sin_stock_limitada"
  | "stock_insuficiente"
  // Cajas sorpresa.
  | "chances_no_suman_100"
  | "versiones_repetidas"
  | "id_reservado"
  // Relojes (spec `pedidos`: "si faltan, se niega").
  | "plazos_no_cargados"
  | "plazos_invalidos"
  // Vida del pedido (spec `vida-del-pedido`).
  | "transicion_invalida"
  | "requiere_revision"
  // Envío.
  | "envio_no_cotizable";

export class ErrorDeDominio extends Error {
  readonly codigo: CodigoErrorDominio;

  constructor(codigo: CodigoErrorDominio, mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeDominio";
    this.codigo = codigo;
  }
}

export function esErrorDeDominio(valor: unknown): valor is ErrorDeDominio {
  return valor instanceof ErrorDeDominio;
}

/** ¿Es plata válida? Un entero seguro de centavos, cero o más. */
export function esCentavos(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor >= 0;
}

/**
 * Lee `registro[clave]` sólo si es una propiedad propia. Los ids de producto y de
 * variante vienen de afuera y la regla de id deja pasar "constructor" o "toString":
 * con un `registro[clave]` a secas, un id así devolvería una función del prototipo
 * en vez de "no existe".
 */
export function leerPropio<T>(registro: Readonly<Record<string, T>>, clave: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(registro, clave) ? registro[clave] : undefined;
}
