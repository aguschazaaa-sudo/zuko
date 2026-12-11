# ADR 016 — `/tienda` son estantes por colección, con un catálogo simulado

- **Fecha:** 2026-12-11
- **Estado:** **aceptada como punto de partida, hecha y desplegada** el
  2026-12-11 (commit `f819dc7`). Agus pidió el deploy ("ah y deploy, reescribí el
  chanel"), así que `/tienda` se publicó **con** las fotos de Wikimedia Commons:
  ver "Abierto".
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
