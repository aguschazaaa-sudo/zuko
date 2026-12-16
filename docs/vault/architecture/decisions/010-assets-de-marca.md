# ADR 010 — Los assets de marca entran a la tienda como imports estáticos, y lo pesado se queda afuera

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** el diseño técnico lo propuso la IA; **lo que entra y lo que no lo
  marcó Agus** ("el modelo 3D queda afuera") y también lo de Zúko asomado
  (está roto, no se usa hasta rehacerlo). Carril B: se publica, pero no agrega
  ninguna capacidad nueva.

## Contexto

Agus pasó el kit de marca de Zuco: un zip de 207 MB, con 255 archivos (versión
del 2026-12-09), más una guía de uso. Tiene a Zúko en stickers y animado, el
logo, íconos, patrones, los modelos 3D de las figuras y un video de cámara. El
repo es público ([ADR 007](007-repo-publico.md)) y la tienda no usa 3D en
tiempo real ([ADR 003](003-stack-de-la-tienda.md)): hay que decidir qué del kit
entra, cómo, y cómo se evita que una sesión futura use mal lo que entró.

## Decisión

| Qué | Decisión |
|---|---|
| Dónde viven los assets | En [`apps/tienda/marca/`](../../../../apps/tienda/marca/LEEME.md), **fuera de `public/`**, importados de forma estática. Un índice tipado, `@/marca`, los nombra: `zuko.ts` (stickers y animados, `Pose`, `poseSegun`), `logo.ts`, `iconos.ts`, `patrones.ts`, `figuras.ts`, `video.ts` e `index.ts` |
| Qué pose usar | `poseSegun` traduce un **significado** a una pose: bienvenida → saluda, recomienda → contento, festeja → se ríe, espera → sentado. `parado` existe pero no tiene rol: se pregunta antes de usarlo |
| Los videos | En `apps/tienda/public/marca/video/` (la órbita de cámara: MP4 y WebM transparente a 320 y 640, y la portada). Next no importa videos, así que van en `public/` |
| Favicons | Por convención de Next: `app/favicon.ico`, `app/icon.svg` (la O mordida, naranja sobre marrón) y `app/apple-icon.png` (180 px) |
| La página provisoria | `app/page.tsx` y `page.module.css` usan el logo horizontal naranja (con su zona de respeto) y a Zúko sentado animado (= espera), en lugar del texto "Zuco" en Bagel. Es la primera puerta del índice: así el build de CI resuelve los imports de verdad. El hero sigue siendo de Agus |
| Capturas de los modelos 3D | 16 PNG de 420 × 420 (4 poses × frente, tres cuartos, costado, espalda), recortados de las "vistas" del kit con el `sharp` que ya trae Next en la tienda, más `zuko-saluda-3d-transparente.png` (el cuadro 0 de la órbita, 640 × 640, fondo transparente). **Provisorias** hasta que haya fotos reales de producto: TODO(dato). El fondo de las vistas es `#FFF7EE`, que no es de la paleta |
| Zúko asomado | **Roto**: a una patita le falta el color (Agus, 2026-12-09). Se exporta como `asomadoRoto`, con `@deprecated`, y una regla de guardia nueva, `asomado-roto`, bloquea `asomadoRoto` y `zuko-asomado` en `apps/tienda/app/` y `apps/tienda/components/`. Para usarlo hay que rehacerlo **a partir de la imagen original (la padre)**, no retocando este PNG |
| Un chequeo de segundos | [`scripts/verificar_marca.sh`](../../../../scripts/verificar_marca.sh) mira en los dos sentidos que el índice (`marca/*.ts`) y los archivos coincidan: cada import existe, cada ruta de video existe en `public/`, y ningún asset queda sin nombrar. Corre en el CI, en el job `hooks` de `.github/workflows/ci.yml` |

**Por qué imports estáticos.** Next le da a cada imagen su ancho y alto (sin
saltos de diseño), le pone una huella al nombre del archivo (para el caché) y
optimiza los PNG. Los SVG los sirve tal cual: Next pone `unoptimized` solo
cuando el `src` termina en `.svg` (leído en `node_modules/next/dist/docs`,
versión instalada).

**Por qué el chequeo.** Los tipos de Next declaran `*.svg` y `*.png` con
comodín: un import mal escrito pasa `tsc` y recién rompe en el build. El script
lo atrapa en segundos y sin compilar.

