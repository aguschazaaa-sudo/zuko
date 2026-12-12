# ADR 016 — `/tienda` son estantes por colección, con un catálogo simulado

- **Fecha:** 2026-12-11
- **Estado:** **aceptada como punto de partida, hecha y desplegada** el
  2026-12-11 (commit `f819dc7`). Agus pidió el deploy ("ah y deploy, reescribí el
  chanel"), así que `/tienda` se publicó **con** las fotos de Wikimedia Commons:
  ver "Abierto".
- **Enmendada** el 2026-12-11, el mismo día, con la primera devolución de Agus: al
  final, "Enmienda". Donde se contradicen, vale la enmienda.
- **Carril:** A (capacidad nueva: `/tienda` pasa de ser una base provisoria a una
  tienda navegable; [workflows](../../workflows.md)). **No toca cobros, precios,
  stock ni datos de quien compra:** los precios y el stock que se ven son
  inventados y no hay carrito.
- **Decide:** Agus, entre tres variantes. Textual: "me quedo con la 2, pero casi
  que por descarte, no significa que esté mal, significa que es un punto de
  partida, las otras dos se descartan y la otra se vuelve la oficial". El diseño
  técnico lo propone Claude.
- **Reemplaza:** la base naranja de `/tienda` (logo, Zúko sentado y "Estamos
  armando la tienda."), que dejaban los [ADR 010](010-assets-de-marca.md) y la
  home.

## Contexto

Agus todavía no tiene la impresora ni el catálogo real, pero necesita ver cómo
se siente `/tienda`. Pidió explorarla con un catálogo **simulado**, de modo que
no se sintiera monótona ni pobre —y que si el catálogo se nota chico, se sienta
elegido—, con más UX y easter eggs.

Se armaron tres variantes en un laboratorio que sólo existía en `next dev`
(`/exploracion/tienda`), todas con el mismo catálogo inventado y los mismos
componentes de foto y botón. Una revisión en frío (un agente de sólo lectura,
contra `zuco-paginas`, sus [excepciones](../../../../.claude/skills/zuco-excepciones.md)
y el [LEEME de la marca](../../../../apps/tienda/marca/LEEME.md)) las leyó antes de
que Agus eligiera. Sin decisión no había ADR: éste se escribe ahora que la hay.

## Decisión

**1. `/tienda` es la variante T2, "Estantes por colección".** Cada colección es
un estante horizontal que se desliza de costado, con su **cola** (la huella que
dice "deslizá") al final. Es un **punto de partida, no la versión final**: Agus
la eligió "casi por descarte". Lo que sigue es refinarla, no defenderla.

**2. Qué hay en la página** (`apps/tienda/app/tienda/page.tsx`; sus piezas, en
`apps/tienda/components/tienda/`):

| Pieza | Qué es |
|---|---|
| `Llegada` | Franja amarilla: Zúko saluda sobre la tabla y el acceso a la caja |
| `Tienda` | Los filtros (pegados arriba) y el estado vacío con Zúko sentado |
| `CajaSerie` | La caja cerrada como panel protagonista |
| `Secreta` | La secreta de la caja y su easter egg (se separó de `CajaSerie`) |
| `Estante` | Una colección en una franja que se desliza |
| `Cola` | La cola del estante y el "¡Plaf!" al final (se separó de `Estante`) |
| `CardProducto`, `TicketDrop` | La card de producto; el ticket de las series con fecha de drop |
| `Cierre` | Zúko contento y el botón de agregar la caja |
| `Foto`, `BotonMordida`, `datos.ts` | La foto (propia o por URL), el botón de agregar y los derivados del catálogo |

**3. El catálogo simulado está en `apps/tienda/lib/catalogo-simulado.ts`**, fuera
de `components/` porque es dato, no UI. Todo lo que dice es
`TODO(dato): inventado`: nombres, colecciones, precios, medidas, cuántas quedan,
fechas, la chance de la secreta. Lo reemplaza el catálogo real de Firestore
([ADR 011](011-productos-stock-y-pedidos.md)), y entonces el archivo se borra. Sus
precios y su stock **no se copian a este vault**.

**4. Sin carrito.** "Agregar" no agrega: dice "Sin carrito todavía". El carrito
es otra tarea (abajo, en "Abierto").

**5. El laboratorio se borró.** T1, T3, el índice del laboratorio y `_lab`
dejaron de existir: `app/exploracion/tienda/` no está más y `/exploracion/tienda`
da 404. `app/exploracion/` sigue sólo por el juguete (ver el pendiente del
juguete en el índice).

## Lo que se descartó, y por qué

| Alternativa | Qué era | Por qué no |
|---|---|---|
| **T1 · Vitrina curada** | Un museo chico: las colecciones como "salas" de color, piezas numeradas con cartela y de tamaños desparejos que dan la vuelta con el mouse; "Apagar la luz" y el pedestal vacío "La que sigue" | Agus eligió T2. La revisión en frío dijo que T1 era la que hacía sentir el catálogo **elegido**, no chico: es un descarte que hay que mirar, no un descarte por mala. Además trae decisiones de marca propias (numeración y rótulos de sala leídos como eyebrow de la lista negra; salas a sangre con pocas piezas, "mucho color con poco producto") |
| **T3 · Feed** | Una pieza por pantalla con snap en el celular, varios tipos de card mezclados, notas de Zúko, una card de pedido a medida hacia `/a-pedido`, barra flotante de colecciones y filtros; dos columnas en zigzag en la compu | Agus eligió T2. La revisión en frío dijo que T3 era la que **escondía mejor el tamaño del catálogo**. Se descarta igual, por decisión de Agus. Trae un recurso mediano de más en la sección de la Serie 1 |
| Dejar `/tienda` como base provisoria hasta tener catálogo real | Esperar a la impresora | Agus quiere diseñar la tienda ya, con un catálogo chico; la base naranja no decía nada del producto |
| Dejar las tres variantes vivas en el laboratorio | Comparar más adelante | Agus: "las otras dos se descartan". Código muerto en `app/exploracion/` que nadie abre en producción (da 404); el historial de git las conserva |
| Bajar y commitear las fotos de Commons | Que no dependan de un tercero | Repo público ([ADR 007](007-repo-publico.md)) y son de terceros con licencias sin revisar |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase: cero.** `/tienda` **no lee ni escribe en Firestore**: el
  catálogo es un archivo del código. El HTML y el JS de la página salen de App
  Hosting como los de cualquier otra página (costos de App Hosting en el
  [ADR 002](002-firebase-backend-y-hosting.md)); su peso **no se midió** (el
  build va en CI).
- **Las fotos de Commons no pasan por App Hosting.** Las pide el navegador del
  visitante directo al CDN de Wikimedia (con `<img>`, sin `next/image`, para no
  tocar `next.config.ts` con dominios remotos por algo que se va a borrar): ni
  transferencia ni optimizador de imágenes de nuestro lado. Las fotos de Zúko
  son los renders de `@/marca` y sí viajan con la tienda. Esto vale **sólo
  mientras las fotos sean éstas**: con fotos reales en el repo, esa descarga sale
  de App Hosting y hay que volver a hacer la cuenta.
- **RAM de esta máquina:** nada nuevo. `next dev` ya corría; no se instaló
  nada.

## Consecuencias

- **Tope de 200 líneas de `ui-chica`.** Para respetarlo se sacaron `Secreta` de
  `CajaSerie` y `Cola` de `Estante`; el hook bloqueó `Estante` en 202 líneas. Si
  una pieza vuelve a crecer, se parte, no se sube el tope.
- **`/tienda` ya no es provisoria**, ni en el código ni en producción (desplegada
  el 2026-12-11). La base naranja vieja ya no existe.
- **Quién abre qué** (grep, 2026-12-11): `app/tienda/page.tsx` abre `Llegada`,
  `Tienda` y `Cierre`; `Tienda` abre `CajaSerie`, `CardProducto`, `Estante`,
  `TicketDrop` y `datos`; `CajaSerie` abre `Foto`, `BotonMordida` y `Secreta`;
  `Estante` abre `Cola`. Ninguna referencia a `exploracion/tienda` ni a `_lab`
  queda en el código (sí en el changelog y en esta documentación, que es historia).
- **La puerta de la home.** La home ya navega a `/tienda` ("Ver la tienda", con
  el decantado en naranja).

## Abierto — lo decide Agus

La revisión en frío marcó cinco decisiones de marca, repartidas entre las tres
variantes. Tres se fueron con sus variantes (los eyebrows de T1, el "mucho color
con poco producto" de T1 y el "más de un recurso mediano" de T3). Quedan **cuatro
para T2**: (1) y (2) son las dos que sobreviven de esas cinco; (3) y (4) son
observaciones sobre T2 que se suman. Las cuatro:

1. **La caja cerrada como panel protagonista** contra la "card de caja sorpresa"
   de la lista negra de `zuco-paginas`.
2. **Texto blanco cálido sobre teal oscuro** en la franja de series (la regla
   dice todo el texto en tinta).
3. **Zúko contento "asomando" sobre la card del cierre.** No es el asomado roto
   ([ADR 010](010-assets-de-marca.md)), pero conviene mirarlo.
4. **En la compu, un estante de 2 piezas queda medio vacío.** La revisión en frío
   dijo que T2 es la más expuesta a que se note el catálogo chico.

Lo que se elija puede pedir una excepción en
[`zuco-excepciones.md`](../../../../.claude/skills/zuco-excepciones.md) (la escribe
Agus).

Y además:

- **Las fotos de Wikimedia Commons están publicadas.** `/tienda` las carga por
  URL, y desde el deploy del 2026-12-11 las ve cualquiera. Agus las había pedido
  "para pruebas internas" y después pidió desplegar. Son de terceros y sus
  licencias **no se revisaron**. Queda decidir si se quedan hasta que haya fotos
  reales, si se revisan sus licencias (Commons pide atribución en muchas) o si
  mientras tanto se usan sólo los renders de Zúko.
- **El decantado de la home.** "Ver la tienda" cubre la pantalla de naranja y la
  llegada de `/tienda` es amarilla. Antes la base era naranja y la entrada era un
  solo movimiento; ahora hay un cambio de color. Lo mira Agus.
- **El carrito.** `BotonMordida` no agrega. Es otra tarea y toca el eje de
  riesgo: cuando exista, es carril D.
- **Reemplazar el catálogo simulado por el real** (ADR 011) y borrar
  `lib/catalogo-simulado.ts`.

## Cómo se verificó

2026-12-11, en `next dev` local y el navegador integrado, con el celular emulado
a 375 × 812 (reporte de la sesión que lo hizo):

- **Control positivo:** `/tienda` da el título "Tienda · Zuco" y un `h1` "Pocas
  piezas. Todas elegidas."; hay 6 colas y la secreta; ninguna foto rota; sin
  desborde horizontal; consola sin errores.
- **Easter eggs con toques reales:** la secreta responde al 3º, 5º y 10º toque y
  al 11º reinicia; un clic real en la cola corre el estante.
- **Control negativo:** `/exploracion/tienda` da 404 (ya no existe), y
  `/exploracion/juguete` sigue dando 200 (el layout de `/exploracion` no se
  rompió).
- **Desde el vault** (grep y lectura, sin correr nada): los archivos de
  `components/tienda/` y `lib/catalogo-simulado.ts` existen, la cadena de
  imports de "Quién abre qué" es la de arriba, la llegada usa `var(--amarillo)`
  y `app/exploracion/tienda/` no tiene archivos.

**En producción, 2026-12-11**, después de `firebase deploy --only apphosting
--project zuko-3d` desde `f819dc7` (con `apps/tienda` sin cambios sin commitear;
lo único nuevo de la tienda desde el deploy anterior era este cambio):

- **Control positivo** (curl a `https://tienda--zuko-3d.us-east4.hosted.app`):
  `/tienda` da 200 y su HTML trae "Pocas piezas. Todas elegidas." y "Agregar la
  caja". `/` y `/a-pedido`, 200.
- **Control negativo:** el texto de la base vieja ("Estamos armando la tienda") y
  uno inventado dan 0; ningún `TODO` en el HTML; `/exploracion/tienda`,
  `/exploracion/juguete` y una ruta inventada, 404.
- **Renderizado en la URL pública**, en el navegador integrado con el celular
  emulado: un clic real en "Ver la tienda" de la home lleva a `/tienda` con el
  `h1` nuevo, 6 colas, 50 imágenes cargadas y ninguna rota (las de Commons
  incluidas), sin desborde horizontal y con la consola limpia.
- **No se verificó:** build, lint ni tipos en CI con este código (se pushearon
  junto con el deploy), un teléfono real, Safari, "reducir movimiento" en vivo y
  el decantado de la home mirado a mitad de camino.

## Enmienda (2026-12-11): la primera devolución de Agus

**Carril B** (se publica, sin capacidad nueva; no toca cobros, precios reales ni
stock). Decide Agus; el diseño lo propone Claude.

| Lo que dijo Agus | Qué era | Qué se hizo |
|---|---|---|
| "El hero no parece que fuera una página scrolleable, el contenido es pobre" | Medía la pantalla justa, con Zúko solo en un vacío amarillo | Mide la pantalla **menos una franja**: abajo asoman los carteles y la sección que sigue. El vacío es una **vidriera** (`Vidriera`) de dos tablas con una pieza de cada estante, que se mide contra el hueco que queda |
| "Esa sección de navegación es el producto más feo concebido por la historia del UX" | Una barra de filtros que se cortaba | **Carteles colgados** de la tabla donde está parado Zúko (`Carteles`): quedan pegados arriba, el del estante actual cuelga más. Entran los seis en 360 px. **Ya no hay filtros**: con un catálogo de este tamaño sirve más saltar que filtrar |
| "Los dientes acá como que no funcionan, prefiero que haya alguna card mordida" | Los dientes, sueltos en la esquina de la secreta | La secreta es una **card mordida**, y cada toque le saca otro pedazo (`Secreta`, `Mordisco`) |
| "Si voy a vender a caja cerrada, ¿por qué vendería a caja abierta?" | Un estante con las cuatro poses sueltas, al mismo precio | **La Serie 1 se vende sólo en caja cerrada.** Se fue el estante |
| "En mobile no se puede scrollear para abajo si estoy sobre un scrolleable horizontal" | `lenis.css` pone `overscroll-behavior: contain` **en los dos ejes** a lo que lleva `data-lenis-prevent-horizontal`: la fila se quedaba con el gesto vertical | `contain auto` en `Estante.module.css`, con más especificidad que `lenis.css` |
| "Me gustaría que los productos estén sobre cards flipables" | Una cara con todo | `Volteable`: cards, tickets y poses de la caja se dan vuelta. Adelante, foto y precio; atrás, los datos y "Agregar" |
| "De series tiene un problema de visualización en el texto" | Dos: el ticket heredaba texto blanco cálido sobre blanco cálido, y la foto se salía y pisaba el nombre | Color explícito y alto de fila definido en `TicketDrop.module.css` |
| "El footer no me gustó nada, parece lejos de su contexto y confunde" | Una card que volvía a vender la caja, seis secciones después | **El último estante está vacío** (`UltimoEstante`): lugares punteados, Zúko sentado y la puerta a `/a-pedido`; debajo, lo mínimo de un pie de página |

En la compu, además, el título va al costado de la fila y alterna de lado: cierra el
punto 4 de "Abierto" (los estantes de dos piezas quedaban medio vacíos).

**NO REVERTIR: el `overscroll-behavior` de la fila.** Sin esa línea, en el celular la
página se traba cada vez que el dedo cae sobre un estante, y en la compu no se nota
(la rueda la maneja Lenis). Vale para cualquier fila nueva que lleve ese atributo.

**Choca con la lista negra de `zuco-paginas`, por pedido de Agus:** "card con mordida"
y "mordida sólo en el botón de agregar". La excepción la escribe Agus en
`zuco-excepciones.md` (pendiente en el índice).

### Lo que se descartó

| Alternativa | Por qué no |
|---|---|
| Arreglar la barra de filtros (que entre, que no se corte) | Seguía siendo una barra de pastillas para un catálogo que se recorre en un minuto |
| Dar vuelta la card sólo en el celular, como dice la receta | Agus pidió las cards flipables sin distinguir; con el mouse, la card se asoma y avisa |
| Que la card se dé vuelta sola con el mouse encima | Se da vuelta justo cuando vas a tocar, y en el celular no existe |
| Cerrar con otra compra (la caja u otra pieza) | Es lo que confundía: al final llega quien no encontró lo suyo |

### Propuestas del "taller experimental"

Agus pidió propuestas extra "desde un punto taller experimental". Son tres, para
tocar, en `/exploracion/taller-experimental` (sólo `next dev`; 404 en producción).
**Ninguna está en la tienda**: Agus elige, la elegida se muda y el resto se borra.

1. **La caja de práctica:** se abre a mordiscos, con la misma chance simulada que la
   caja. Iría en la sección de la caja.
2. **El calibre:** buscar por tamaño; corrés la mordaza y aparece la pieza que entra.
   Iría entre dos estantes.
3. **La mezcladora de encargos:** tres rodillos arman un encargo absurdo y termina en
   "Pedir un diseño". Iría en el último estante.

### Costo

Cuota de Firebase: **cero** (sigue sin leer ni escribir). Una descarga más: la
vidriera pide cinco fotos de Commons apenas se abre la página; salen de Wikimedia, no de
App Hosting. RAM de esta máquina: nada nuevo.

### Cómo se verificó (2026-12-11, `next dev` y el navegador integrado)

- **El scroll sobre la fila**, con Lenis apagado a propósito para medir al navegador
  solo: con la regla vieja, tres pasos de rueda sobre "Bichos" dejan la página donde
  estaba (1895 → 1895, control negativo); con la nueva, baja (1895 → 2195). La regla
  es la misma para el dedo, pero **no se probó con un dedo**.
- **Renderizado** a 360 × 740, 375 × 812, 665 × 905 (la ventana de las capturas de
  Agus) y 1440 × 900: sin desborde, ninguna imagen rota (37), y los seis carteles
  entre 12 y 348 px en 360.
- **Teclado:** Enter da vuelta la card, el foco pasa al dorso y la cara escondida
  queda `inert`.
- **Las tres propuestas**, tocadas: la caja se abre al séptimo mordisco, el calibre
  frena en la pieza más grande, la mezcladora cambia los tres. Consola sin errores.
- `probar_hooks.sh` y `verificar_marca.sh`: 0 fallos. `cazador-de-puertas`: ninguna
  pieza sin puerta; los restos que marcó (props, una clase, comentarios) se limpiaron.
- **Revisión en frío** (un subagente de sólo lectura, con las skills de Zuco): once
  defectos y dos dudas, todos arreglados. Los que más pesaban: el foco no se veía sobre
  el teal oscuro, las piezas de la vidriera desaparecían un instante al sacar el mouse,
  los carteles parpadeaban y, con el teclado, la card saltaba en vez de girar.
- **CI** (corrida `48915654410` sobre `7b488e5`): los cinco jobs en `success`.
  `revisar_sonar.py --nuevo`: un MIRAR de estilo en `Calibre.tsx` (`parseFloat`), que no
  se publica: se arregla si el calibre se elige.
- **En producción** (`firebase deploy --only apphosting` desde `7b488e5`; antes, nada
  más de `apps/tienda` sin desplegar): `/tienda` trae "Es para la tuya" y "Sueltas no
  se venden" (antes del deploy, 0); el cierre viejo, los filtros y un texto inventado
  dan 0. `/exploracion/*` y una ruta inventada, 404. Renderizada a 375 × 812: 37
  imágenes y ninguna rota, sin desborde, consola limpia, el nombre del ticket en tinta,
  la card se da vuelta, y con la rueda sobre una fila (Lenis apagado) la página baja
  (1840 → 2140).
- **No se verificó:** un teléfono real, Safari ni "reducir movimiento" en vivo.
