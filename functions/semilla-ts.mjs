// Cargador para correr src/semilla/cli.ts sin compilar (ver ese archivo).
//
// Node 24 saca los tipos de un .ts solo, pero no reescribe los imports: el
// código importa `./cargar.js` (lo que pide NodeNext para compilar) y al lado
// hay `cargar.ts`. Este gancho prueba el `.ts` cuando el `.js` no existe.

import {registerHooks} from "node:module";
import {existsSync} from "node:fs";
import {fileURLToPath} from "node:url";

registerHooks({
  resolve(especificador, contexto, siguiente) {
    if (especificador.startsWith(".") && especificador.endsWith(".js") && contexto.parentURL) {
      const comoTs = new URL(especificador.slice(0, -3) + ".ts", contexto.parentURL);
      const comoJs = new URL(especificador, contexto.parentURL);
      if (!existsSync(fileURLToPath(comoJs)) && existsSync(fileURLToPath(comoTs))) {
        return siguiente(comoTs.href, contexto);
      }
    }
    return siguiente(especificador, contexto);
  },
});
