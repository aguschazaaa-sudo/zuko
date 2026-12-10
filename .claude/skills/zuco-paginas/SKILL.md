---
name: zuco-paginas
description: Construir páginas o secciones enteras de la web/tienda de Zuco (Next.js) con el sistema visual fijo de la marca: paleta PetZen, Bagel Fat One, recursos del castor y lista negra. Usar cuando Agus pide la home, una ficha de producto, el catálogo, el carrito, una landing o una sección nueva.
---

# Zuco · páginas enteras (uso bruto)

Antes de empezar, leé [excepciones](../zuco-excepciones.md).

Skill para armar páginas completas o secciones grandes de la web de Zuco (figuras 3D impresas, mascota castor Zúko). La estética NO se elige: ya está decidida. Tu trabajo es componer bien con piezas aprobadas, no inventar estilo nuevo. Si algo no está en este archivo, preguntá antes de improvisar.

Para pulir una pieza que ya existe, usá la skill `zuco-refinar`.

## 0. Pre-vuelo (antes de escribir código)

1. Leé el repo: framework (Next.js App Router), cómo maneja estilos (CSS Modules, Tailwind, global), fuentes cargadas, si ya existe `globals.css` con las variables de abajo. Respetá lo que haya; si no hay nada, usá CSS Modules + variables CSS en `globals.css` y `next/font/google`.
2. Decí en una línea cuál es el trabajo del visitante en esta página (comprar, encargar, ver un drop, seguir un pedido). La estructura sale de eso y la página termina en esa acción.
3. **Los assets de marca ya existen: leé `apps/tienda/marca/LEEME.md`.** Logo, Zúko (stickers y animados por pose, con `poseSegun` para elegir la pose por significado), recursos del castor, patrones, vistas de las figuras 3D y la órbita en video. Se importan de `@/marca`; no se copian, no se redibujan y no se inventan otros. Ojo con lo marcado ahí: **Zúko asomado está roto** (no se usa hasta rehacerlo; `guardia` lo bloquea), los íconos de interfaz están en prueba y `parado` no tiene rol.
4. Pedí material real si falta: fotos de producto, precios, reseñas. Nunca inventes datos, reseñas, cantidades ni precios: si no los tenés, preguntá o dejá el texto marcado `TODO(dato)` en el código, no en pantalla.

## 1. Bases fijas

### Paleta (PetZen) — no agregar colores

```css
:root{
  --naranja:#EC802B;        /* principal, botones, fondos de hero */
  --naranja-sombra:#B8571A; /* sombras, acentos sobre naranja */
  --amarillo:#EDC55B;       /* fondos de apoyo, cintas, etiquetas */
  --teal:#66BCB4;           /* segundo color de sección, A pedido */
  --teal-claro:#8FD0CA;     /* solo en patrón de ondas */
  --teal-oscuro:#173B37;    /* texto sobre teal, fondos nocturnos */
  --marron-claro:#E8CCAD;   /* fondos suaves, anillos */
  --tinta:#5A2E0E;          /* TODO el texto, contornos */
  --crema:#FBF3E8;          /* fondo general */
  --blanco:#FFFAF2;         /* cards, franjas de precio */
  --rebote:cubic-bezier(.3,1.4,.5,1);
}
```
Nada de negro puro ni gris neutro: el texto es `--tinta`.

### Tipografía
- Títulos: **Bagel Fat One** (en prueba; centralizalo en una variable `--font-titulo` para poder cambiarlo).
- Texto: **Inter**. Precios en Inter 700.
- **Modak** solo para el logo: ZUKO sin tilde, con una mordida en la O. Nunca en títulos.
- Nombre en polaroid: Fredoka 600 (única excepción aprobada).

### Stack de movimiento
GSAP + `@gsap/react` (`useGSAP`) + ScrollTrigger + SplitText, Lenis para el scroll. Hovers en CSS puro. Sitio solo en español (rioplatense: "pasá", "mandanos").