**Por qué el aviso de asomado está en dos lugares.** Queda en el código (el
nombre `asomadoRoto`) y además se mide (la regla de guardia), porque un
comentario no frena a nadie. Cuando llegue arreglado: se reemplaza el PNG, se
renombra a `asomado` y se borra la regla.

### Hallazgos del kit (contexto, no decisiones)

Quedaron escritos en el [LEEME de la marca](../../../../apps/tienda/marca/LEEME.md)
y en las skills de Zuco, y se anotan acá porque cambian cómo se arma una sección:

- **Reducir movimiento:** de los cuatro patrones animados, sólo el monograma Z
  se frena solo. Huellas, colas tejidas y ondas animan con SMIL y **no**
  respetan `prefers-reduced-motion`: la tienda tiene que mostrar el quieto o la
  baldosa. Los Zúko animados sí se quedan quietos solos.
- **Los íconos de interfaz** (en prueba) usan `currentColor`: como imagen salen
  negros. Van como máscara CSS.
- **Un video con `autoplay`** no respeta reducir movimiento solo: lo tiene que
  resolver el componente.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Todo en `public/` | Sin huella en el nombre (el caché puede servir una versión vieja), ancho y alto a mano, y un typo en una ruta no lo ve nadie hasta que alguien abre la página |
| Traer el zip entero al repo | El repo es público ([ADR 007](007-repo-publico.md)) y el zip pesa 207 MB. Con lo que entró, el repo suma unos 10,7 MB (medido el 2026-12-09) |
| Los modelos 3D (STL, 3MF, GLB y el visor HTML, unos 125 MB) | La web no usa 3D en tiempo real ([ADR 003](003-stack-de-la-tienda.md)). Los marcó Agus: "el modelo 3D queda afuera" |
| Los 72 cuadros PNG de la órbita (unos 19 MB) | Ya está el video armado; los cuadros sirven para hacer otro formato, y el zip los conserva |
| Los PNG del logo a 1600 px | Son para redes e impresión; la web usa los SVG |
| Las fuentes `.ttf` | La web carga las suyas con `next/font/google`. Modak no hace falta: el logo está en paths |
| `mordida-ejemplo-card.svg` | Es la mordida dentro de una card, que está prohibida por las skills de Zuco |
| El Zúko que baila (HTML) | Es una escena entera para un festejo o un posteo, no un recurso de sección |
| La paleta en CSS, JSON y SVG | Los 10 hex coinciden con `app/globals.css`: sería una segunda fuente de verdad |
| Abrir los visores 3D (HTML de 5 MB con WebGL) para sacar capturas | Con ~2 GB de RAM libres en esta máquina, no |
| Quitarle el fondo a las vistas por color | La panza blanca de Zúko se confunde con el fondo crema |
| Dejar asomado en el índice sin aviso, o sólo con un comentario | Un comentario no frena a nadie; por eso, además, una regla medida |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero lecturas y cero escrituras de Firestore: los
  assets son archivos estáticos que sirve la tienda en App Hosting. **El
  tráfico que eso cueste está sin medir**, porque no hay proyecto:
  TODO(dato) ([ADR 002](002-firebase-backend-y-hosting.md)). Lo que se puede
  decir hoy: el video por defecto (MP4 a 320) pesa 88 KB, y los PNG pasan por
  la optimización de Next.
- **RAM:** copiar archivos y recortar 16 imágenes con `sharp` fueron segundos.
  Nada se compiló.
- **Minutos de CI:** el build de la tienda resuelve ahora estos imports; sin
  medir el cambio ([ADR 007](007-repo-publico.md)).
- **Disco:** unos 10,7 MB al repo (medido el 2026-12-09).

## Cómo se verifica

Hecho el 2026-12-09, acá:

- **Positivo:** `bash scripts/verificar_marca.sh` dio 0 fallos.
- **Negativo, en una copia del repo:** un import mal escrito, un video borrado y
  un asset sin nombrar. Los tres se detectaron, con salida 1. (La cantidad de
  cosas revisadas la calcula el script; no se escribe acá.)
- **Un caso real:** el script encontró el favicon copiado dos veces; se borró la
  copia de `marca/`.
- **Los hooks:** `bash scripts/hooks/probar_hooks.sh` dio 0 fallos y 0 avisos,
  con los cuatro controles nuevos de `asomado-roto` en ok (dos que bloquean y
  dos que pasan).
- **Los 16 recortes:** ninguno toca el borde (la figura no quedó cortada),
  revisado por píxeles y mirando una hoja de contacto.
- **La paleta:** los 10 hex del kit son iguales a los de `app/globals.css`;
  con un hex cambiado a propósito, el `diff` lo marca.
