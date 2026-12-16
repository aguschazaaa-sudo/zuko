# Assets de marca de la tienda

Lo del kit de marca de Zuco (versión del 2026-12-09) que va a la web, listo para
importar. **Antes de armar una sección, leé esto.** Las reglas de diseño (paleta,
recetas, lista negra) siguen en las skills `zuco-paginas` y `zuco-refinar`; acá
está **qué archivo existe y cuándo se usa**.

La marca es **Zuco**. El logo dice **ZUKO** (con K y sin tilde). La mascota es
**Zúko**, un castor naranja.

## Cómo se usa

Todo sale de un solo lugar, `@/marca`, con nombres tipados:

```tsx
import Image from 'next/image';
import { stickers, animados, poseSegun, logo } from '@/marca';

<Image src={logo.horizontal.naranja} alt="Zuco" />
<Image src={stickers.color[poseSegun.bienvenida]} alt="Zúko saluda" />
<Image src={animados.naranja[poseSegun.espera]} alt="Zúko, sentado esperando" />
```

- Las imágenes están importadas: Next sabe su ancho y alto (sin saltos de
  diseño) y les pone huella en el nombre. **No las achica en la tienda publicada**
  (medido el 2026-12-14, ADR 010, enmienda): lo que pesa el archivo es lo que baja
  el visitante. Una foto nueva va en WebP, al tamaño que hace falta.
- Los SVG se sirven tal cual (Next no los toca); los animados animan solos
  adentro de un `<Image>` o un `<img>`.
- Los videos no se importan: están en `public/marca/video/` y `orbita` da las
  rutas.
- En CSS Modules, una baldosa de patrón va con su ruta relativa:
  `background: url('../marca/patrones/huellas-baldosa.svg') 0 0 / 130px repeat;`.

| Archivo | Qué exporta |
|---|---|
| `zuko.ts` | `stickers`, `animados`, `poseSegun`, `asomadoRoto` |
| `logo.ts` | `logo` (horizontal, horizontal chica, apilado, isotipo × 5 colores), `iconoApp` |
| `iconos.ts` | `huella`, `rastroHuellas`, `cola`, `dientes`, `mordidaRecorte`, `interfazEnPrueba` |
| `patrones.ts` | `patrones` (huellas, colas tejidas, monograma Z, ondas: quieto, animado y baldosa) |
| `figuras.ts` | `vistas` (4 poses × 4 ángulos), `saluda3dTransparente` |
| `video.ts` | `orbita` (MP4, WebM transparente y portada) |
| `index.ts` | todo lo anterior junto |

Los favicons no se importan: están en `app/favicon.ico`, `app/icon.svg` (la O
mordida, naranja sobre marrón) y `app/apple-icon.png` (180 px), y Next los pone
en el `<head>` solo.

## Zúko: cada pose dice una cosa

Elegí la pose por lo que dice la sección, con `poseSegun`, no por cuál queda
mejor:

| Significado | Pose | Dónde va |
|---|---|---|
| `bienvenida` | saluda | inicio, primer contacto, mensajes de hola |
| `recomienda` | contento | destacados, "te va a gustar" |
| `festeja` | se ríe | compra hecha, gracias |
| `espera` | sentado | carrito vacío, cargando, sin resultados |
| — | parado | **sin rol asignado**: existe, pero preguntá antes de usarlo |
| algo termina | asomado | **⚠️ roto, ver abajo** |

- **Stickers** (PNG con troquel, 450 a 660 px): `color` es el principal, y va
  bien sobre teal, amarillo, marrón claro y crema. Los `mono-…` son para variar
  dentro de la paleta (por ejemplo, una pose por color en una colección).
- **Animados** (SVG): cada color es Zúko entero teñido; `naranja` es el natural.
  Con "reducir movimiento" se quedan quietos solos.
- Zúko **nunca** va sobre un fondo de su mismo color (mono naranja sobre
  naranja, teal sobre teal).
- Nunca un hueco tipo "[FOTO]": si falta una imagen, va el Zúko real.

### ⚠️ Zúko asomado está roto

**No se usa hasta arreglarlo** (Agus, 2026-12-09). A una patita le falta el
color: quedó sólo el contorno. Hay que rehacerlo **a partir de la imagen original
(la padre)**, no retocando este PNG. Por eso se exporta como `asomadoRoto`, y la
regla de guardia `asomado-roto` bloquea usarlo en `app/` y `components/`.

Cuando llegue arreglado: se reemplaza `zuko/stickers/zuko-asomado.png`, se
renombra `asomadoRoto` a `asomado` y se borra la regla de
`scripts/hooks/guardia.reglas.sh`.

## Logo

Es Modak sin redibujar con una mordida de dos dientes en la O, en paths: no hace
falta cargar la fuente Modak. No se deforma, no se le cambia la mordida, no se
escribe con tilde.

| Dónde | Versión |
|---|---|
| Header, etiquetas, cajas (desde 120 px de ancho) | `logo.horizontal` |
| De 80 a 120 px | `logo.horizontalChica` (en grande se ve floja) |
| Menos de 80 px, avatares de 32 a 48 px | `logo.isotipo` (la O mordida) |
| Sticker redondo o cuadrado (desde unos 56 px) | `logo.apilado` |
| Avatar de redes | `iconoApp` (apilado crema sobre naranja) |

- **Zona de respeto:** alrededor queda libre la mitad del alto de una letra: sin
  texto, bordes ni imágenes.