### Recursos del castor: cada uno significa algo
- **Zúko** = la voz. Saluda → bienvenida. Contento → recomienda. Se ríe → festeja (compra hecha). Sentado → espera / estado vacío.
- **Zúko asomado** = algo termina (footer, fin de sección, vacío). ⚠️ Hoy el PNG está roto (le falta el color a una patita): no se usa hasta rehacerlo, y mientras tanto se pregunta qué va.
- **Huella** = avanzar (progreso, pasos, envío).
- **Dientes** = sorpresa (caja sorpresa, la secreta).
- **Cola** = deslizá (filas horizontales).
- **Mordida** = comprar. Vive SOLO en el botón de agregar (no en cards, no en bordes).
- Máximo **un recurso grande y uno mediano por sección**, siempre anclados a algo (un borde, una card, un título). Nunca "de adorno".
- Nunca huecos tipo "[FOTO]": siempre el Zúko real (stickers por pose o renders del pipeline sdf3d, los dos en `@/marca`).

### Movimiento
- Todo interactivo: transición de entrada al hover **+ un loop infinito mientras el mouse sigue encima**, que se corta al salir.
- Asomes y saltos con `var(--rebote)`. Nada lineal salvo patrones y el sello.
- `@media (prefers-reduced-motion: reduce)` → todo quieto (animaciones y ScrollTrigger apagados).

## 2. Piezas aprobadas (recetas)

### Letras con veta (títulos)
`background-clip:text` SIEMPRE después del `background` (si va antes, el shorthand lo resetea y sale un bloque lleno).
```css
.veta-oscura{font-family:var(--font-titulo);line-height:.85;color:transparent;
  background:repeating-radial-gradient(ellipse 150% 28% at 60% 140%,#5A2E0E 0 8px,#7A4219 8px 11px,#4A250B 11px 18px,#7A4219 18px 20px);
  -webkit-background-clip:text;background-clip:text}
.veta-anillos{/* misma base */
  background:repeating-radial-gradient(circle at 30% 75%,#E8CCAD 0 10px,#B8571A 10px 12px,#F4E2CC 12px 20px,#B8571A 20px 21px);
  -webkit-background-clip:text;background-clip:text}
```
- Veta oscura: títulos grandes sobre naranja (cabeceras).
- Anillos: una palabra corta y grande (HOLA, NUEVO) sobre teal o crema.

### Sello que gira (máx. 1 por página, solo lanzamiento o caja sorpresa)
SVG ~500 px con `textPath` en círculo, detrás del producto y medio fuera del cuadro, rota 360° en 20 s lineal infinito. Texto tipo "HECHO EN CÓRDOBA · IMPRESO CAPA POR CAPA · ZUKO ·" en Bagel, `fill: var(--teal-oscuro)`.

### Pantalla partida (TIENDA / A PEDIDO)
Fondo `linear-gradient(90deg,#EC802B 50%,#66BCB4 50%)`. TIENDA arriba-izquierda en blanco cálido, A PEDIDO abajo-derecha en teal oscuro, ambos Bagel. Zúko saluda centrado sobre el corte, más grande que los títulos. En celular el corte es horizontal (tienda arriba).

### Cards (fondo de figura = color de la pose, texto tinta, precio Inter 700, cada una con su loop de hover)
- **Polaroid** ("Zúkos en casa", fotos de clientes): marco blanco cálido, padding `10px 10px 44px`, sombra `0 12px 20px rgba(90,46,14,.2)`, cinta `rgba(237,197,91,.75)` arriba girada -6°, inclinaciones distintas (-5°, 2°, 6°). Hover: se hamaca colgada (`transform-origin:50% 0`, rotate -6°↔6°, 1,3 s).
- **Etiqueta con hilo** (regalos, fechas): `clip-path:polygon(25% 0,75% 0,100% 14%,100% 100%,0 100%,0 14%)`, agujero crema 16 px, hilo SVG marrón curvo. Figura + nombre en Bagel + precio. Hover: hamaca.
- **Ticket de drop** (lanzamientos con fecha y cupo): muescas con `mask: radial-gradient(circle 14px at 0 62%,#0000 96%,#000) left/51% 100% no-repeat, radial-gradient(circle 14px at 100% 62%,#0000 96%,#000) right/51% 100% no-repeat`; troquel `3px dashed rgba(90,46,14,.35)` a la altura de las muescas; cabecera "DROP · VIE 19 · 20H" 10 px 800 con tracking; abajo "Nº 012 de 150 · $14.900". Hover: jiggle ±2,5° 0,6 s.
- **Reseña con foto**: blanca, radio 26 px, grilla `150px 1fr`; foto sobre teal con piso naranja sombra; 5 huellas naranjas en vez de estrellas; cita corta + "@usuario · ciudad". Solo reseñas reales.
- **Ítem de carrito**: fila blanca radio 20 px, grilla `80px 1fr auto`, miniatura radio 14 px sobre color de pose SIN mordida, nombre Bagel, detalle Inter, cantidad en pill, total Bagel 22 px.
- **Pedido a medida** (plano): teal con cuadrícula `linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px)` + la misma a 90°, `22px 22px`; contorno de figura punteado blanco `stroke-dasharray:8 6` + cota amarilla; "Tu mascota en 3D" / "Mandanos 3 fotos y te pasamos un boceto en 48 h" / botón naranja "Pedir boceto".

