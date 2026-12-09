# Cambios a las skills de Agus

`zuco-paginas` y `zuco-refinar` las escribió Agus. Entraron al repo el
2026-12-09, copiadas tal cual, con **dos cambios mínimos en cada una**. Todo
cambio posterior se anota acá, con fecha y por qué.

Originales (sha1 de la copia que pasó Agus): `zuco-paginas` `8a078f95b38f346c21477753ccda4bf011ea83ec`;
`zuco-refinar` `42d4fe1fbfad02698b6ee5f029f0cc4519a298a1`. Un `diff` contra el
original muestra exactamente estos dos cambios.

## 2026-12-09 — zuco-paginas

**a) Cuándo usarla, en la `description`.** Se agregó al final, con las palabras
que diría Agus:

> Usar cuando Agus pide la home, una ficha de producto, el catálogo, el carrito,
> una landing o una sección nueva.

Por qué: Claude elige una skill por su `description`. La original decía qué
hace, pero no cuándo usarla.

**b) Las excepciones, al principio del cuerpo.** Abajo del título, una línea
(más la línea en blanco que la separa):

> Antes de empezar, leé [excepciones](zuco-excepciones.md).

Por qué: para que zuco-refinar no marque como error lo que zuco-paginas aprobó.
En la skill, el enlace es `../zuco-excepciones.md`, relativo a su carpeta.

## 2026-12-09 — zuco-refinar

**a) Cuándo usarla, en la `description`.** Se agregó al final:

> Usar cuando Agus pide pulir, auditar, animar o revisar un componente o una
> sección que ya existe.

**b) Las excepciones, al principio del cuerpo.** La misma línea, abajo del
título, con el mismo enlace.

## Lo que no se tocó

- **Las `description` siguen sin comillas, aunque tienen `: ` en el medio.** Un
  parser YAML estricto las rechaza (probado con el paquete `yaml`). Claude Code
  tiene un plan B: cuando el frontmatter no parsea, pone entre comillas los
  valores con `: ` y vuelve a probar (leído en el binario de la 2.1.220
  instalada por npm; no se probó cargándolas en una sesión). Entrecomillarlas
  sería un tercer cambio. Si alguna herramienta no las carga, el arreglo es
  ése: la `description` entre comillas dobles.
- **"blanco cálido sobre naranja"** (zuco-refinar) y el TIENDA en blanco de la
  pantalla partida (zuco-paginas) no pasan contraste. Quedan como están: lo
  resuelve Agus, y mientras tanto manda la regla de
  [excepciones](zuco-excepciones.md).
