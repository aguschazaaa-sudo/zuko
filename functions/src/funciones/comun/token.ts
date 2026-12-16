// El link de seguimiento: un token secreto por pedido. En el pedido se guarda
// sólo su hash (contrato: `seguimientoHash`), así quien lea la base no puede
// armar el link. crearPedido genera el token; verSeguimiento y
// solicitarArrepentimiento buscan por el hash. Los tres usan este archivo, o el
// hash de uno no encuentra lo que guardó el otro.

import {createHash, randomBytes} from "node:crypto";

/** 32 bytes al azar en base64url: 43 caracteres, sin nada que escapar en una URL. */
export function generarTokenSeguimiento(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 en hexadecimal, el formato que exige el contrato. */
export function hashDeToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