### Patrones (solo fondos de baja jerarquía, NUNCA detrás de un producto)
SVG `<pattern patternUnits="userSpaceOnUse">` cubriendo el fondo; animados con `animateTransform` sobre `patternTransform` moviendo exactamente una baldosa por ciclo. Siempre lentos, un solo sentido, quietos con reduced-motion. Los cuatro ya están hechos en `@/marca` (`patrones`: quieto, animado y baldosa): no se rehacen. Huellas, colas tejidas y ondas animan con SMIL y **no** se frenan solos con reduced-motion: ahí va el quieto.

| Patrón | Baldosa | Colores | Animación | Dónde |
|---|---|---|---|---|
| Huellas | 130 px, par a 45° (una al 55%) | naranja sombra / naranja | diagonal, 1 baldosa cada 6 s | envíos, progreso |
| Colas tejidas | 120 px, 4 colas 0/90/90/180° | marrón + naranja sombra / marrón claro | diagonal, cada 10 s | bolsa, packaging |
| Monograma Z | 90 px, Z de Modak 56 px alternada, SIN mordida | naranja + naranja sombra / marrón | respira 1→1,18 en 4 s | espera, papel de seda |
| Ondas en el dique | 160 px, anillos en esquinas y centro | marrón claro + #8FD0CA / teal | anillo 0→80 px y fade en 3 s, desfase 0,75 s | espera, secciones tranquilas |

### Movimientos aprobados
- **Botón mordida** (agregar al carrito): al hover pierde dos mordiscos arriba-derecha y los recupera, en loop; círculos del color del fondo `scale(0→1)`, el segundo +0,12 s.
```css
.btn-mordida{position:relative;overflow:hidden}
.btn-mordida span{position:absolute;border-radius:50%;background:var(--crema);transform:scale(0)}
.btn-mordida:hover span{animation:morder 3.2s ease-in-out infinite}
.btn-mordida span:nth-child(2){animation-delay:.12s}
@keyframes morder{0%,15%{transform:scale(0)}25%,85%{transform:scale(1)}100%{transform:scale(0)}}
```
- **Zúko asoma** detrás de un borde: `animation:asoma 3.6s var(--rebote) infinite` con `0%,10%,90%,100%{translateY(105%)} 30%,70%{translateY(0)}` y `overflow:hidden` en el contenedor.
- **Título con rebote** (solo títulos cortos tipo "¡NUEVO!"): SplitText por letras, suben 34 px y giran -6°, stagger 0,08 s; una vez al entrar (ScrollTrigger) y en loop solo con hover.
- **Card que se voltea** (celular): tap → rotateY 180°, `perspective:900px`, `backface-visibility:hidden` en ambas caras. Frente: figura sobre color de pose. Dorso blanco: nombre, tamaño, precio, Agregar.
- **Órbita de cámara** (inicio y ficha): `<video autoplay muted loop playsinline preload="none" poster>` con las rutas de `orbita` (`@/marca`): MP4 de 320 px (88 KB, el de por defecto, anda en iPhone) o WebM con alfa; sombra de contacto en el piso. Con reduced-motion, sin autoplay.
- **Mandanos tu dibujo** (sección A pedido): dibujo a mano en hoja rayada ("mi castor :)") → flecha punteada animada (`stroke-dashoffset`) → figura 3D flotando suave.

## 3. Lista negra (no proponer nunca)

