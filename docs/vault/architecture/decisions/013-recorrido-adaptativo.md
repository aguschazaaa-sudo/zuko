# ADR 013 — El recorrido del taller se adapta a la forma de la pantalla

- **Fecha:** 2026-12-11
- **Estado:** **aceptada y hecha** (Agus, 2026-12-11: "hacelo completo", sobre
  la propuesta de esta sesión). Sin desplegar: no hay proyecto de Firebase.
- **Carril:** C para decidir el diseño y después B (cambia una página
  publicada, sin capacidad nueva; [workflows](../workflows.md)). No toca
  cobros, precios, stock ni datos de quien compra.
- **Decide:** Agus, el pedido y la propuesta ("hacelo completo"). El diseño
  técnico y la coreografía de cada estación los propuso Claude.
- **Enmienda a:** [ADR 012](012-recorrido-del-taller.md), filas "Celular" y
  "Zoom" de la decisión, y lo "Abierto" del celular.

## Contexto

Agus, 2026-12-11: `/a-pedido` está "hermosa en PC", pero en el celular "se
siente como una adaptación de la versión de pc", "colapsada de cosas, no
respira", y "todo el scroll se siente muy vertical, siendo que el gran
atractivo era romper con esa verticalidad". La mayoría de los clientes entra
por celular. Pidió que el canvas sea adaptativo de verdad, sin miniparches,
sin romper la compu, y pensando también en tablets.

Lo medido antes de decidir (navegador integrado, `next dev`, 2026-12-11):

| Problema | Causa |
|---|---|
| Celular apretado | La unidad del mundo era "una pantalla" y cada estación se diseñó para una pantalla de compu (16:10). En el celular (9:19,5) la misma estación se reapilaba adentro: grillas de 2 × 3, dos hojas al 45 % del ancho, cuatro tiras en una pantalla |
| Celular vertical | El camino del celular bajaba 5,4 pantallas y se corría 0,6 de ancho: el 95 % del movimiento era scroll vertical |
| Tablet parada | El corte era `max-width: 760px`: una tablet parada (768 × 1024) recibía la composición de la compu estirada, con letra chica y huecos enormes |
| Celular girado | El marco medía al menos 600 px: en 844 × 390 la mitad de abajo de la mesa (y "Pedir un diseño") quedaba siempre fuera de la vista. Ya pasaba antes |

## Decisión

**1. El formato lo elige la forma de la pantalla, no el ancho.**
`apaisada` (más ancha que alta: compu, notebook, tablet acostada) hace el
camino del ADR 012, **con los mismos números**. `vertical`
(`(orientation: portrait)`: celular y tablet parada) hace un camino propio.
La letra y los espacios de vertical crecen con el ancho (`clamp` con `cqw`),
así una tablet parada ve la misma coreografía, más grande.

**2. Una estación es un pedazo de mesa con tomas.** En `camino.ts` cada
estación tiene, por formato, un `lugar` (su caja en el mundo, de cualquier
tamaño en pantallas, y su giro) y una lista de `tomas` (dónde se queda quieta
la cámara, por el centro de la pantalla, con giro propio). En la compu cada
estación sigue siendo una pantalla con una toma. En vertical, la cámara se
mueve adentro de la estación y muestra una idea por pantalla:

| Estación | Vertical |
|---|---|
| Llegada | Una pantalla. Sin la etiqueta "La tienda" (queda en el cierre): la figura va sola al medio y la hoja con "Pedir un diseño" respira |
| ¿Qué se puede imprimir? | Una fila de 3 pantallas: derecho al título y la figura, después **de costado** por las cosas impresas (dos o tres por toma) |
| ¿Ya existe o hay que diseñarlo? | El título donde las huellas se abren en dos; la cámara baja en diagonal a "Ya existe" (girada −5°) y cruza a "Lo diseñamos" (5°), cada hoja a pantalla completa |
| Cómo pedir | 4 pantallas de costado: **un paso por toma, caminando hacia la izquierda** detrás de las huellas |
| Aclaraciones | El plano derecho y después **un cuarto de vuelta** (−90°) hasta la hoja de especificaciones, acostada en la mesa: se lee derecha y el plano queda arriba, visto de costado |
| Pedí tu diseño | Una pantalla, la cámara derecha otra vez: la hoja arriba, Zúko debajo y "Ver la tienda" al costado |

**3. Un tercer tramo, el `paneo`**: de costado, sin zoom y a ritmo parejo
(0,6 pantallas de scroll), además del `recto` y el `vuelo` del ADR 012.

**4. Celular girado:** en pantallas acostadas de menos de 600 px de alto, el
marco mide la pantalla (sin el mínimo de 600 px). La compu no cambia.

| Pieza | Dónde |
|---|---|
| Datos: estaciones, lugares y tomas | `components/recorrido/camino.ts` |
| Cuentas: tomas en el mundo, scroll por tramo, tamaño de la plancha | `tomas.ts` |
| Huellas por formato; en vertical se cortan en su punto de llegada (`hypot()` en CSS), así alcanzan en la tablet y no se pasan en el celular | `rastros.ts`, `Huellas.module.css` |
| Cámara: un tramo por toma | `useCamara.ts` |
| Foco de teclado: va a la toma más cercana a lo enfocado (deshace el `transform` de la cámara con `DOMMatrix`) | `useFocoALaVista.ts` |
| Composición vertical de cada estación, en su archivo (tope de 200 líneas): `QueSeImprimeVertical`, `ExisteODisenaVertical`, `ComoPedirVertical`, `AclaracionesVertical` `.module.css`. El elemento lleva las dos clases (`juntar`, `estaciones/clases.ts`); las verticales usan clases dobles o descendientes para ganar sin depender del orden del CSS | `estaciones/` |
| Reducir movimiento en vertical: cada estación vuelve a ser una pantalla apilada, con la composición del celular del ADR 012 (sus bloques pasaron a `(orientation: portrait) and (prefers-reduced-motion: reduce)`). Salvo la llegada y el cierre, que son una pantalla en los dos casos y usan la composición nueva (la llegada, sin "La tienda", también apilada) | los `.module.css` de cada estación |

