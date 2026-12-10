// Ficha de cada hero de la exploración (2026-12-10). Cada agente llena la suya en
// paginas/info.ts o refinar/info.ts, y el índice de /exploracion/hero las lista.
export type HeroExplorado = {
  /** Segmento de la ruta: /exploracion/hero/<id> (p0…p3 o r0…r3). */
  id: string;
  /** Nombre corto para elegir de una lista ("Zúko te saluda", por ejemplo). */
  nombre: string;
  /** Una línea: la idea y por qué invitaría a quedarse. */
  idea: string;
  /** null en la versión base; en una rama, el id de la base de la que sale. */
  rama: string | null;
};
