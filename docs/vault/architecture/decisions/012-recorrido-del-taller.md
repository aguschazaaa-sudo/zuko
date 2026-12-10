# ADR 012 — El taller como recorrido: la cámara que baja por la mesa

- **Fecha:** 2026-12-10
- **Estado:** **aceptada para la tarea 1** (el motor; Agus, 2026-12-10: "Sí,
  arrancá"). Las tareas 2 a 6 están propuestas: cada una se arranca cuando Agus
  la pide.
- **Carril:** A (capacidad nueva: la página que explica qué y cómo pedir;
  [workflows](../workflows.md)). No toca cobros, precios, stock ni datos de
  quien compra.
- **Decide:** Agus, el recorrido y el contenido. El diseño técnico lo propone
  Claude.

## Contexto

`/a-pedido` hoy es una sola pantalla: la mesa del taller sobre la plancha de
corte. Agus quiere que esa página cuente **qué se puede pedir y cómo**, con
algunos botones, y que lo haga de forma divertida: bajás con el scroll y la
pantalla "toma su camino", como un Prezi que se mueve por la mesa, con juegos y
easter eggs en el camino. Tiene que andar igual de bien en la compu y en el
celular, con un motor liviano.

Lo que pidió Agus, en la charla del 2026-12-10:

| # | Pedido |
|---|---|
| R1 | **Sin libertad de cámara**: sólo scroll, y la cámara ya sabe adónde va. |
| R2 | Que se note que hay scroll **sin una flecha**: las huellas de Zúko y algo cortado por el borde de abajo. |
| R3 | **Arranca vertical**, como una página normal, y de repente los movimientos cambian. |
| R4 | Contar **qué se puede imprimir**, que hay cosas **ya diseñadas (archivos de internet)** y cosas que se **diseñan a pedido**, **cómo pedir** y algunas **aclaraciones**, **materiales incluidos** (no sólo PLA). |
| R5 | **Juegos baratos tipo easter egg**, por varios lados. |
| R6 | La llegada es la "mesa usada" (`/exploracion/mesa-usada`), con tres ajustes: más marcada, el soporte redibujado y un intento borrado en la hoja del boceto. |

## Decisión

**Un mundo y una cámara.** La página es una mesa grande (el "mundo") con
estaciones. La pantalla queda fija (ScrollTrigger con `pin`) y lo único que se
mueve es el mundo entero: una capa que se traslada, gira y se aleja, guiada por
el scroll (`scrub`). Cada estación se dibuja girada al revés de la cámara que la
visita, así se lee derecha cuando la cámara llega.

| Pieza | Decisión |
|---|---|
| Motor | GSAP + ScrollTrigger (`pin` + `scrub`), con Lenis, que ya están en todas las páginas ([ADR 003](003-stack-de-la-tienda.md)). Sin dependencias nuevas |
| Cámara | Una línea de tiempo con una parada por estación. **Sin snap**: si soltás a mitad de camino, queda ahí (R1) |
| Arranque | Los primeros tramos son **sólo verticales** (parece scroll normal). Desde la tercera estación la cámara gira y se va de costado (R3) |
| Zoom | **Nunca mayor a 1**: entre estaciones la cámara se aleja (≥ 0,8) y vuelve a 1 al llegar. Acercar más allá del tamaño real obliga a repintar o deja borroso |
| Pistas de scroll | El rastro de huellas de `@/marca` (huella = avanzar) sale de cada estación hacia la próxima, y algo de la próxima estación asoma cortado por el borde. Si nadie scrollea en unos segundos, la mesa da un tirón corto hacia abajo y vuelve (R2) |
| Celular | El mismo motor con otro camino (`gsap.matchMedia`): más angosto, zigzag vertical, zoom ≥ 0,9 |
| Luz de la lámpara | Sólo en la estación donde está la cámara, y quieta mientras se scrollea |
| Reducir movimiento | Sin pin ni cámara: las estaciones se apilan como una página que baja |
| Dónde vive mientras se arma | `/exploracion/recorrido` (404 en producción). `/a-pedido` no cambia hasta la tarea 5 |

**Excepción a una skill.** `zuco-paginas` dice "ScrollTrigger sólo para entradas
puntuales". Este recorrido es una excepción aprobada por Agus y tiene que
quedar en `.claude/skills/zuco-excepciones.md`. Una sesión no puede editar
`.claude/`: **lo agrega Agus** (pendiente en el índice).

## Abierto — lo decide Agus

- **Materiales que ofrecen.** La Bambu Lab P1S puede imprimir PLA, PETG, TPU y
  ABS/ASA; cuáles ofrece Zuco es `TODO(dato)`.
- **Archivos de internet:** ¿sólo se imprimen los que tienen una licencia que
  permite venderlos impresos? `TODO(dato)`.
- Si hay boceto o aprobación antes de imprimir un encargo, tamaños, colores,
  plazos y precios: `TODO(dato)`.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Cámara libre (arrastrar, acercar con la rueda) | R1: Agus no quiere libertad de cámara |
| Snap a cada estación | Pelea con quien scrollea; Agus pidió "sólo scroll" |
| WebGL / Three.js | [ADR 003](003-stack-de-la-tienda.md): nada que pida GPU |
| Animaciones CSS guiadas por scroll (`animation-timeline`) | Más livianas (sin JS por cuadro), pero Firefox no las trae activadas: el recorrido tiene que andar en todos lados |
| Mover cada objeto por su cuenta | Cientos de transformaciones por cuadro; una sola capa es lo más barato que hay |
| Una flecha "bajá" | Agus, textual |

## Costo en el recurso escaso — campo obligatorio

Estimación conceptual (Agus pidió una medición liviana), con dos números
medidos el 2026-12-10:

- **Cuota de Firebase:** cero. Todo corre en el navegador.
- **Descarga:** GSAP (28 KB con gzip), ScrollTrigger (18 KB) y Lenis (6 KB) ya se
  cargan en todas las páginas desde el layout (medido con `gzip -c` sobre
  `node_modules`). El recorrido suma sólo código propio y los SVG de las
  estaciones.
- **Por cuadro:** una transformación sobre una capa. La hace el compositor, sin
  repintar la página.
- **Memoria de video en el celular:** el navegador pinta sólo la parte del mundo
  cercana a la pantalla. Una pantalla de 375 × 812 con densidad 3 son ~11 MB;
  con unas tres pantallas pintadas, 30 a 40 MB.
- **Lo que lo puede volver pesado**, evitado desde la decisión: zoom mayor a 1,
  la luz de la lámpara sobre ~35 sombras con desenfoque (hoy son ~12), y los
  Zúko animados reproduciéndose fuera de pantalla.
- **RAM de esta máquina:** nada nuevo. `next dev` ya corre; no se instala nada.

**Medición real (tarea 1, 2026-12-10).** En `next dev`, navegador integrado,
recorriendo la página entera en 8 s con `scrollTo` en cada cuadro y midiendo
el tiempo entre cuadros con `requestAnimationFrame`:

| Dónde | Primera pasada tras recargar | Segunda pasada |
|---|---|---|
| Compu, 1440 × 900 | 59,5 cuadros/s (p95 16,8 ms, peor 50 ms) | 59,3 (peor 67 ms) |
| Celular emulado, 375 × 812 | 59,8 (p95 16,8 ms, peor 35 ms) | 59,3 (peor 54 ms) |

- **Control:** la misma página quieta da 53 cuadros/s en este navegador; el
  recorrido no baja de eso.
- **Lo que no fue el motor:** la primerísima carga, justo después de editar el
  código, dio 13 cuadros/s con un cuadro de 1 s: era `next dev` preparando las
  imágenes por primera vez. Recargada, nunca se repitió.
- **Sacar la máscara de la plancha o los 15 desenfoques no cambia nada**
  (probado en vivo: 59,7 con y sin cada uno). No hace falta tocarlos.
- 692 nodos en la página y 17 MB de memoria de JS.
- **No medido:** un teléfono de verdad (el celular emulado usa la CPU de la
  compu), Safari y un build de producción.

## Lista de tareas

| # | Tarea | Entrega | Cómo se verifica | No toca |
|---|---|---|---|---|
| 1 | **El motor** | `/exploracion/recorrido`: la llegada (la mesa usada) y las estaciones 2 a 6 vacías (un cartel con su nombre), la cámara en compu y celular, huellas entre estaciones, el tirón, la lámpara sólo en la llegada, reducir movimiento apilado | En el navegador: el recorrido de punta a punta a 1440 × 900 y 375 × 812, cuadros medidos mientras se scrollea, `/a-pedido` sin cambios (control negativo) | `/a-pedido`, `app/page.tsx`, `@/marca` |
| 2 | La llegada ajustada | R6: cortes y grafito más marcados, el soporte redibujado, un intento borrado en la hoja | Capturas lado a lado con la versión anterior | El motor |
| 3 | Contenido de las estaciones 2 a 6 | Lo que se imprime, existe o se diseña, cómo pedir, aclaraciones con materiales, cierre con los botones | Ningún dato inventado: lo que no está en lo que se sabe va `TODO(dato)` | El motor |
| 4 | Easter eggs | La hoja que se levanta (Zúko sentado), el lápiz que rueda, las migas que se soplan, la cinta, el boceto que se redibuja, la Z escondida, escribir "zuko" | Cada uno con mouse, con el dedo (celular emulado) y con teclado donde aplique; quietos con reducir movimiento | El motor |
| 5 | El recorrido pasa a `/a-pedido` | `/a-pedido` usa el recorrido; se borran `/exploracion/mesa-usada` y `/exploracion/recorrido` | `/a-pedido` 200, las rutas de exploración 404, el decantado de la home sigue llegando bien | — |
| 6 | Revisión del lote | `cazador-de-puertas` y revisión en frío con `zuco-paginas` y `zuco-refinar` | Sus reportes, con lo que marquen corregido | — |

## Cómo se verifica

Cada tarea cierra con su fila de arriba. El lote cierra con la tarea 6, la
medición real escrita en "Costo" y, cuando haya proyecto de Firebase, mirándolo
en producción.
