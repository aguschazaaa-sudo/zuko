# Zuco — estado actual

> **Este archivo es un dashboard, no un log.** Tope: **5 entradas**. La sexta se
> mueve a [`changelog/_log.md`](changelog/_log.md). Un dashboard que no entra en
> una pantalla dejó de ser un dashboard, y éste se lee en cada sesión.
>
> **Documenta la INTENCIÓN.** Lo que el código hace de verdad se calcula (en
> `_verdad.md`, que entra con CI). Ningún número que se pueda calcular se
> escribe acá.

---

## Dónde está el proyecto

**2026-12-09 · Hay esqueleto, sin compilar y sin desplegar.** Están `apps/tienda`
(Next.js), `apps/gestion` (Flutter web), `functions/` y los archivos de Firebase
de la raíz ([ADR 008](architecture/decisions/008-esqueleto.md)). **Nada se
compila, se testea ni se lintea en esta máquina** (decisión de Agus): todo eso
vive en CI, que el 2026-12-09 compiló y testeó las tres apps con los cuatro
jobs en `success` (corrida `48403584129`, después de migrar la gestión a
`material_ui`; [ADR 008](architecture/decisions/008-esqueleto.md)). No hay
proyecto de Firebase, así que no hay nada para desplegar. Desde el mismo día, la
tienda también tiene los assets de marca (logo, Zúko, patrones, favicons), con el
build en verde en CI (corrida `48440344919`) y sin mirar renderizada la página de
Next ([ADR 010](architecture/decisions/010-assets-de-marca.md)).

Zuco (o Zuco 3D) es una tienda propia de figuras impresas en 3D, con diseño a
pedido. Las decisiones que tomó Agus están en los ADR, desde el
[001](architecture/decisions/001-forma-del-monorepo.md) hasta el
[010](architecture/decisions/010-assets-de-marca.md); el lenguaje del negocio, en
el [glosario](domain/glossary.md); los carriles de trabajo, en
[workflows](workflows.md). El contexto de negocio está en `docs/privado/` (no
versionado): **sólo su parte 1 es un hecho**, y lo que falta se escribe
`TODO(dato)`.

## Pendientes con disparador

### Del proyecto

