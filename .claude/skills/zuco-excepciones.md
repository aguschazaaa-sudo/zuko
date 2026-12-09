# Excepciones de Zuco

Lo que [zuco-paginas](zuco-paginas/SKILL.md) aprobó y
[zuco-refinar](zuco-refinar/SKILL.md) no tiene que marcar como error. Las dos
skills lo leen antes de empezar. Si una regla choca con esta lista, manda la
lista; lo que no está acá se revisa como siempre.

## Colores

- Los hex de la receta "veta" (`#7A4219`, `#4A250B` y `#F4E2CC`) están
  permitidos. No están en la paleta, pero son la receta: no se pasan a variables
  ni se marcan.
- `#000` y `#0000` adentro de máscaras CSS (`mask`, `-webkit-mask`) están
  permitidos: ahí no pintan, recortan.

## Logo y monograma

- La Z de Modak del patrón "Monograma Z" está permitida. El monograma sigue sin
  mordida.
- La mordida del logo está permitida. "Mordida sólo en el botón de agregar" es
  una regla de la UI, no del logo.

## Datos de ejemplo

- Los datos de las recetas son ejemplos, no datos: "HECHO EN CÓRDOBA", "boceto
  en 48 h", "3 fotos", "Nº 012 de 150", "$14.900", "VIE 19 · 20H", "tu mascota
  en 3D" y "mandanos tu dibujo". En la UI real van como `TODO(dato)` en el
  código, no en pantalla, hasta que Agus los confirme.
- Reseñas y polaroids de clientes, sólo con datos reales. Sin datos reales no se
  muestran: ni relleno ni ejemplo.

## Contraste (pendiente de Agus)

- Ningún color de la paleta da AA (4,5:1) en texto normal sobre `--naranja`. El
  que más se acerca es `--teal-oscuro`, con 4,48.
- Mientras Agus decide, sobre naranja sólo va **texto grande** (≥ 18,66 px
  bold) en `--tinta` (4,20: pasa el 3:1 de texto grande). Si no, el fondo pasa a
  `--naranja-sombra` con texto `--blanco` (4,58).
- Esto pisa el "blanco cálido sobre naranja" de zuco-refinar y el TIENDA de la
  pantalla partida: `--blanco` sobre naranja da 2,63, no llega ni a texto
  grande. Ojo también con `--crema` sobre `--naranja-sombra`: 4,32, no pasa.
- Las vetas tampoco están resueltas: la franja `#7A4219` de la veta oscura da
  2,93 sobre naranja, y la veta de anillos da entre 1,15 y 4,32 sobre teal o
  crema. Refinar lo informa como pendiente de Agus; no toca la receta.
- Calculado el 2026-12-09 con la fórmula de WCAG 2: luminancia relativa en sRGB
  y (L1 + 0,05) / (L2 + 0,05).

## Movimiento

- Los loops de hover van sólo bajo `@media (hover:hover)`: en el celular no hay
  mouse que quede encima.
- Todo `:hover` reacciona también a `:focus-visible`.
