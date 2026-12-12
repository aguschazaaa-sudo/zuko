# ADR 012 — El taller como recorrido: la cámara que baja por la mesa

- **Fecha:** 2026-12-10
- **Estado:** **aceptada y hecha** (Agus, 2026-12-10: "Sí, arrancá" para la
  tarea 1, y después: encarar las tareas 2 a 5 de corrido y verificar todo junto
  al final). `/a-pedido` ya es el recorrido. Sin desplegar: no hay proyecto de
  Firebase.
- **Carril:** A (capacidad nueva: la página que explica qué y cómo pedir;
  [workflows](../workflows.md)). No toca cobros, precios, stock ni datos de
  quien compra.
- **Decide:** Agus, el recorrido y el contenido. El diseño técnico lo propone
  Claude.
- **Enmendada por el [ADR 013](013-recorrido-adaptativo.md)** (2026-12-11): el
  formato lo elige la forma de la pantalla, no el ancho, y en el celular y la
  tablet parada cada estación tiene varias tomas. La fila "Celular" de abajo y
  lo "Abierto" del celular quedan reemplazados por ese ADR.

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
| R6 | La llegada es la "mesa usada" (la mesa con rastros de uso), con tres ajustes: más marcada, el soporte redibujado y un intento borrado en la hoja del boceto. |
| R7 | **El contenido se inventa** donde falte el dato ("vos inventá, después hay espacio de refinamiento"), marcado en el código con `TODO(dato): inventado`. |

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
| Dónde vive | `/a-pedido` (`components/recorrido/`, con la mesa en `components/taller/`). Se armó en `/exploracion/recorrido`, que ya no existe |
| Foco de teclado | El marco recorta con `overflow: clip` (con `hidden`, el navegador lo desplazaba por dentro al enfocar un botón y la mesa quedaba corrida sin scrollear), y un foco en otra estación lleva la cámara hasta ella |

