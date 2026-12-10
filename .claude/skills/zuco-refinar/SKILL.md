---
name: zuco-refinar
description: Pulir, auditar o corregir componentes y secciones ya hechos de la web de Zuco: movimiento con GSAP, hovers con loop, fidelidad a la paleta y reglas del castor. Usar cuando Agus pide pulir, auditar, animar o revisar un componente o una sección que ya existe.
---

# Zuco · refinamiento

Antes de empezar, leé [excepciones](../zuco-excepciones.md).

Skill para pulir lo que ya existe en la web de Zuco (Next.js): un componente, una sección, una página. No rediseña ni cambia la estructura; afina el detalle hasta que se sienta Zuco. Para armar páginas o secciones nuevas desde cero usá `zuco-paginas`.

La estética está decidida. No propongas estilos nuevos: si algo no encaja en las reglas de abajo, preguntá.

## Modos

- **auditar**: solo reportar. Lista de problemas por gravedad (Piso / Marca / Terminación), con archivo:línea y el arreglo propuesto. No toques código.
- **pulir** (por defecto): auditar y arreglar en pasadas, de a una categoría, mostrando el diff de cada una.
- **animar**: sumar o corregir el movimiento de una pieza con las recetas de abajo.

## Referencia rápida de marca

```css
:root{
  --naranja:#EC802B; --naranja-sombra:#B8571A; --amarillo:#EDC55B;
  --teal:#66BCB4; --teal-claro:#8FD0CA; --teal-oscuro:#173B37;
  --marron-claro:#E8CCAD; --tinta:#5A2E0E; --crema:#FBF3E8; --blanco:#FFFAF2;
  --rebote:cubic-bezier(.3,1.4,.5,1);
}
```
- Títulos Bagel Fat One (vía `--font-titulo`, está en prueba), texto Inter, precios Inter 700, Modak solo logo (ZUKO con mordida en la O). Nombre en polaroid: Fredoka 600.
- Texto siempre `--tinta` (o teal oscuro sobre teal, blanco cálido sobre naranja). Nada de negro, gris neutro ni colores fuera de la paleta.
- Recursos del castor con significado: Zúko = voz (saluda bienvenida, contento recomienda, se ríe festeja, sentado espera/vacío); asomado = algo termina; huella = avanzar; dientes = sorpresa; cola = deslizá; mordida = comprar, SOLO en el botón de agregar. Máx. 1 grande + 1 mediano por sección, anclados.
- Patrones solo en fondos de baja jerarquía, nunca detrás de un producto.
- `background-clip:text` siempre DESPUÉS de `background` en las letras con veta.
- **Los assets salen de `@/marca`** (`apps/tienda/marca/LEEME.md`): logo, Zúko por pose, recursos, patrones, figuras y video. Un asset copiado a mano, redibujado o elegido fuera de `poseSegun` se marca en la pasada de Marca. Zúko asomado está roto (`asomadoRoto`, bloqueado por `guardia`); los íconos de interfaz están en prueba.

## Pasadas (en este orden)

### 1. Piso (no se entrega si falla)
- Contraste AA en todo texto (ojo blanco sobre amarillo/teal; usar tinta o teal oscuro).
- Foco visible con teclado en todo lo interactivo (`:focus-visible` con anillo `--tinta` o `--teal-oscuro`, 3 px, offset 3 px). Todo lo que tiene `:hover` también reacciona a `:focus-visible`.
- `prefers-reduced-motion: reduce` deja TODO quieto: keyframes, `animateTransform` de patrones (pausar con JS o no renderizarlos; de `@/marca`, huellas, colas tejidas y ondas no se frenan solos: va su versión `quieto`), ScrollTrigger, Lenis (desactivar smooth), videos sin autoplay. Los Zúko animados de `@/marca` sí se frenan solos.
- Nada desborda en 375 px; objetivos táctiles ≥ 44 px.
- Imágenes con `alt` real; decorativos (huellas, patrones, sello) con `aria-hidden="true"`.
- Sin datos inventados (reseñas, stock, cantidades).