| Desde | Qué falta | Se destraba cuando |
|---|---|---|
| 2026-12-09 | **Lo aplica Agus** (el sistema no deja que una sesión edite `.claude/`): la skill `post-task-doc` todavía dice "lo pesado se mide antes de correrlo acá", y desde el [ADR 008](architecture/decisions/008-esqueleto.md) no se corre. (Los `deny`, "Esta máquina" de `CLAUDE.md` y `apps/tienda/CLAUDE.md` con `@AGENTS.md` los aplicó Agus el 2026-12-09. En vivo, `npm run build` y `cd … && timeout 5 npx tsc` quedaron rechazados, y `npm --version` anduvo. Sin verificar que una sesión que trabaje en `apps/tienda` cargue el `@AGENTS.md`) | Agus edita la skill |
| 2026-12-09 | **Propuesta: freno al hilo que escribe solo** ([ADR 009](architecture/decisions/009-freno-al-hilo-que-escribe-solo.md)): hook `orquestador` (bloquea el tercer archivo de código del hilo principal), skill `contrato` (el molde del prompt de subagente, con "una sola espera" y "no compilar") y una línea en `CLAUDE.md`. Sale de la sesión del esqueleto, donde el hilo escribió 8 archivos solo | Agus aprueba; lo implementa una sesión que pueda editar `.claude/` |
| 2026-12-09 | Actualizar el Flutter local (3.41.4) a 3.47 o más: hasta entonces el editor marca errores en `apps/gestion`, porque no puede resolver `material_ui`. No afecta a nada que corra acá | Agus decide bajar el SDK nuevo (es una descarga grande) |
| 2026-12-09 | **El CD.** `firebase.json` publica `apps/gestion/build/web`, que hoy no produce nadie: el CI la compila pero no la guarda ni la despliega, y acá no se compila. Lo mismo para functions y las reglas: no hay workflow que despliegue | se crea el proyecto de Firebase: un workflow de deploy con el orden de [workflows](workflows.md) impuesto por `needs:` |
| 2026-12-09 | `apps/tienda/next.config.ts` trae `cacheComponents: true` y `partialPrefetching: true`: los activa `create-next-app` 16.5.1 con `--yes`. Nadie los eligió, y cómo cachea la tienda se decide con el número de cuota ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | la tienda escribe su primera lectura de Firestore |
| 2026-12-09 | **Las tareas 1 a 8 del [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md)** (contratos en `packages/`, emulador en CI, reglas, dominio y las functions de pedidos), en serie, un subagente por tarea. El emulador corre **en CI** (decidido en el ADR 011; cierra el pendiente de dónde corren los tests de cobros) | arranca la próxima sesión de código: empieza por la tarea 1 |
| 2026-12-09 | Lo que el [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md) dejó abierto: minutos de pre-reserva y plazo de un pedido de Mercado Pago (hasta entonces Mercado Pago queda rechazado), hasta qué estado se pide el arrepentimiento, devolución a mano o por API, descuentos y cupones — TODO(dato) | Agus lo decide; ninguno frena el backend |
| 2026-12-09 | Nombre e ID del proyecto de Firebase — TODO(dato). El ID no se cambia después ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto |
| 2026-12-09 | Verificar que App Hosting pida plan Blaze y que construya desde una rama de GitHub ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto, antes del primer deploy |
| 2026-12-09 | Plan y cuota de Firebase (Spark o Blaze), sin medir — TODO(dato) | se crea el proyecto o se pasa a Blaze |
| 2026-12-09 | Que los minutos de CI no escasean en un repo público — a verificar ([ADR 007](architecture/decisions/007-repo-publico.md)). El repo ya existe | la primera corrida del CI: se mira su uso de minutos |
| 2026-12-09 | Del kit de marca (llegó, [ADR 010](architecture/decisions/010-assets-de-marca.md)) siguen faltando dos decisiones: elegir entre las versiones artísticas del logo, y el color de impresión de la figura | Agus las decide |
| 2026-12-09 | **Zúko asomado está roto** (a una patita le falta el color): se exporta como `asomadoRoto` y la regla de guardia `asomado-roto` frena usarlo en `app/` y `components/`. Rehacerlo a partir de la imagen original (la padre), no retocando el PNG | Agus pasa el asomado rehecho: se reemplaza el PNG, se renombra a `asomado` y se borra la regla de `scripts/hooks/guardia.reglas.sh` |
| 2026-12-09 | Fotos reales de producto en lugar de las 16 vistas y la captura 3D provisorias (fondo `#FFF7EE`, fuera de la paleta). TODO(dato): no hay fotos | Se fotografían las figuras impresas (ya hay figuras para fotografiar) y Agus pasa las fotos |
| 2026-12-09 | La órbita de cámara es provisoria: la versión final se renderiza en Blender y va con **nombre nuevo** (lo de `public/` no lleva huella, y el CDN puede servir el viejo) | Agus renderiza la órbita final |
| 2026-12-10 | **Dónde va el juguete** (ex F4, en `components/juguete/`, visible sólo en `next dev` en `/exploracion/juguete`): base de un futuro footer. Propuestas: al pie de `/tienda` (cierra llevando a comprar), al final de la home cuando tenga más secciones, o en la página 404. Al ubicarlo se borra `app/exploracion/` | Agus elige el lugar |
| 2026-12-10 | **Refinar el contenido inventado del recorrido** de `/a-pedido` ([ADR 012](architecture/decisions/012-recorrido-del-taller.md), "Abierto"): ejemplos de impresos, sitios y licencias de archivos, boceto, precio y aprobación antes de imprimir, materiales, tamaño, colores, plazos, canal de respuesta y envío de encargos. Todo marcado `TODO(dato): inventado`; `grep -rn "TODO(dato): inventado" apps/tienda/components` lo lista | Agus lo revisa en la página |
| 2026-12-10 | Decisiones de marca del recorrido (ADR 012, "Abierto"): cuántos recursos del castor van en la llegada y en el cierre, si la huella va en los botones de navegar, la pose de Zúko escondido bajo la hoja, y si en el celular se muestran la hoja vieja y las migas (hoy no: esos dos juegos no existen ahí) | Agus lo decide mirándolo |
| 2026-12-10 | **Lo aplica Agus** (una sesión no edita `.claude/`): escribir en `.claude/skills/zuco-excepciones.md` las cuatro excepciones del [ADR 012](architecture/decisions/012-recorrido-del-taller.md): ScrollTrigger con pin + scrub; los rastros de uso (migas, filamento, soporte) aunque la lista negra diga "virutas"; los cortes, el grafito y la cuadrícula detrás de las figuras; las sombras teal oscuro sobre la mesa | Agus edita las excepciones |
| 2026-12-10 | **El formulario de pedido.** En `/a-pedido`, "Pedir un diseño" (en la hoja de la llegada y en el cierre del recorrido) no navega (`TODO(ruta)` en `components/taller/HojaBoceto.tsx` y `components/recorrido/estaciones/PediTuDiseno.tsx`). Es carril A: alguien va a poder mandar un encargo | arranca la tarea del formulario |
| 2026-12-10 | **La tienda es una base naranja provisoria** (`/tienda`: logo, Zúko sentado y "Estamos armando la tienda."). Agus la explora después; ahí van los productos que la home promociona (hoy, las dos polaroids de la vitrina, provisorias: TODO(dato)) | Agus arranca la exploración de la tienda |
| 2026-12-10 | A revisar en el hero: en celulares de menos de ~600 px de alto Zúko roza "Ver la tienda" (ya pasaba antes); el boceto de una perra en la hoja del taller es un ejemplo, no un dato. Lo mismo para el recorrido de `/a-pedido`: medido en celular emulado, falta un teléfono de verdad y Safari | Agus lo mira en su teléfono |
| 2026-12-09 | Mirar la página de Next con la marca renderizada (logo, Zúko sentado animado, favicons). **A medias (2026-12-10):** la portada `/` se miró en `next dev`, en un contenedor de la nube, con Chromium: se ven el logo y Zúko sentado. El mismo día, la home con el hero nuevo se miró en `next dev` en la máquina de Agus (navegador integrado). Faltan los favicons y Safari | se resuelve el pendiente de dónde se mira renderizado (fila de `playwright-cli`, abajo) o Agus la abre en su máquina |