- **Color:** naranja sobre crema es la firma, pero da 2,5:1: sólo en grande. En
  chico, naranja sobre marrón (4,2:1) o crema sobre marrón (10,4:1). Evitar
  naranja sobre amarillo, teal o marrón claro.
- `negro` y `blanco` son para piezas de una sola tinta (sello, grabado,
  impresión). En la web no va negro puro.

## Recursos del castor

Cada uno significa una cosa y se usa sólo para eso. Máximo uno grande y uno
mediano por sección, siempre anclados a algo. Son decorativos: `alt=""` y
`aria-hidden`.

| Recurso | Significa | Uso |
|---|---|---|
| `huella`, `rastroHuellas` | avanzar | progreso, pasos para comprar, envío; las reseñas llevan 5 huellas en vez de estrellas |
| `cola` | deslizá | filas horizontales, feed |
| `dientes` | sorpresa | caja sorpresa y figura secreta, nada más |
| `mordidaRecorte` | comprar | **sólo** la forma del botón de agregar al carrito |

`interfazEnPrueba` (carrito, usuario, buscar, menú, cerrar) **está en prueba**:
no se usa sin preguntarle a Agus. Pintan con `currentColor`, así que como imagen
salen negros: van como máscara CSS con `background: var(--tinta)`.

## Patrones

Sólo en fondos de baja jerarquía y **nunca detrás de un producto**. Cada uno
viene quieto, animado y en baldosa.

⚠️ **Reducir movimiento:** sólo el monograma Z se frena solo. Huellas, colas
tejidas y ondas animan con SMIL y **no** lo respetan: bajo
`@media (prefers-reduced-motion: reduce)` la tienda tiene que mostrar el quieto
o la baldosa.

## Figuras 3D

Los modelos (STL, 3MF, GLB y el visor) **no están en el repo**: pesan unos
125 MB y la web no usa 3D en tiempo real. Lo que sí está, provisorio hasta que
haya fotos de producto (`TODO(dato)`):

- `vistas`: las 4 poses de la serie (saluda, contento, se ríe, sentado) en 4
  ángulos (frente, tres cuartos, costado, espalda). Su fondo es `#FFF7EE`, que
  **no es de la paleta**: sobre crema o blanco cálido casi no se nota; sobre un
  color, se ve el cuadrado.
- `saluda3dTransparente`: saluda de frente, 640 × 640, fondo transparente con
  sombra de piso. Va sobre cualquier color.

**Hay dos castores (2026-12-14).** `saluda` es el **nuevo**: el mismo modelo que se
imprime, renderizado en Blender a 640 × 640. `contento`, `se-rie` y `sentado` son
los del kit (420 × 420) y no tienen modelo nuevo. Por eso, fuera de la caja de la
serie en `/tienda`, que muestra las cuatro poses, **se usa `saluda`**. Los dibujos
2D (stickers y animados) no cambiaron: son los que mandan.

**Para rehacer las de `saluda`** (el `.blend` está fuera del repo; Agus lo tiene):
`scripts/marca/render_zuko.py` las saca de Blender y `scripts/marca/componer_zuko.py`
les pone la sombra y el fondo. Cada script dice cómo se corre.

`parado` no tiene figura 3D.

## Video: órbita de cámara

La toma elegida para mostrar el paso de 2D a 3D: la cámara da la vuelta a Zúko
saluda, 3 s en loop. Inicio y ficha.

- `orbita.mp4[320]` (88 KB, fondo crema) es el de por defecto: anda en todos
  lados, iPhone incluido. `640` para pantallas grandes.
- `orbita.webmTransparente` para apoyarlo sobre color. Safari no muestra bien la
  transparencia.
- Lo que el componente tiene que hacer (el navegador no lo hace solo): con
  "reducir movimiento", sin `autoPlay` (queda la portada); y reproducir sólo
  cuando está en pantalla.
- **Es el castor nuevo** (2026-12-14). Se rehace con `render_zuko.py` y
  `componer_zuko.py` en modo `orbita`, y `scripts/marca/video_zuko.py`. Si cambia, va
  con un nombre nuevo (lo de `public/` no lleva huella y el CDN puede servir el viejo).
- **Todavía no lo usa ninguna página.**

## Lo que quedó en el zip del kit, y por qué

El zip completo está fuera del repo (el repo es público y el zip pesa 207 MB).

| Qué | Por qué no está acá |
|---|---|
| Modelos 3D (STL, 3MF, GLB, visor HTML) | ~125 MB; la web no usa 3D en tiempo real |
| Los 72 cuadros PNG de la órbita | ~19 MB; sirven para armar otro formato de video |
| PNG del logo a 1600 px | son para redes e impresión; la web usa los SVG |
| Fuentes `.ttf` | la web las carga con `next/font/google` (Bagel y Inter ya están en `app/layout.tsx`; Fredoka 600 entra con la polaroid). Modak no hace falta: el logo está en paths |
| `mordida-ejemplo-card.svg` | es la mordida en una card, que está prohibida |
| El Zúko que baila (HTML) | es una escena entera para festejo o un posteo, no un recurso de sección |
| Paleta en CSS, JSON y SVG | los tokens ya están en `app/globals.css` (coinciden los 10 hex) |

## Para agregar o cambiar un asset

1. El archivo va en la subcarpeta que corresponde de `marca/` (o en
   `public/marca/` si es un video).
2. Se nombra en el `.ts` de su categoría, con su significado en el comentario.
3. `bash scripts/verificar_marca.sh` tiene que dar 0 fallos: revisa que cada
   archivo nombrado exista y que no quede ninguno sin nombrar.
