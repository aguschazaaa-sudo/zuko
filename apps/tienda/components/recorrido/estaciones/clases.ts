type Modulo = { readonly [clase: string]: string };

/**
 * Junta las clases de una estación en la compu (su `.module.css`) con las de
 * vertical (su `Vertical.module.css`, ADR 013): `de('titulo')` da las dos
 * clases que se llaman `titulo`, o la que exista. Cada formato vive en su
 * archivo (tope de 200 líneas) y el elemento lleva las dos.
 */
export function juntar(compu: Modulo, vertical: Modulo) {
  return (...nombres: string[]) =>
    nombres
      .flatMap((n) => [compu[n], vertical[n]])
      .filter(Boolean)
      .join(' ');
}
