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

## 2026-12-09 — las dos: los assets de marca existen

Entró el kit de marca a `apps/tienda/marca/` (importable como `@/marca`, con su
`LEEME.md`). Las skills pedían "material real" y describían piezas que ahora
son archivos, así que una sesión nueva podía redibujarlas o pedirlas otra vez.

**zuco-paginas:**
- Pre-vuelo: un paso 3 nuevo, "los assets ya existen: leé el LEEME e importalos
  de `@/marca`", con lo marcado (asomado roto, íconos de interfaz en prueba,
  `parado` sin rol). El viejo 3 pasa a 4 y ya no pide stickers ni renders.
- "Zúko asomado" (recursos y cierre del proceso): está roto, no se usa hasta
  rehacerlo desde la imagen original (Agus, 2026-12-09).
- "Nunca huecos" y "Órbita de cámara": dicen de dónde sale cada cosa. La órbita
  cambió el peso (decía ~120 KB; el MP4 de 320 px pesa 88 KB) y suma "sin
  autoplay con reduced-motion", que ya pedía zuco-refinar.
- Patrones: ya están hechos, y tres de los cuatro (SMIL) no se frenan solos con
  reduced-motion.

**zuco-refinar:**
- Referencia rápida: los assets salen de `@/marca`; uno copiado a mano,
  redibujado o fuera de `poseSegun` se marca en la pasada de Marca.
- Piso, reduced-motion: qué patrones de `@/marca` no se frenan solos, y que los
  Zúko animados sí.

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