- **Renderizado, en una réplica:** un HTML suelto con los mismos archivos y el
  mismo CSS que la página provisoria, en el navegador integrado: el logo, Zúko
  sentado, stickers, animados y vistas sobre fondos de la paleta, y el patrón de
  huellas, se ven bien. El SVG de Zúko sentado tiene 14 animaciones corriendo;
  el del logo, que es quieto, 0 (control negativo).

**Lo que NO se verificó, y quién lo cierra:**

- **El build: cerrado el 2026-12-09** con la corrida `48440344919`
  (commit `48900a7`): los cuatro jobs en `success`; en el log, `next build`
  compila y genera `/`, `/icon.svg` y `/apple-icon.png`, y el paso
  `verificar_marca` da 0 fallos. Los imports de `@/marca` resuelven en Next.
- **La página de Next renderizada:** acá no se corre `next dev`. Se miró la
  réplica de arriba, no la página.
- **Reducir movimiento en vivo:** el navegador integrado no lo emula. Que los
  animados lo respetan se leyó en su CSS (`@media (prefers-reduced-motion)`).
- **El deploy:** no hay proyecto de Firebase.

Cuando el CI corra: el control positivo es que el job `tienda` termine en
`success` con `next build` compilando `/`; el negativo, que un import inventado
en una copia lo haga fallar. Para el renderizado, abrir la página y ver el logo
y a Zúko (no alcanza un 200).

## Enmienda (2026-12-14): el castor nuevo reemplaza los renders de "saluda"

Agus rehízo a Zúko en 3D para imprimirlo y salió mejor que el del kit. Decidió
usarlo en la web, **sin redibujar el 2D y sin modelar más poses**. Carril B.

| Qué | Cómo |
|---|---|
| Renders de `saluda` | Las 4 vistas y `zuko-saluda-3d-transparente`, en **WebP** de calidad 97 (ver "Costo"). Salen del modelo que se imprime, con los colores de `globals.css` |
| Las vistas siguen con fondo opaco | La vitrina de la home apila los cuatro ángulos: transparentes, se verían unos a través de otros |
| Home y `/a-pedido` | Donde se mostraban otras poses del castor viejo, ahora va `saluda`: en la home, de adelante y de atrás |
| La caja de la serie en `/tienda` | **Conviven los dos**: `saluda` nuevo y las otras tres del kit, que no tienen modelo |
| Órbita | `zuko-orbita-v2-*`, del castor nuevo: 72 cuadros, 3 s en loop, con los mismos tamaños y formatos. Los videos viejos se borraron. Hoy ninguna página la usa |
| Cómo se rehacen | `scripts/marca/` (`render_zuko.py`, `componer_zuko.py` y, para la órbita, `video_zuko.py`). El `.blend` queda fuera del repo, como los demás modelos |

**Se descartó** sacar los stickers del 3D: se probó, y se pierden los bigotes que
salen de la cara y el trazo a mano.

**Costo:** cuota de Firestore, cero. Los renders corren acá en segundo plano: cerca de
un minuto por imagen. **Descarga, medida en producción el 2026-12-14: ahí Next no achica
las imágenes**, aunque en `next dev` sí (la página pide `/_next/static/media/….png`
entero). Es lo contrario de lo que dice "Por qué imports estáticos", más arriba: en la
tienda publicada, lo que pesa el archivo es lo que baja el visitante. Las cuatro vistas
de la vitrina, como PNG, pesaban unos 650 KB (las del castor viejo, 510); en WebP, unos
115. Con calidad 90 el pelaje se lavaba.

**Cómo se verificó:** en `next dev` y el navegador integrado, a 1440 px: la home, la
mesa y los impresos de `/a-pedido`, la caja de la serie y el juguete; a 375 px, la
home y la mesa. La vuelta de la vitrina se midió cuadro por cuadro: cada baldosa pasa
por los cuatro ángulos y arranca en el que está quieta. Aparecieron dos desajustes, y
se corrigieron: el hilo de la etiqueta quedaba atado al aire, y en el estante la
figura no tocaba la tabla. **No se verificó:** un teléfono de verdad, Safari ni
"reducir movimiento".

## Por qué no lleva "Por qué existe esto (no revertir)"

No hay un daño que haya ocurrido: todo lo de arriba es prevención (el import mal
escrito que `tsc` no ve, el asomado roto que alguien podría usar). Si alguna vez
una de estas reglas se salta y cuesta algo, ese día se agrega con la fecha y el
daño.