### Piezas del sistema de IA que todavía no entraron

| Desde | Pieza | Entra cuando |
|---|---|---|
| 2026-12-09 | `revisor-de-riesgo` + Workflow D ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de checkout o de confirmación de transferencias |
| 2026-12-09 | `auditor-produccion` + `verificar_release.sh` + el orden de deploy ([workflows](workflows.md)) | el primer deploy a una URL pública |
| 2026-12-09 | `presupuesto` + el número en el ADR (hoy, TODO(dato) en [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto de Firebase o se pasa a Blaze |
| 2026-12-09 | `_verdad.md` generado. (El CI entró el 2026-12-09, sin desplegar: `probar_hooks.sh --estricto` ya está en su job `hooks`) | el primer CI corre con sus cuatro jobs en `success` (ver pendiente arriba), y se decide cómo se genera `_verdad.md` |
| 2026-12-09 | `revisor-acoplamiento` | arranca la segunda feature |
| 2026-12-09 | Regla de guardia `dominio-puro` | existen `packages/` o `lib/dominio` |
| 2026-12-09 | Regla de guardia `colores-de-tokens`. Su disparador (hay `globals.css` con tokens) **ya se cumplió**, pero choca con los hex de la receta "veta" que [`zuco-excepciones.md`](../../.claude/skills/zuco-excepciones.md) permite: es una decisión de diseño de la regla | Agus decide si la regla exime los hex de la veta o si esos colores pasan a tokens |
| 2026-12-09 | El escritor de `apps/gestion`. (Las reglas de guardia de Flutter, `ui-sin-datos-gestion` y `ui-chica`, entraron el 2026-12-09) | arranca la primera funcionalidad de la gestión |
| 2026-12-09 | `.mcp.json` de Firebase, con su plan B en CLI al lado | el MCP conecta (el 2026-12-09 dio timeout) |
| 2026-12-09 | Skills de Firebase (`npx skills add firebase/agent-skills --agent=claude-code`, sólo `firebase-firestore-standard`, `firestore-security-rules-auditor`, `firebase-app-hosting-basics`, `firebase-local-env-setup`, `firebase-hosting-basics`), con lockfile y sin commitearlas. El disparador (existe el esqueleto) **ya se cumplió**; falta instalarlas | Agus aprueba instalarlas: baja paquetes de terceros |
| 2026-12-09 | `playwright-cli` con su skill, para anchos y `prefers-reduced-motion` (el navegador integrado no emula reduced-motion). **Ya no se corre acá** (la máquina no da, [ADR 008](architecture/decisions/008-esqueleto.md)) | Agus decide dónde se mira renderizado: su máquina, o capturas como artifact del CI |
| 2026-12-09 | `next-dev-loop`, `next-performance`, Chrome DevTools MCP (con `--no-usage-statistics --no-performance-crux`). **Ya no se corre acá**: `next build` va en CI | Agus decide levantarlos en su máquina, o el CI produce las mediciones. Si ninguna, se sacan en el barrido mensual |
| 2026-12-09 | **Mercado Pago: sin MCP ni plugin.** El plugin oficial expone el token de producción al contexto. La doc se lee en markdown (URL + `.md`) | — (decisión; se reabre sólo si Agus lo pide) |
| 2026-12-09 | Hooks en PowerShell ([ADR 006](architecture/decisions/006-trabajo-con-claude.md)) | Git Bash deja de andar |
| 2026-12-09 | Agentes escritores por territorio | existe el territorio |

## Últimas entradas (máximo 5)

### `/a-pedido` es un recorrido por la mesa del taller (2026-12-10)

**Qué cambió.** `/a-pedido` dejó de ser una sola pantalla: es una mesa grande
que la cámara recorre con el scroll
([ADR 012](architecture/decisions/012-recorrido-del-taller.md), carril A). Baja
derecho como una página normal y desde la tercera estación vuela de costado.
- **Seis estaciones:** la llegada (la mesa con rastros de uso: cortes,
  grafito, migas, un soporte, filamento y un intento borrado en el boceto),
  qué se puede imprimir, ya existe o hay que diseñarlo, cómo pedir,
  aclaraciones (materiales incluidos) y el cierre con "Pedí tu diseño" y "Ver la
  tienda". El contenido que faltaba se **inventó** (Agus: "vos inventá, después
  hay espacio de refinamiento") y está marcado `TODO(dato): inventado`.
- **Pistas de scroll sin flecha:** huellas de Zúko entre estaciones, una hoja de
  la estación siguiente que asoma cortada y un tirón de la mesa si nadie
  scrollea.
- **Siete easter eggs:** la hoja que se levanta (Zúko sentado abajo), el lápiz
  que rueda, las migas que se soplan, la cinta, el boceto que se redibuja, una
  Z escondida en unos cortes y escribir "zuko".
- Motor: GSAP + ScrollTrigger, sin dependencias nuevas (`components/recorrido/`,
  con la mesa en `components/taller/`). Se borraron `HeroMesa` y las rutas de
  laboratorio donde se armó.

**Cómo se verificó (2026-12-10), en `next dev` local y el navegador integrado**
(detalle en el ADR, "Resultado del lote"):
- **Renderizado** a 1440 × 900 y 375 × 812, estación por estación, y la llegada
  desde la home con un clic de verdad (decanta al teal, un `h1`, consola
  limpia).
- **Easter eggs y teclado con clics y teclas de verdad.** Mirándolo apareció un
  error: al enfocar un juego medio fuera de pantalla, la mesa quedaba corrida
  124 px. Se arregló (`overflow: clip`) y Tab ahora lleva la cámara hasta el
  foco.
- **Cuadros por segundo:** 59,5 en la compu y 59,3 en el celular antes de los
  últimos arreglos. Después, la medición no fue concluyente: el navegador
  estaba lento en general (una página vacía también daba 21).
- `cazador-de-puertas` y una revisión en frío con las skills de Zuco: 20 puntos;
  los de piso y terminación, arreglados; los de marca, en "Abierto" del ADR.
- El commit de la tarea 1 pasó el CI (corrida `48637785013`): los cuatro jobs en
  `success`, lint y tipos sin errores, y el build listó las rutas nuevas.
  Arnés de hooks: 78 ok · 0 fallos. `verificar_marca.sh`: 0 fallos.
- **No se verificó:** un teléfono real, Safari, "reducir movimiento" en vivo,
  el build de este lote (lo hace el CI al pushear) y nada desplegado (no hay
  proyecto de Firebase).

**Qué sigue:** que Agus lo recorra y refine el contenido inventado, decida lo
de marca y escriba las cuatro excepciones (pendientes arriba).

### El hero elegido llega a la home, con el taller y la tienda (2026-12-10)

**Qué cambió.** Agus eligió una mezcla de la ronda 2: la base es E4, con el
plano punteado de E1 en lugar del dibujo que se vuelve figura, y sólo dos
polaroids en la vitrina (contento y se ríe; en el futuro, los productos que se
promocionen). Está en `app/page.tsx` (`components/inicio/`), y arregla que Zúko
tapaba la "A" de A PEDIDO. **En el celular** (sin hover) el hero se anima solo:
llama a la tienda (las patitas caminan, las figuras giran) y a pedido (caen
gotitas en el agua), alternando; se pausa al tocar, fuera de la vista y con
"reducir movimiento". **Los botones decantan**: al tocar "Pedir un diseño", la
mitad teal cubre la pantalla y se vuelve la mesa del taller (ex F2) en
`/a-pedido`, ahora sobre una plancha de corte teal con cuadrícula suave, reglas
y guías a 45°; "Ver la tienda" hace lo mismo en naranja hacia `/tienda`, una
base provisoria. El texto de la hoja del taller es "Contanos qué figura querés y
la diseñamos." (Agus). El resto de la exploración se borró, salvo el juguete
(ex F4, `components/juguete/`), que queda como base de un footer. Carril B: sin
ADR, la decisión está en el commit.

**Cómo se verificó (2026-12-10), en `next dev` local y el navegador integrado:**
- **Renderizado, con clics de verdad**, a 1440×900 y 375×812 (celular
  emulado, `hover: none`): la home, el decantado a `/a-pedido` y a `/tienda`, y
  el botón "atrás", que deja la home limpia. La primera entrada al taller tardó
  en compilar; la segunda, ~1,5 s hasta la mesa completa.
- **Celular:** un registro cada 0,7 s del estado de las puertas: tienda
  llamada con pisadas, a los 5,6 s pedido con gotas, a los 9,1 s otra vez la
  tienda. Control negativo: en 1440×900 (con mouse) ninguna puerta se llama sola.
- **La "A":** con la puerta de pedido llamada, la caja de Zúko termina en
  y=404 y el título empieza en y=445 (a 1142×682): no se tocan.
- `/`, `/tienda` y `/a-pedido` dan 200; una ruta inventada, 404. Una carga
  limpia: sin errores de consola ni 404 de red, sin desborde horizontal, un
  solo `h1` (el segundo que aparece tras navegar es la home que Next guarda
  oculta para el "atrás").
- La luz del taller sigue al mouse (`--mx` −0,75 y `--my` 0,89 con el puntero
  abajo a la izquierda) después de sacarle el scroll de F1.
- Imports: 0 rotos en `app/` y `components/` (con control negativo). Arnés de
  hooks: 78 ok · 0 fallos. `verificar_marca.sh`: 0 fallos.
- `cazador-de-puertas`: todo archivo nuevo tiene quien lo abra; el juguete,
  sólo por `/exploracion/juguete` (404 en producción). La única acción sin
  destino es la pastilla del formulario (pendiente, arriba).
- **No se verificó:** el decantado a mitad de camino (las capturas llegan
  tarde: se ve el color entero y después la mesa), un teléfono real, Safari,
  "reducir movimiento" en vivo, el build (lo hace el CI) y nada desplegado (no
  hay proyecto de Firebase).

**Qué sigue:** el formulario de pedido (carril A), explorar la tienda y ubicar
el juguete.

### Exploración del hero de la home: 8 propuestas (2026-12-10)

**Qué cambió.** Agus pidió explorar el hero con las dos skills de diseño, cada
una en su agente: una versión base y tres ramas por skill. Están en
`/exploracion/hero` (un índice con las 8 en miniatura), con P0 a P3 de
`zuco-paginas` (la pantalla partida y sus ramas) y R0 a R3 de `zuco-refinar`
("del dibujo a la figura": Zúko dibujado junto a la órbita 3D). Todo lo que
está bajo `/exploracion` da 404 en producción y lleva `noindex`. Carril B: sin
ADR, la decisión está en los commits. La home (`app/page.tsx`) no cambió.

**Cómo se verificó (2026-12-10):**
- **Renderizado de verdad, por primera vez:** `next dev` corrió en un contenedor
  de la nube (`npm ci` tardó segundos, no los 720 s de la máquina de Agus).
  Cada hero se capturó con Chromium a 1440 y 375 px, a 0,4, 1,5 y 4 s, con
  reducir movimiento y con el mouse sobre el botón: sin errores de consola ni
  desborde horizontal.
- El índice y `/` dan 200; una ruta inventada bajo `/exploracion/hero` da 404.
- Arnés de hooks: 78 ok · 0 fallos. `verificar_marca.sh`: 0 fallos. Ningún uso
  de `asomadoRoto`, `interfazEnPrueba` ni `parado`, y ningún precio, plazo ni
  ciudad en pantalla.
- **Revisión en frío** (un agente que no escribió ninguno, sobre el código y las
  capturas). Agus eligió con eso: ver la entrada de arriba.
- **No se verificó:** el 404 en un build de producción (lo cubre el CI), Safari
  y el MP4 de la órbita (Chromium de Playwright usa el WebM), los anchos
  intermedios y nada desplegado (no hay proyecto de Firebase).

**Qué sigue:** que Agus elija; corregir lo elegido y llevarlo a la home.

### Las reglas del negocio y el modelo de pedidos (2026-12-09)

**Qué cambió.** Antes de escribir código, Agus contestó dos rondas de preguntas
sobre el negocio (quedaron en `docs/privado/`, parte 1) y aprobó el
[ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md): productos
con variantes, stock chico que se reserva y se libera, los estados del pedido,
el seguimiento sin cuenta con el botón de arrepentimiento, el cotizador de envío
intercambiable y los admins habilitados a mano. Trae la lista de tareas 0 a 8
del backend. La tarea 0 se hizo acá: enmiendas al
[ADR 004](architecture/decisions/004-contrato-de-cobros.md) (quién confirma
transferencias, el stock sí se descuenta), al [glosario](domain/glossary.md)
(variante, stock, reserva, arrepentimiento, seguimiento) y al carril D de
[workflows](workflows.md). Con esto, `packages/` cumplió su disparador: entra en
la tarea 1.

**Cómo se verificó (2026-12-09):**
- Un verificador sin permisos de escritura revisó el borrador contra los ADR
  001, 002 y 004, el glosario y el carril D: 12 hallazgos (5 graves), todos
  incorporados. La segunda versión, con las respuestas nuevas de Agus, **no**
  pasó por otro verificador: la revisa `revisor-de-riesgo` al cerrar el lote de
  tareas.
- `auditar_arranque.sh`: 153 referencias revisadas · 0 fallos · 0 avisos.
- Un grep sobre el vault: ningún documento dice ya "no se sabe si hay stock" ni
  deja abierto quién confirma una transferencia.
- Tripwire del carril E: no devolvió nada (no se empaqueta). Control positivo:
  una ruta de `apps/tienda/` sí sale. `docs/privado/` no aparece en git.
- **No hay nada desplegable:** es documentación (carril E).

**Qué sigue:** la tarea 1 del ADR 011, en una sesión de código.

### Los assets de marca entran a la tienda (2026-12-09)

**Qué cambió.** Agus pasó el kit de marca (un zip de 207 MB) y lo que va a la web
entró a `apps/tienda`: los assets como imports estáticos con un índice tipado
(`@/marca`) y su guía, [`LEEME.md`](../../apps/tienda/marca/LEEME.md); la órbita
de cámara en `public/`; los favicons; y la página provisoria, que ahora muestra
el logo horizontal y a Zúko sentado animado en vez del texto "Zuco". Los modelos
3D y otros archivos pesados quedaron afuera: se explica en el
[ADR 010](architecture/decisions/010-assets-de-marca.md), con lo descartado. Las
vistas 3D son 16 recortes provisorios (no se abrió ningún modelo). **Zúko asomado
está roto** y una regla de guardia nueva, `asomado-roto`, impide usarlo. Se sumó
`scripts/verificar_marca.sh`, que revisa que el índice y los archivos coincidan,
y corre en el CI (job `hooks`). Las skills `zuco-paginas` y `zuco-refinar` y
`CLAUDE.md` ya mandan a importar de `@/marca`.

**Cómo se verificó (2026-12-09):**
- `bash scripts/verificar_marca.sh`: 0 fallos. Control negativo, en una copia: un
  import mal escrito, un video borrado y un asset sin nombrar, los tres
  detectados. Además encontró un favicon copiado dos veces.
- Arnés de hooks (`--estricto`, como en CI): 0 fallos y 0 avisos, con los cuatro
  controles nuevos de `asomado-roto` (dos bloquean, dos pasan) en ok.
- Los 16 recortes: ninguno toca el borde, revisado por píxeles y con una hoja de
  contacto.
- La paleta del kit y los tokens de `globals.css`: los 10 hex iguales (con un hex
  cambiado a propósito, el `diff` lo marca).
- **Renderizado, en una réplica:** un HTML suelto con los mismos archivos y el
  mismo CSS, en el navegador integrado. Se ven el logo, Zúko sentado, stickers,
  animados y vistas sobre fondos de la paleta, y el patrón de huellas. El
  sentado tiene 14 animaciones corriendo; el logo, que es quieto, 0.
- `cazador-de-puertas`: la única puerta de `@/marca` es la página provisoria
  (`logo`, `animados`, `poseSegun`); el resto es catálogo sin consumidor, como se
  esperaba. `asomadoRoto` no se usa en ningún lado.
- **CI, después del push** (corrida `48440344919`, commit `48900a7`): los
  cuatro jobs en `success`, ninguno salteado. En el log: `verificar_marca` con 0
  fallos; `next build` dice "Compiled successfully" y genera `/`, `/icon.svg` y
  `/apple-icon.png` (la tabla de Next no lista `/favicon.ico`: lo filtra
  `next/dist/build/utils.js`). Los 6 avisos del auditor en CI son los de siempre:
  `docs/privado/` no viaja al checkout.
- **No se verificó:** la página de Next renderizada, reducir movimiento en vivo
  (el navegador integrado no lo emula), ni el deploy (no hay proyecto de
  Firebase).

**Qué sigue:** los pendientes de marca de arriba (el asomado, las fotos, la
órbita final) y mirar la página renderizada.

Más viejas: [`changelog/_log.md`](changelog/_log.md).