## Abierto — lo decide Agus

- **La llegada en vertical sin "La tienda".** La puerta a la tienda queda sólo
  en el cierre. ¿Va así, o vuelve a la llegada de otra forma?
- **El largo:** el celular pasó de ~5,8 a 10,65 pantallas de scroll (14 tomas).
  Si se siente largo, se acortan los paneos (0,6) o los vuelos (0,8) en
  `tomas.ts`.
- **Celular girado:** entra todo salvo el final de la lista de materiales de
  "Aclaraciones", que se corta. Arreglarlo del todo pide composiciones propias
  para pantallas acostadas y bajas.
- Lo que sigue abierto del ADR 012 (contenido inventado, recursos del castor,
  las cuatro excepciones sin escribir) no cambia.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Ajustar la composición del celular estación por estación (miniparches) | Agus, textual: "no quiero miniparches". Y no rompe la verticalidad |
| Diseñar el mundo a un tamaño fijo y que la cámara lo escale a la pantalla | La letra escalaría con la pantalla: ilegible en el celular, o zoom mayor a 1 en la tablet (borroso; ADR 012) |
| Corte por ancho con un tercer escalón para tablets | Una tablet parada tiene la forma de un celular: la forma decide la coreografía, el ancho sólo el tamaño |
| Usar el camino vertical en el celular girado | Las composiciones verticales piden pantallas altas |
| Que en vertical la cámara gire 90° en cada estación | Marea; un solo cuarto de vuelta, en el plano, donde tiene sentido (caminar alrededor del dibujo) |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. Todo corre en el navegador.
- **Descarga:** sin dependencias nuevas. Código propio y CSS.
- **Por cuadro:** lo mismo que el ADR 012, una transformación sobre una capa.
  Medido el 2026-12-11 en `next dev`, celular emulado 390 × 844, recorriendo
  las 14 tomas en 8 s: **58,9 cuadros/s** (p95 16,8 ms, peor 67 ms).
- **Memoria de video:** la plancha vertical mide 5,25 × 8,75 pantallas (antes
  2,3 × 7,1), pero el navegador pinta sólo la parte cercana a la pantalla
  (ADR 012).
- **RAM de esta máquina:** nada nuevo. `next dev` ya corría; no se instaló
  nada.

## Cómo se verificó

En `next dev` local y el navegador integrado, 2026-12-11:
- **La compu no cambió:** antes de tocar nada se guardó, a 1440 × 900, el
  `transform` de la cámara, la caja de cada título y de cada hoja que asoma en
  las 6 paradas, y el largo de la página. Después del cambio, los 6
  `transform`, las 36 cajas de títulos, las 6 de hojas y el largo (5580 px)
  dan iguales. Control positivo: el código nuevo estaba corriendo (están los
  rastros nuevos de vertical). Control negativo: corriendo un título 1 px, la
  comparación lo marca.
- **Renderizado**, toma por toma, a 390 × 844 y 360 × 640 (celular), 768 ×
  1024 (tablet parada); y la llegada y "Cómo pedir" a 1024 × 768 (tablet
  acostada, el camino de la compu) y 844 × 390 (celular girado). El largo de
  la página coincide con el calculado (10,65 pantallas en vertical).
- **Teclado:** en el celular, Tab lleva la cámara a la Z escondida (último
  paso) y a "Ver la tienda" (cierre), y Shift+Tab vuelve; lo enfocado queda a
  la vista.
- `cazador-de-puertas`: todo lo nuevo tiene consumidor, ninguna clase
  vertical queda sin aplicar, las variables CSS coinciden y nada de afuera
  depende de lo que cambió.
- **Revisión en frío** (un agente de sólo lectura, con zuco-paginas,
  zuco-refinar y las excepciones): nada grave; la cámara de la compu da los
  mismos números, la especificidad no pierde y "reducir movimiento" apaga todo
  lo vertical. Se arreglaron: la cámara veía hasta 64 px a la izquierda de la
  plancha a mitad del cuarto de vuelta (las estaciones 4 a 6 se corrieron 0,25
  a la derecha; mirado de nuevo a mitad del giro), el chequeo de "a la vista"
  del foco ahora mide contra el marco y no contra la ventana, y las huellas
  sin `hypot()` (navegadores viejos) salen enteras en vez de romperse.
- Después de esos arreglos la compu se volvió a comparar: igual. Arnés de
  hooks sin fallos, `verificar_marca`: 0 fallos, `auditar_arranque`: 0 fallos.
- **No se verificó:** un teléfono y una tablet de verdad, Safari, "reducir
  movimiento" en vivo (el navegador integrado no lo emula), el build (lo hace
  el CI) y nada desplegado (no hay proyecto de Firebase).