**Excepciones a las skills.** El ADR toma cuatro decisiones que `zuco-paginas`
o `zuco-refinar` no permiten tal cual, y tienen que quedar en
`.claude/skills/zuco-excepciones.md`. Una sesión no puede editar `.claude/`:
**las agrega Agus** (pendiente en el índice).
1. ScrollTrigger con `pin` + `scrub` para el recorrido (la skill dice "sólo
   entradas puntuales").
2. Los rastros de uso como utilería del taller: migas de goma (y que se soplen),
   filamento y soporte. La lista negra prohíbe "virutas".
3. Los cortes de cúter, el grafito y la cuadrícula de la plancha, que pasan
   por detrás de las figuras de ejemplo. La lista negra prohíbe texturas y
   patrones detrás de un producto.
4. Las sombras teal oscuro sobre la mesa teal. La skill pide sombras cálidas.

## Abierto — lo decide Agus

- **Todo lo marcado `TODO(dato): inventado`** en `components/recorrido/` y
  `components/taller/` (R7): los ejemplos de impresos, los sitios de archivos,
  la política de licencias, boceto y precio en la respuesta, la aprobación antes
  de imprimir, los materiales, el tamaño (3 a 20 cm), los colores, los plazos,
  que la respuesta llega por WhatsApp o mail y que los encargos se envían como
  las compras. `grep -rn "TODO(dato): inventado" apps/tienda/components` los
  lista.
- **Recursos del castor:** la llegada tiene a Zúko saluda, a Zúko sentado bajo
  la hoja, dos huellas en pastillas y el rastro de huellas; el cierre tiene a
  Zúko contento y dos huellas. ¿Se aceptan, o se saca alguno? ¿La huella en los
  botones de navegar es un uso aprobado? ¿Zúko sentado (espera) es la pose para
  el escondido?
- **Celular:** la hoja vieja y las migas no se muestran (la llegada está
  llena), así que esos dos juegos no existen ahí.
- **"Pedir un diseño" no lleva a ningún lado** hasta que exista el formulario
  (`TODO(ruta)`; es el pendiente del formulario, carril A).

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
| 3 | Contenido de las estaciones 2 a 6 | Lo que se imprime, existe o se diseña, cómo pedir, aclaraciones con materiales, cierre con los botones | Todo lo inventado, marcado `TODO(dato): inventado` (R7) | El motor |
| 4 | Easter eggs | La hoja que se levanta (Zúko sentado), el lápiz que rueda, las migas que se soplan, la cinta, el boceto que se redibuja, la Z escondida, escribir "zuko" | Cada uno con mouse, con el dedo (celular emulado) y con teclado donde aplique; quietos con reducir movimiento | El motor |
| 5 | El recorrido pasa a `/a-pedido` | `/a-pedido` usa el recorrido; se borran `/exploracion/mesa-usada` y `/exploracion/recorrido` | `/a-pedido` 200, las rutas de exploración 404, el decantado de la home sigue llegando bien | — |
| 6 | Revisión del lote | `cazador-de-puertas` y revisión en frío con `zuco-paginas` y `zuco-refinar` | Sus reportes, con lo que marquen corregido | — |

## Cómo se verifica

Cada tarea cierra con su fila de arriba. El lote cierra con la tarea 6, la
medición real escrita en "Costo" y, cuando haya proyecto de Firebase, mirándolo
en producción.

## Resultado del lote (2026-12-10)

Las tareas 2 a 5 se hicieron de corrido, un subagente por tarea, y se
verificaron juntas al final (pedido de Agus). En `next dev`, navegador
integrado:
- **Renderizado** a 1440 × 900 y 375 × 812: la llegada y las seis estaciones;
  todo entra y se lee. Desde la home, un clic en "Pedir un diseño" decanta al
  teal y arranca el recorrido en la llegada (un `h1`, consola limpia).
- **Easter eggs con clics de verdad:** la hoja se levanta y aparece Zúko
  sentado, el lápiz rueda, las migas vuelan, la cinta se estira; escribir
  "zuko" hace saltar las cosas de la estación 2.
- **Un error que apareció mirándolo:** al hacer clic en un juego medio fuera de
  pantalla, el navegador desplazaba el marco por dentro (124 px) y la mesa
  quedaba corrida sin scrollear. Arreglo: `overflow: clip` en el marco. Después,
  el marco queda en 0.
- **Foco de teclado:** con Tab, la cámara va hasta la Z escondida (estación 4) y
  hasta "Ver la tienda" (estación 6); con Shift+Tab vuelve. El foco queda a la
  vista y se ve el anillo (`:focus-visible`).
- **Cuadros por segundo:** antes de los arreglos, 59,3 en el celular emulado
  (primera y segunda pasada). Después, la medición dio 20–22, pero en ese
  momento `/tienda` quieta (sin nada del recorrido) también daba 21 con cortes
  de 1 s: el navegador estaba lento en general. **No concluyente**; se repite
  con la máquina descansada.
- **`cazador-de-puertas`:** todo lo nuevo tiene quién lo abra desde `/a-pedido`.
- **Revisión en frío** (zuco-paginas y zuco-refinar): 20 puntos. Se arreglaron
  el foco fuera de cámara, tres datos sin marcar, el loop de hover de los
  juegos y de la Z, un hex suelto, textos de 13 px, Zúko suelto en el cierre
  del celular, `aria-hidden` en las marcas y las aclaraciones del celular, que
  eran "cards de info" (ahora una sola hoja). El resto quedó en "Abierto" y en
  las excepciones.
- **No se verificó:** un teléfono real, Safari, "reducir movimiento" en vivo
  (el navegador integrado no lo emula), el build (lo hace el CI) y nada
  desplegado (no hay proyecto de Firebase).

## Enmienda (2026-12-11): el gesto en dos ejes y los imanes

**Estado:** aceptada. **Decide:** Agus (qué quiere y los imanes en cada toma);
el diseño técnico lo propuso Claude y Agus lo aprobó ("ahora armá el sistema
como quiero"). Carril B.

**Contexto.** Agus, mirando gente usarlo en el celular: cuando la cámara se va
de costado, la gente deja de deslizar para abajo y desliza de costado hasta
entender que es para abajo. Además, en algunos celulares se siente trabado, y
un Zúko apareció en blanco. (No dijo en cuáles: TODO(dato).)

**Qué decide.**
- **Funcionan los dos gestos:** deslizar para abajo, como siempre, y deslizar
  hacia donde va la cámara en ese tramo (contando su giro). Al revés, vuelve.
  En un tramo que baja derecho, un gesto horizontal no hace nada. Quieta en una
  toma, el gesto se compara con el tramo que sigue y con el anterior. La cuenta
  está en `components/recorrido/gesto.ts`; la aplica
  `useGestoEImanes.ts` reescribiendo el delta de Lenis (`virtualScroll`).
  También vale para el desplazamiento horizontal del trackpad.
- **Imanes en cada toma, no en cada estación** (Agus). Esto **reemplaza el
  "Sin snap" de la Decisión**: al soltar a menos del 25 % del alto de la
  pantalla de una toma, la cámara llega a ella en 0,6 s; más lejos, queda donde
  la soltaste. R1 sigue en pie: la cámara sigue sin libertad, sólo hay
  paradas. `lenis/snap` en modo proximidad (viene con `lenis`, sin dependencia
  nueva); los números están en `iman` (`tomas.ts`). Actúa también con la rueda
  en la compu.
- **Lo trabado:** con `syncTouch`, Lenis maneja el dedo con su inercia, en
  lugar del navegador, mientras el recorrido está montado. Así el dedo y la
  cámara marchan con el mismo reloj. `will-change` queda fijo mientras el marco
  está clavado (antes se prendía y apagaba en cada gesto, y la mesa entera se
  repintaba). `ScrollTrigger.config({ ignoreMobileResize: true })`: el marco
  mide `100svh`, así que la barra del navegador no lo cambia.
- **El Zúko en blanco:** las tres imágenes de Zúko que cargaban perezosas
  (`QueSeImprime`, `PediTuDiseno`, `HojaQueSeLevanta`) pasan a `eager` con
  `fetchPriority="low"`. La mesa se mueve con `transform`, y la carga perezosa
  llegaba tarde a un vuelo de cámara.

**Se descartó.**
- **Imanes por estación** (6 paradas): Agus eligió por toma.
- **Un manejo del dedo propio** (`touch-action: none` y una inercia escrita a
  mano): Lenis ya trae la inercia y deja reescribir el gesto, porque lee los
  deltas después del callback.
- **`gestureOrientation: 'both'` de Lenis:** toma el eje más grande sin
  importar hacia dónde va la cámara. En "Cómo pedir", donde la cámara va a la
  izquierda, avanzaría al revés.
- **`snap` de ScrollTrigger:** pelea con el suavizado de Lenis.
- **Pedir las imágenes de la estación siguiente al llegar a la anterior** (lo
  que se había planteado): pide cableado por estación para tres imágenes.
  `eager` con prioridad baja lo garantiza sin cableado.

**Costo en el recurso escaso.** Cuota de Firebase: **cero** (no lee ni escribe
en Firestore). La única descarga nueva: las tres imágenes de Zúko se bajan al
entrar a `/a-pedido` en lugar de cuando aparecen, con prioridad baja. RAM de la
máquina: sólo `next dev`, que ya se corría.

**Cómo se verificó (2026-12-11), en `next dev` y el navegador integrado**, con
toques sintéticos (eventos `TouchEvent` armados a mano: el navegador integrado
no desliza un dedo de verdad):
- **Celular emulado, 375 × 812**, en la fila de impresos (scroll 1340, donde la
  cámara va de costado): dedo a la izquierda +76 px, a la derecha −76 px, para
  arriba +58 px. **Control negativo:** en un tramo que baja derecho (scroll
  392), el gesto horizontal da 0 y el vertical, +59.
- **Imanes:** al soltar a 110 px de la toma de 1340, desde abajo y desde
  arriba, termina en 1340. A 157 px de la de 1827, termina en 1827.
  **Control negativo:** soltar en el medio (1583, a 243 px de las dos, más que
  el radio de 203) queda en 1588 (lo del empujón).
- **Imágenes:** las tres de Zúko con `loading="eager"`, `fetchpriority="low"`,
  cargadas. Las que siguen perezosas son dos SVG chicos de huellas, repetidos.
- **Compu (792 × 682):** la rueda mueve la cámara, `will-change` queda fijo y
  la consola no tiene errores nuevos.
- **No se verificó:** un dedo de verdad en un teléfono (la inercia y la
  sensación), Safari e iPhone (el gesto de volver desde el borde no se puede
  bloquear del todo), si lo trabado se fue (sólo se ve en un teléfono), el build
  (CI) y producción.

**En producción, el mismo día (deploy de `0ac1dce`): `/a-pedido` no se podía
scrollear.** El pin quedaba con largo 0, en la compu y en el celular. Con la
página en caché, el `load` llega a los 239 ms, antes de que React arme la
cámara, y ScrollTrigger no volvía a medir. Al simular el `load` a mano, el
recorrido volvía a medir 3994 px. En `next dev` no pasa (React arma todo dos
veces). **Arreglo (`6b26f04`):** `useCamara` pide `ScrollTrigger.refresh()` en
el cuadro siguiente a armar la cámara. No se sabe si el deploy anterior
(`f819dc7`) ya lo tenía: el recorrido no cambió entre los dos, y nadie miró
`/a-pedido` en producción después de ese deploy. **Lección:** un recorrido
con pin se verifica en producción, no sólo en `next dev`.