### 2. Marca
- Colores: reemplazar todo hex suelto por las variables; marcar cualquier color fuera de la paleta.
- Tipografía: Bagel solo en títulos/nombres/totales, nunca en párrafos; Modak solo logo.
- Recursos: contar por sección (≤1 grande + ≤1 mediano), chequear que cada uno esté donde aplica su significado y anclado. Sacar los que estén "de adorno".
- Mordida: si aparece fuera del botón de agregar (cards, bordes, miniaturas del carrito, monograma), sacarla.
- Lista negra: neobrutalismo (borde grueso + sombra dura), tronco como recurso visual (footer dique, rodajas), caja que tiembla, virutas, carta coleccionable, ventana en arco, veta naranja/que se mueve/en precios, texturas (riso, cartón, plastilina, líneas de impresión), adornos genéricos (flores, hojas), eyebrow labels sobre cada título, una palabra de color en el titular, glassmorphism, degradados violeta, sombras grises. Si encontrás algo de esto, reemplazalo por la pieza aprobada equivalente o sacalo.

### 3. Terminación
- Sombras cálidas: `rgba(90,46,14,.2)`, nunca gris.
- Radios coherentes: cards 26 px, filas de carrito 20 px, miniaturas 14 px, pills 999px.
- Inclinaciones leves y distintas entre hermanas (-5°, 2°, 6°), nunca todas iguales.
- Títulos de veta: `line-height:.85`, sin cortar descendentes.
- Precios en Inter 700 con `font-variant-numeric: tabular-nums`; formato "$14.900".
- Microcopia en rioplatense y corta ("Pedir boceto", "Agregar", "Pasá el mouse para ver otra pose").

### 4. Movimiento
Regla madre: todo elemento interactivo tiene **una entrada al hover + un loop infinito mientras sigue encima**, que se corta al salir (en CSS: la animación va en `:hover`, así se corta sola). Asomes y saltos con `var(--rebote)`; nada lineal salvo patrones y sello.

Recetas aprobadas:
- **Hamaca** (polaroid, etiqueta): `transform-origin:50% 0; animation:hamaca 1.3s ease-in-out infinite` con rotate -6°↔6°.
- **Jiggle** (ticket de drop): ±2,5°, 0,6 s.
- **Botón mordida**: dos círculos del color del fondo arriba-derecha, `scale(0→1)` con keyframes `0%,15%{0} 25%,85%{1} 100%{0}`, 3,2 s, el segundo +0,12 s.
- **Asoma**: `translateY(105%)→0`, 3,6 s, `var(--rebote)`, contenedor con `overflow:hidden`.
- **Título con rebote**: SplitText por letras, `y:-34, rotation:-6, stagger:.08, ease:"back.out(3)"`, `yoyo` con `repeat:1`; una vez con ScrollTrigger (`start:"top 80%"`, `once:true`) y en loop solo con hover. Solo títulos cortos.
- **Card que se voltea** (celular): rotateY 180°, `perspective:900px`, `backface-visibility:hidden`, transición 0,6 s `var(--rebote)`.
- **Patrones**: `animateTransform` sobre `patternTransform` moviendo exactamente una baldosa por ciclo (si no, salta). Lentos, un sentido.
- **Sello**: rotate 360° en 20 s lineal infinito, máx. 1 por página.
- **Órbita de cámara**: `<video autoplay muted loop playsinline preload="none" poster>`.

#### GSAP en Next.js
- Componentes con GSAP son `"use client"`. Usar `useGSAP(() => {...}, { scope: ref })` de `@gsap/react` (limpia solo al desmontar). Registrar plugins una vez: `gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)`.
- Respetar reduced-motion con `gsap.matchMedia()`: `mm.add("(prefers-reduced-motion: no-preference)", () => {...})`.
- Animar solo `transform` y `opacity` (nada de `top/left/width`). `will-change` solo durante la animación.
- Lenis: una instancia global en un provider client; conectarla a ScrollTrigger (`lenis.on("scroll", ScrollTrigger.update)` y `gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`).
- Hovers simples quedan en CSS; GSAP solo para scroll, SplitText y secuencias.
- SplitText: revertir en cleanup (`split.revert()`), y esperar `document.fonts.ready` antes de partir para no cortar mal Bagel.

## Cierre

1. Si podés correr el proyecto, mirá la pieza en 375, 768 y 1440 px, con y sin reduced-motion, y pasando el mouse y el teclado.
2. Revisión en frío: subagente sin el contexto del trabajo, con esta skill y el diff, que marque cualquier violación de las pasadas 1 a 4. Corregí lo que marque.
3. Reportá en pocas líneas: qué cambiaste por pasada y qué quedó sin resolver (con la razón).

Pendiente, no decidir por tu cuenta: hero de la home (lo diseña Agus), Bagel en prueba, íconos/foto de producto/hover de producto/patrones en uso sin elegir.