**Descartado por Agus:**
- Neobrutalismo (bordes gruesos + sombra dura).
- Zúko detrás de las letras, recorte extremo, una palabra por pantalla, texto mordido, títulos que se derriten.
- Veta naranja sobre crema, precios con veta, veta con mordida, veta de otros colores, veta que se mueve, tallado en tabla.
- Toda textura/materia: líneas de impresión, riso, cartón, plancha de stickers, plastilina, noche fluorescente.
- Borde mordido gigante, cuadrícula rota, mucho color con poco producto, patrón de Zúkos, sección de un solo color total.
- Cards: sticker troquelado, card con mordida, caja de cartón, sobre rodaja, carta coleccionable, ventana en arco, cabecera con veta, colección apilada, card de caja sorpresa, cards de info, ítem de carrito con mordida.
- Patrones: dientes, rodajas, anillos, escamas, virutas, veta continua, mezcla de recursos, caras de Zúko, monograma con mordida; animados: veta que fluye, escamas que suben, lluvia de recursos, filas en contramano.
- Animaciones: caja que tiembla, lluvia de virutas, transición de página con troncos.
- El tronco como recurso visual (anillos de fondo, menú pila de troncos, rodajas etiqueta, footer dique).
- Celular: hero a sangre, barra mordida, historias a pantalla completa, mazo de cartas, carrito que sube como caja.
- 2D→3D: lado a lado, cortina, impresión en vivo, dale vuelta, cinco etapas, malla que se llena, cae y rebota, zoom a la cara, sale del papel.
- Flores, hojas u ornamentos genéricos: los adornos son SOLO recursos del castor.
- 3D pesado en tiempo real (WebGL/Three.js): el 3D va como video.

**Vicios de IA:**
- Etiquetita "eyebrow" arriba de cada título; labels en mayúscula con tracking por todos lados (solo se permite en el ticket de drop).
- Una sola palabra de color en el titular.
- Hero que no entra en la primera pantalla.
- Newsletter al final de todas las páginas.
- Formulario que dice "¡Gracias!" sin enviar nada.
- Grilla de 3 features con ícono + título + texto genérico.
- Degradados violeta/azul, glassmorphism, sombras grises difusas.
- Datos, reseñas, stock o "+1000 clientes" inventados.

La maqueta v2 del canvas usa piezas descartadas (card con mordida, footer dique, caja que tiembla, virutas): tomala como referencia de ESTRUCTURA, nunca de estética.

## 4. Proceso

1. **Pre-vuelo** (sección 0). Escribí en el primer comentario del CSS/archivo principal: trabajo del visitante, secciones elegidas, qué recurso del castor va en cada una y por qué.
2. **Hero primero y a solas.** El hero de la home lo diseña Agus: si no te lo pasó, usá la pantalla partida como hero provisorio y avisalo. En otras páginas, armá la primera pantalla sola, revisala (entra en 100vh en 375 y 1440 px, tiene la acción principal visible) y recién después seguí.
3. **Secciones.** Cada sección: un color de fondo plano de la paleta, un título (veta si va sobre naranja), contenido con piezas aprobadas, ≤1 recurso grande + ≤1 mediano anclados. Filas horizontales llevan la cola.
4. **Movimiento.** Hover con entrada + loop en todo lo interactivo; ScrollTrigger solo para entradas puntuales; Lenis global; reduced-motion apaga todo.
5. **Cierre.** La página termina en la acción del visitante. El footer lleva a Zúko asomado (⚠️ roto hoy: preguntá antes de armar el footer).
6. **Chequeo en navegador.** Si podés correr el proyecto, miralo en 375, 414, 768, 1024, 1280, 1440 y 1920 px: nada se desborda, el hero entra, textos legibles, contraste AA (ojo con blanco sobre amarillo o teal).
7. **Revisión en frío.** Lanzá un subagente sin el contexto de la construcción, pasale esta skill y el código, y pedile que marque cada violación de: paleta, recursos (cantidad y significado), loop de hover, reduced-motion, patrones detrás de productos, lista negra, datos inventados. Corregí todo lo que marque antes de entregar.

## 5. Pendiente (no decidir por tu cuenta)
- Hero de la home: lo diseña Agus.
- Bagel Fat One todavía en prueba.
- Sin decidir: íconos y detalles, foto de producto, hover de producto, patrones en uso. Si hacen falta, proponé 2 opciones dentro de las bases y preguntá.
