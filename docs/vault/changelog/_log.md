# Changelog del estado — Zuco

> Lo que sale de [`_index.md`](../_index.md) por el tope de 5 entradas, y los
> hitos del vault. **Append-only:** se agrega al final, y lo escrito no se edita
> ni se borra. Si algo resultó falso, se agrega una entrada nueva que lo
> corrige.

---

## 2026-12-09 — Nace el vault, en el arranque del sistema de IA

Se crea `docs/vault/` desde las plantillas del kit `arranque`, con las
decisiones que tomó Agus el 2026-12-09, una por ADR:

- [ADR 001](../architecture/decisions/001-forma-del-monorepo.md) — la forma del monorepo.
- [ADR 002](../architecture/decisions/002-firebase-backend-y-hosting.md) — Firebase de backend y de hosting.
- [ADR 003](../architecture/decisions/003-stack-de-la-tienda.md) — el stack de la tienda.
- [ADR 004](../architecture/decisions/004-contrato-de-cobros.md) — el contrato del eje de riesgo: los cobros.
- [ADR 005](../architecture/decisions/005-solo-espanol-rioplatense.md) — sólo español rioplatense.
- [ADR 006](../architecture/decisions/006-trabajo-con-claude.md) — cómo trabaja Claude.
- [ADR 007](../architecture/decisions/007-repo-publico.md) — el repo va a ser público.

Además: el [glosario](../domain/glossary.md), los [workflows](../workflows.md)
adaptados a Zuco, el [índice](../_index.md) y
[`_pendiente_deploy.md`](../_pendiente_deploy.md), vacío.

- **Fuente del negocio:** sólo la parte 1 del contexto de negocio
  (`docs/privado/`, no versionado). Lo que falta quedó como `TODO(dato)`.
- **Salió de `_index.md`:** nada; es la primera entrada.
- **Sin commit:** el repo todavía no tiene ninguno.

## 2026-12-09 — Cierra el arranque del sistema de IA

Entraron `CLAUDE.md`, los hooks, los permisos, las skills, los agentes y
OpenSpec con freno. Verificado con el arnés (65 ok · 0 fallos), el auditor
(124 referencias · 0 fallos) y una prueba en vivo adentro de un subagente
(`guardia` y `quien-lo-abre` le hablan al modelo). Queda pendiente ver al gate
bloquear en una sesión nueva. Detalle en [`_index.md`](../_index.md).

- **Salió de `_index.md`:** nada.
- **Sin commit todavía.**

## 2026-12-09 — Entra el esqueleto del monorepo y se cierran pendientes

Esqueleto de `apps/tienda`, `apps/gestion`, `functions/` y los archivos de
Firebase, más el CI sin deploy. Decisiones y descartes en el
[ADR 008](../architecture/decisions/008-esqueleto.md); estado en
[`_index.md`](../_index.md). Esto no se compiló ni se corrió el CI.

Se cerraron estos pendientes del índice, que ya no figuran allá:

- **El esqueleto** (ADR 001): hecho.
- **`apps/gestion`**: entró con el esqueleto, por decisión de Agus, no por su
  disparador original.
- **Prueba en vivo del gate:** en una sesión nueva, un `Write` a código sin leer
  el índice quedó bloqueado; leído el índice, pasó. El archivo de prueba se
  borró.
- **`AGENTS.md` de la tienda:** está en `apps/tienda/AGENTS.md` y no hay
  `CLAUDE.md` dentro de `apps/tienda` con el que choque.
- **`user.email` del repo:** Agus eligió su email personal (no se escribe acá).
  Reemplaza el "noreply de GitHub" que figuraba como pendiente.

- **Salió de `_index.md` por el tope:** nada.
- **Sin commit todavía.**

## 2026-12-10 — Sale del índice: el arranque del sistema de IA

Entró el hero elegido a la home y esta entrada salió de `_index.md` por el
tope de 5. Va tal como estaba (sus enlaces, corregidos a esta carpeta):

**Qué cambió.** Claude quedó configurado para Zuco, sin código todavía:
`CLAUDE.md`; este vault (ADR 001 a 007, glosario, workflows); permisos en
`.claude/settings.json` (PowerShell y dos skills de diseño denegadas, secretos
sin lectura, deploy y push preguntando); 5 hooks en `scripts/hooks/`; las
skills `commit`, `post-task-doc`, `zuco-paginas` y `zuco-refinar` (con sus
[excepciones](../../../.claude/skills/zuco-excepciones.md)); los agentes
`cazador-de-puertas` (sin `Bash`) y `vault`; OpenSpec instalado con freno
(`scripts/openspec_freno.sh`: Claude no lo invoca solo). Los bugs del kit que
aparecieron se arreglaron y quedaron en `scripts/hooks/CAMBIOS-AL-KIT.md`.

**Cómo se verificó (2026-12-09):**
- Arnés de hooks: **65 ok · 0 fallos** · 4 avisos de cobertura (las carpetas de
  código todavía no existen). Mutaciones (una regla y el gate de subagentes):
  rojo; restauradas: verde.
- `auditar_arranque.sh`: **124 referencias · 0 fallos · 0 avisos**.
- Vault: enlaces, rutas, marcadores y CRLF con control negativo de 5 sembrados.
- **En vivo, adentro de un subagente:** `guardia` marcó un import de Firebase
  en un componente y el aviso de `quien-lo-abre` le llegó al modelo, literal.
- Gate con el transcript **real** de la sesión: pasa si leyó el hilo o el
  subagente; bloquea si no leyó nadie. Falta verlo bloquear en vivo (pendiente
  arriba).
- Freno de OpenSpec: sin el flag, la skill apareció como invocable por Claude
  en la sesión; con el flag, desapareció. `--check` dio 1 y 0.

**Qué sigue:** el esqueleto de `apps/tienda`, `functions/` y los archivos de
Firebase, en una sesión nueva (y ahí, la prueba del gate).

- **Salió de `_index.md` por el tope:** esta entrada ("Arranque del sistema de IA").

## 2026-12-10 — Sale del índice: el esqueleto del monorepo

Entró la tarea 1 del recorrido del taller ([ADR 012](../architecture/decisions/012-recorrido-del-taller.md))
y esta entrada salió de `_index.md` por el tope de 5. Va tal como estaba (sus
enlaces, corregidos a esta carpeta):

**Qué cambió.** Hay repo armado: `apps/tienda` (Next.js, con
`gsap` y `lenis` enganchados en `ScrollSuave` y los tokens de `zuco-paginas` en
`globals.css`; la página es provisoria: "Estamos armando la tienda."),
`apps/gestion` (Flutter web, con una pantalla de inicio: "Todavía no hay
pantallas."), `functions/` (la plantilla oficial, sin ninguna function) y en la
raíz `firebase.json` con las reglas de Firestore y Storage **cerradas del
todo**. Además, `.github/workflows/ci.yml` (no despliega) y reglas de guardia
nuevas para Flutter. Agus decidió que la gestión entra ahora y que acá no se
compila ni se testea nada: todo va en CI. Detalle y descartes en el
[ADR 008](../architecture/decisions/008-esqueleto.md).

**Cómo se verificó (2026-12-09):**
- **Gate de contexto, en vivo (sesión nueva):** un `Write` a código sin haber
  leído este índice quedó bloqueado; después de leerlo, el mismo `Write` pasó.
  Se cierra el pendiente.
- Arnés de hooks: 74 ok · 0 fallos · 5 avisos (reglas sin archivos en git,
  porque todavía no hay commit). Sin el `pasa` de la regla nueva, el arnés falla.
- `auditar_arranque.sh`: 124 revisadas · 0 fallos · 0 avisos en local; en un
  checkout simulado de CI, 0 fallos y un aviso. Una ruta inventada sigue dando
  FALLO.
- Comandos de "Cómo se verifica" de los ADR [001](../architecture/decisions/001-forma-del-monorepo.md)
  y [003](../architecture/decisions/003-stack-de-la-tienda.md): dieron bien.
- **CI, después del push:** la primera corrida falló en el análisis de la
  gestión (Flutter 3.50.2 marcó como obsoleto `material.dart`). Con la migración
  a `material_ui` y Flutter fijo, la segunda (`48403584129`) dio los cuatro
  jobs en `success`: las tres apps compilan, y el test de la gestión pasa.
- **No se verificó:** nada renderizado en un navegador, y nada desplegado (no
  hay proyecto de Firebase).

**Qué sigue:** que Agus aplique los pendientes de `deny` y `CLAUDE.md`, y el
primer push para ver el CI.

## 2026-12-11 — Sale del índice: los assets de marca entran a la tienda (2026-12-09)

**Qué cambió.** Agus pasó el kit de marca (un zip de 207 MB) y lo que va a la web
entró a `apps/tienda`: los assets como imports estáticos con un índice tipado
(`@/marca`) y su guía, [`LEEME.md`](../../../apps/tienda/marca/LEEME.md); la órbita
de cámara en `public/`; los favicons; y la página provisoria, que ahora muestra
el logo horizontal y a Zúko sentado animado en vez del texto "Zuco". Los modelos
3D y otros archivos pesados quedaron afuera: se explica en el
[ADR 010](../architecture/decisions/010-assets-de-marca.md), con lo descartado. Las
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

### Las reglas del negocio y el modelo de pedidos (2026-12-09)

*(Salió del índice el 2026-12-11, por el tope de 5.)*

**Qué cambió.** Antes de escribir código, Agus contestó dos rondas de preguntas
sobre el negocio (quedaron en `docs/privado/`, parte 1) y aprobó el
[ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md): productos
con variantes, stock chico que se reserva y se libera, los estados del pedido,
el seguimiento sin cuenta con el botón de arrepentimiento, el cotizador de envío
intercambiable y los admins habilitados a mano. Trae la lista de tareas 0 a 8
del backend. La tarea 0 se hizo acá: enmiendas al
[ADR 004](../architecture/decisions/004-contrato-de-cobros.md), al
[glosario](../domain/glossary.md) y al carril D de
[workflows](../workflows.md). Con esto, `packages/` cumplió su disparador.

**Cómo se verificó (2026-12-09):** un verificador sin permisos de escritura
revisó el borrador contra los ADR 001, 002 y 004, el glosario y el carril D (12
hallazgos, 5 graves, todos incorporados; la segunda versión no pasó por otro
verificador); `auditar_arranque.sh` con 0 fallos; el tripwire del carril E no
devolvió nada, con control positivo. Documentación: no había nada desplegable.

### Polizones que se llevó el primer deploy de la tienda (2026-12-11)

Rollout `build-2026-12-11-001` del backend `tienda` (App Hosting, `zuko-3d`,
`us-east4`), desde `cd202f0`:

```
2026-12-09 · cd2d74b · B · apps/tienda (página provisoria "Estamos armando la tienda.")
2026-12-09 · cd2d74b · B · firebase.json (lo leyó la CLI en este deploy)
2026-12-09 · (el commit que sigue a 79bfd76) · B · apps/tienda: marca/, public/marca/video/, favicons y la página provisoria con el logo y Zúko
```

Viajaron también, sin línea propia, todos los commits de la tienda hasta
`cd202f0`: el hero de la home, `/a-pedido` (ADR 012 y 013) y la base de
`/tienda`.

### Exploración del hero de la home: 8 propuestas (2026-12-10)

*(Salió del índice el 2026-12-11 por el tope de 5.)*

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

## 2026-12-11 — Sale del índice: el hero elegido llega a la home (2026-12-10)

Entró la exploración de la tienda y esta entrada salió de `_index.md` por el
tope de 5. Va tal como estaba:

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

## 2026-12-11 — La exploración de `/tienda` se vuelve decisión (ADR 016)

La entrada del índice "Tres maneras de armar `/tienda`, exploradas con un
catálogo simulado" **no salió por el tope: se reescribió** como "`/tienda` son
estantes por colección" cuando Agus eligió la T2. Lo que contaba de las tres
variantes, para que no se pierda (lo descartado y por qué está en el
[ADR 016](../architecture/decisions/016-tienda-estantes.md)):

- **T1 · Vitrina curada:** salas de color, piezas numeradas con cartela y de
  tamaños desparejos, figuras propias que dan la vuelta con el mouse. Easter
  eggs: "Apagar la luz" (linterna que sigue al puntero; Escape prende) y el
  pedestal vacío "La que sigue" con Zúko sentado.
- **T3 · Feed:** una pieza por pantalla con snap en el celular, cards de varios
  tipos (que se voltea, etiqueta con hilo, ticket), una card de pedido a medida
  hacia `/a-pedido` y barra flotante; dos columnas en zigzag en la compu. Easter
  eggs: doble toque en una foto ("¡Buen ojo!"), el final que cuenta cuántas
  piezas miraste y la secreta tocada varias veces.
- **Lo que se vio mirándolas (2026-12-11, `next dev` y navegador integrado):** en
  T3 los renders de Zúko iban con `mix-blend: multiply` y sobre teal quedaban
  oliva con la panza teal (se pasaron a blanco); en T1, el fondo cuadrado de los
  renders sobre color; el contraste del número del chip de sala en T1. Las tres
  se vieron a 375 × 812 y a 1024 × 768 (las capturas de compu salían recortadas
  por el ancho del panel: el armado de compu se verificó en parte por geometría).
- **Revisión en frío:** de las cinco decisiones de marca que marcó, dos
  sobreviven (las de T2: la caja cerrada como panel y el texto blanco sobre teal
  oscuro) y se suman otras dos sobre T2; las cuatro están en el índice y en el
  ADR 016.

- **Salió de `_index.md` por el tope:** nada; la entrada se reescribió en su lugar.

## 2026-12-11 — Sale del índice: el recorrido por la mesa del taller (2026-12-10)

*(Salió del índice el 2026-12-11 por el tope de 5, al entrar el gesto en dos
ejes y los imanes de `/a-pedido`.)*

### `/a-pedido` es un recorrido por la mesa del taller (2026-12-10)

**Qué cambió.** `/a-pedido` dejó de ser una sola pantalla: es una mesa grande
que la cámara recorre con el scroll
([ADR 012](../architecture/decisions/012-recorrido-del-taller.md), carril A). Baja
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

### `/a-pedido` se adapta a la forma de la pantalla (2026-12-11)

**Qué cambió.** Agus: el recorrido "en PC está hermoso", en el celular "se
siente como una adaptación", "no respira" y "todo el scroll se siente muy
vertical"; pidió un canvas adaptativo de verdad, también para tablets
([ADR 013](../architecture/decisions/013-recorrido-adaptativo.md), carril C y
después B).
- **El formato lo elige la forma de la pantalla**, no el ancho: compu,
  notebook y tablet acostada hacen el camino de siempre (sin cambios);
  celular y tablet parada, uno propio, con la letra que crece con el ancho.
- **Cada estación es un pedazo de mesa con varias tomas**, una idea por
  pantalla. En vertical: la fila de cosas impresas se recorre de costado, el
  camino se abre en dos hacia "Ya existe" y "Lo diseñamos", "Cómo pedir" va un
  paso por toma hacia la izquierda y en "Aclaraciones" la cámara da un cuarto
  de vuelta alrededor del plano.
- La llegada en vertical va sin la etiqueta "La tienda" (queda en el cierre).
- El celular girado ya no deja "Pedir un diseño" fuera de la vista.

**Cómo se verificó (2026-12-11), en `next dev` local y el navegador
integrado** (detalle en el ADR, "Cómo se verificó"):
- **La compu, idéntica:** cámara, títulos y hojas que asoman en las 6 paradas,
  y el largo de la página, contra una línea de base tomada antes de tocar
  nada. Control negativo: un título corrido 1 px se detecta.
- **Renderizado toma por toma** a 390 × 844, 375 × 812, 360 × 640 y 768 ×
  1024; vistazo a 1024 × 768 y 844 × 390.
- Teclado (Tab y Shift+Tab llevan la cámara a la Z y a "Ver la tienda"), 58,9
  cuadros/s en el celular emulado, `cazador-de-puertas` limpio y revisión en
  frío con las skills de Zuco (sus puntos menores, arreglados).
- Arnés de hooks sin fallos, `verificar_marca`: 0 fallos, `auditar_arranque`:
  0 fallos.
- **No se verificó:** un teléfono y una tablet de verdad, Safari, "reducir
  movimiento" en vivo, el build (lo hace el CI) y nada desplegado (no hay
  proyecto de Firebase).

**Qué sigue:** que Agus lo recorra en su teléfono y decida lo abierto del ADR
013 (pendientes arriba).

## 2026-12-11 — El proyecto de Firebase existe y la tienda está publicada

**Qué cambió.** Agus pidió crear el proyecto "zuko" y subir la tienda (carril
B; decisiones en la enmienda del
[ADR 002](../architecture/decisions/002-firebase-backend-y-hosting.md)).
- **Proyecto `zuko-3d`, nombre visible "zuko".** `zuko` no se pudo: Google pide
  6 caracteres como mínimo. Va en `.firebaserc`.
- **La tienda está en App Hosting** (backend `tienda`, región `us-east4`):
  `https://tienda--zuko-3d.us-east4.hosted.app`. Pide Blaze, y Agus pasó el
  proyecto. La región se razonó (no hay en Sudamérica), sin medir.
- **Los "canales" de vista previa se descartaron:** son de Firebase Hosting,
  la tienda va en App Hosting (que no los tiene), y subir Next a un canal pedía
  compilar acá. Agus eligió App Hosting directo.
- **El deploy sube la copia local**, sin GitHub: un push a `main` no despliega,
  y `firebase deploy --only apphosting` sube lo que haya en `apps/tienda`,
  commiteado o no ([workflows](../workflows.md), paso 3a).

**Cómo se verificó (2026-12-11), contra producción:**
- **El proyecto:** `gcloud projects describe zuko-3d` → `zuko`, `ACTIVE`;
  control negativo, un ID inventado da error. Blaze: `billingEnabled: True`.
- **Lo que se subió:** 9,5 MiB (sin `node_modules`), desde `cd202f0`, con
  `apps/tienda` sin cambios sin commitear. Rollout `build-2026-12-11-001`
  en `SUCCEEDED`. **Corrección, el mismo día:** se subió todo el repo, no sólo
  la tienda, a un bucket privado del proyecto. Sin claves (escaneado); el
  `ignore` ahora es una lista blanca, verificada con un simulacro
  ([ADR 002](../architecture/decisions/002-firebase-backend-y-hosting.md), "NO
  REVERTIR").
- **Auditoría de secretos (pedida por Agus):** ninguna clave en los 29 commits,
  en el árbol, en los archivos sin rastrear ni en lo que sirve la tienda
  pública (3 páginas y 17 JS/CSS, sin source maps). Cada búsqueda, con control
  positivo de claves falsas.
- **Rutas:** `/`, `/a-pedido` y `/tienda` dan 200; `/exploracion/juguete` y una
  ruta inventada, 404. En `/tienda` aparece "Estamos armando la tienda." y un
  texto inventado no.
- **Renderizado en la URL pública**, en el navegador integrado: la home (con el
  mouse sobre "Ver la tienda" giran las figuras de las polaroids), el clic en
  "Pedir un diseño" lleva a la mesa de `/a-pedido`, el scroll llega a "¿Qué se
  puede imprimir?", y `/tienda` muestra a Zúko sentado. Las 12 imágenes de la
  home cargan, ningún pedido de red falla, la consola está limpia.
- **No se verificó:** un teléfono de verdad ni Safari, los minutos de
  compilación (costo), y `auditor-produccion` y `verificar_release.sh` no
  existen todavía (el disparador se cumplió: pendiente abajo).

**Qué sigue:** el tope de gasto (alerta de presupuesto y máximo de instancias),
que Agus recorra la tienda publicada en su teléfono, y la ubicación de Firestore
antes de crear la base.

## 2026-12-11 — SonarQube Cloud analiza el código en el CI

**Qué cambió.** Agus pidió conectar SonarQube Cloud (gratis) al CI, "con una
linda configuración" ([ADR 014](../architecture/decisions/014-sonarqube-cloud-en-ci.md),
carril E). Agus hizo la cuenta, importó el repo, apagó el análisis automático y
guardó la clave como secreto `SONAR_TOKEN`; la clave no pasó por Claude.
- **Un job `sonar` en el CI**, en cada push a `main` y en cada pull request, con
  la acción de SonarSource fijada por commit (recibe el secreto).
- **`sonar-project.properties`** en la raíz: la tienda, las functions, la UI de
  la gestión (Dart) y los scripts; afuera, dependencias y lo que se genera solo.
  Entró a la lista blanca del tripwire con su nombre.
- **La regla de calidad avisa y no frena**, hasta que Agus vea el primer
  resultado.

**Cómo se verificó (2026-12-11), con la corrida real** `48852971814` sobre
`2f7f2c1` (detalle en el [ADR 014](../architecture/decisions/014-sonarqube-cloud-en-ci.md)):
- Los cinco jobs en `success`, ninguno `skipped` ni cancelado; `sonar` tardó
  49 s. En su log, el sensor de Dart y el de TypeScript corrieron, y "ANALYSIS
  SUCCESSFUL".
- En la API pública de SonarQube Cloud: un análisis nuevo con la revisión
  `2f7f2c1`, y **Dart** en la distribución de líneas (el análisis automático
  no lo había medido). 160 archivos, ninguno de `node_modules`, `public/`,
  `.next` ni builds. Control negativo: un proyecto inventado da "not found".
- La gate da **OK** sobre el código nuevo. El código viejo trae 140 avisos de
  mantenibilidad, 0 bugs y 0 vulnerabilidades.
- Antes del push: el tripwire, vacío, con control positivo; el secreto existe
  (sólo el nombre).
- **No se verificó:** el comentario en un pull request (todavía no hubo
  ninguno) ni el `skipped` de un pull request desde un fork.

**Después, el mismo día: cómo lo lee Claude**
([ADR 015](../architecture/decisions/015-criterios-de-sonar.md)). Los 140 avisos
eran todos la misma regla de estilo de bash, marcada por Sonar como
confiabilidad alta: la severidad de Sonar no sirve para filtrar.
`scripts/revisar_sonar.py` los separa en ATENDER / MIRAR / RUIDO con criterios
propios (seguridad, secretos y la zona de los cobros siempre suben; el ruido va
por regla y con motivo). Hoy da ATENDER 0, MIRAR 0, RUIDO 140. Lo abren
`CLAUDE.md` (paso 8 del checklist) y el CI (`--autoprueba`, 16 casos).

**Qué sigue:** decidir si la gate frena (Agus); los criterios se ajustan con el
primer aviso real en ATENDER o MIRAR.

- **Salió de `_index.md`** el 2026-12-12, por el tope, cuando entró el [ADR 018](../architecture/decisions/018-dependabot-y-zap.md).

## 2026-12-11 — `/tienda` son estantes por colección, con un catálogo simulado

**Qué cambió.** Agus pidió explorar `/tienda` sin catálogo real (todavía no
tiene la impresora): se simuló uno y se armaron tres variantes (T1 vitrina, T2
estantes, T3 feed) en un laboratorio sólo de `next dev`. Agus eligió **la T2,
"casi por descarte": un punto de partida, no la versión final**; las otras dos
se descartaron ([ADR 016](../architecture/decisions/016-tienda-estantes.md), carril
A; ahí están lo descartado y el costo).
- **`/tienda` ya no es la base naranja.** Cada colección es un estante que se
  desliza de costado, con la caja cerrada como panel protagonista (y su
  secreta, con un easter egg), tickets de drop para las series y filtros. Las
  piezas viven en `apps/tienda/components/tienda/`; la página, en
  [`app/tienda/page.tsx`](../../../apps/tienda/app/tienda/page.tsx).
- **El catálogo es inventado** (`apps/tienda/lib/catalogo-simulado.ts`,
  `TODO(dato): inventado`; sus precios y su stock **no** se copian acá). Lo
  reemplaza el catálogo real de Firestore y entonces se borra.
- **Sin carrito:** "Agregar" dice "Sin carrito todavía".
- **El laboratorio se borró** (T1, T3, su índice y `_lab`); `app/exploracion/`
  sólo guarda el juguete.
- **Fotos:** las de Zúko son los renders de `@/marca`; las demás se cargan por
  URL desde Wikimedia Commons, sin bajarlas ni commitearlas (repo público,
  [ADR 007](../architecture/decisions/007-repo-publico.md)).
- **Desplegada el mismo día** (Agus: "ah y deploy, reescribí el chanel"), con
  las fotos de Commons a la vista (pendiente arriba).
- Costo en cuota de Firebase: cero (no lee ni escribe en Firestore).

**Cómo se verificó (2026-12-11), en `next dev` local y el navegador
integrado** (detalle en el ADR 016, "Cómo se verificó"):
- Con el celular emulado a 375 × 812: título "Tienda · Zuco" y un `h1`; 6 colas
  y la secreta; ninguna foto rota; sin desborde horizontal; consola sin errores.
  Con toques reales, la secreta responde al 3º, 5º y 10º y reinicia al 11º, y
  la cola corre el estante.
- Control negativo: `/exploracion/tienda` da 404 y `/exploracion/juguete`, 200.
- Quién abre qué (grep): la cadena de imports llega desde `app/tienda/page.tsx` a
  cada pieza, y nada referencia el laboratorio borrado.
- Antes de elegir, mirándolo aparecieron y se arreglaron dos cosas en las
  variantes que se descartaron, y una revisión en frío (un subagente de sólo
  lectura, contra `zuco-paginas` y sus excepciones) arregló, en las piezas que
  sobrevivieron, un `TODO(dato)` visible, el botón de agregar (un timer sin
  limpiar y ya no finge agregar) y la cola invisible sobre teal oscuro.
- **CI** (corrida `48871574541` sobre `f819dc7`): los cinco jobs en `success`,
  ninguno salteado ni cancelado; el build de la tienda compiló y listó `/tienda`.
  `revisar_sonar.py --nuevo`: un ATENDER, pero en `scripts/revisar_sonar.py`, no
  en este cambio (pendiente arriba).
- **En producción** (después de `firebase deploy --only apphosting`): `/tienda`
  da 200 con "Pocas piezas. Todas elegidas." y "Agregar la caja"; el texto de la
  base vieja y uno inventado dan 0; `/exploracion/*` y una ruta inventada, 404.
  Con un clic real en "Ver la tienda" de la home, en el navegador integrado:
  `/tienda` nueva, 6 colas, 50 imágenes y ninguna rota, consola limpia.
- **No se verificó:** un teléfono real, Safari, "reducir movimiento" en vivo.

**Qué sigue:** que Agus decida lo de las fotos de Commons y mire las decisiones
de marca abiertas (pendientes de arriba).

- **Salió de `_index.md`** el 2026-12-12, por el tope, cuando entró el [ADR 019](../architecture/decisions/019-cd-de-la-tienda.md).

## 2026-12-11 — `/a-pedido`: deslizar hacia donde va la cámara, e imanes en cada toma

**Qué cambió.** Agus vio que en el celular, cuando la cámara se va de costado,
la gente desliza de costado hasta entender que es para abajo. También, que en
algunos celulares se traba y que un Zúko apareció en blanco. Carril B, con
enmienda al [ADR 012](../architecture/decisions/012-recorrido-del-taller.md) (el
"sin snap" deja de valer).
- **Los dos gestos funcionan:** para abajo, como siempre, y hacia donde va la
  cámara en ese tramo. Al revés, vuelve. La cuenta está en
  `components/recorrido/gesto.ts`.
- **Imanes en cada toma** (elegido por Agus): soltar cerca de una toma lleva la
  cámara ahí; lejos, queda donde la soltaste. También con la rueda en la compu.
- **Lo trabado:** Lenis maneja el dedo en el recorrido (mismo reloj que la
  cámara), la mesa no se repinta en cada gesto, la barra del navegador ya no
  reacomoda todo.
- **El Zúko en blanco:** las tres imágenes de Zúko que cargaban tarde se piden
  al entrar a la página, con prioridad baja.
- Costo en cuota de Firebase: cero.

**Cómo se verificó (2026-12-11), en `next dev` y el navegador integrado, con
toques sintéticos** (detalle en la enmienda del ADR 012): en la fila de
impresos, el dedo a la izquierda avanza y a la derecha retrocede; en un tramo
recto, el horizontal da 0 (control negativo). Los imanes atraen desde los dos
lados; soltar a 243 px de las dos tomas vecinas no atrae (control negativo).
Las tres imágenes, `eager` y cargadas. Compu sin errores nuevos.
`cazador-de-puertas`: limpio.
- **En producción** (deploy de `0ac1dce`, y después de `6b26f04`): el primer
  deploy dejó `/a-pedido` **sin scroll** (el pin con largo 0: con la página en
  caché, el `load` llega antes de que React arme la cámara; en `next dev` no
  pasa). Arreglado con un `ScrollTrigger.refresh()` después de armarla, y
  publicado. Recargada desde la caché, el recorrido mide lo suyo sin ayuda, y
  con toques sintéticos a 375 × 812 el gesto y los imanes dan igual que en dev
  (con sus controles negativos). Una ruta inventada, 404. Detalle en la
  enmienda.
- **No se verificó:** un dedo de verdad, Safari e iPhone, si se fue lo trabado
  y el CI (falta el push).

**Qué sigue:** push y CI, y que Agus lo pruebe en su teléfono (pendiente
arriba).

- **Salió de `_index.md`** el 2026-12-12, por el tope, cuando entró el [ADR 020](../architecture/decisions/020-lo-barato-primero-en-el-ci.md).

---

## 2026-12-11 — `/tienda`, la primera devolución de Agus

**Qué cambió** (carril B; cada pedido y su causa, en la enmienda del
[ADR 016](../architecture/decisions/016-tienda-estantes.md)):
- **La llegada** deja ver lo que sigue y es una vidriera con piezas, no Zúko solo.
- **La navegación** son carteles colgados de la tabla; se fueron los filtros.
- **Todos los productos se dan vuelta**; "Agregar" está en el dorso.
- **La secreta es una card mordida** (se fueron los dientes).
- **La Serie 1 se vende sólo en caja cerrada** (decisión de Agus).
- **El final es un estante vacío** que lleva a `/a-pedido`.
- **Dos arreglos:** con el dedo sobre una fila la página no bajaba (era una regla de
  `lenis.css`), y los tickets de "De series" no se leían.
- **Tres propuestas** en `/exploracion/taller-experimental` (sólo `next dev`).
- Costo en cuota de Firebase: cero.

**Cómo se verificó:** en `next dev` y el navegador integrado, a 360, 375, 665 y 1440
px, con control negativo para el scroll. **Desplegada el mismo día** desde `7b488e5`,
con el CI en verde, y mirada en producción a 375 px (detalle en la enmienda). **No se
verificó:** un dedo de verdad, Safari ni "reducir movimiento" en vivo.

**Qué sigue:** que Agus la recorra en su teléfono y elija entre las propuestas.

- **Salió de `_index.md`** el 2026-12-12, por el tope, cuando entró el [ADR 021](../architecture/decisions/021-cotizador-de-envio.md).

---

## 2026-12-12 — `/tienda` tiene carrito: un panel al costado

**Qué cambió** (carril D, primera parte; [ADR 017](../architecture/decisions/017-carrito.md)).
Agus probó tres formas en un laboratorio y eligió el panel; las otras se borraron.
- **Lo que agregás vuela a Zúko**, abajo a la derecha, y se guarda en el navegador. Sacar
  es inmediato, con "Deshacer".
- **Todavía no se puede comprar, y el panel lo dice.** Precios y stock siguen simulados.
- **La lógica** está en `apps/tienda/lib/carrito/`, con los primeros tests de la tienda
  (`npm test`, en CI).
- Costo en cuota de Firebase: cero.

**Desplegado el mismo día** desde `8c041b6`, con el CI en verde, y usado en la URL pública.
**Cómo se verificó y qué no:** en el ADR, "Cómo se verificó".

**Qué sigue:** que Agus lo use en su teléfono.

- **Salió de `_index.md`** el 2026-12-14, por el tope, cuando entró la enmienda del [ADR 010](../architecture/decisions/010-assets-de-marca.md).

## 2026-12-15 — Sale del índice: Dependabot y ZAP (2026-12-12)

Entró el backend de pedidos y esta entrada salió de `_index.md` por el tope de 5. Va tal
como estaba (el enlace al ADR, corregido a esta carpeta):

**Qué cambió** (carril E; [ADR 018](../architecture/decisions/018-dependabot-y-zap.md)).
Agus pidió investigar SAST y DAST gratis para el CI y eligió dos de tres.
- **Dependabot** avisa cuando una dependencia tiene una falla conocida y abre un
  pull request con el arreglo. No mergea solo.
- **Un job `zap` en el CI** levanta la tienda ahí adentro y la recorre sin
  atacarla. Avisa y no frena; nunca apunta a producción.
- **El job `sonar` se saltea** en los pull requests de Dependabot (no reciben
  secretos).
- Costo en cuota de Firebase: cero.

**Cómo se verificó:** en el ADR.

**Qué sigue:** la `Content-Security-Policy` (pendiente en el índice). Las cabeceras
simples que marcó ZAP entraron el mismo día (enmienda del ADR).

- **Salió de `_index.md`** el 2026-12-15, por el tope, cuando entró el backend de pedidos ([ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md), enmienda).

## 2026-12-17 — Primer deploy del backend (reglas, índices y functions)

Desde `0822eba`, por el CD (`49842521735`, intento 5, aprobado por Agus;
[ADR 019](../architecture/decisions/019-cd-de-la-tienda.md)). Se llevó estas líneas de
[`_pendiente_deploy.md`](../_pendiente_deploy.md):

```
2026-12-09 · cd2d74b · B · firestore.rules, firestore.indexes.json (reglas cerradas del todo)
2026-12-09 · cd2d74b · B · functions/ (plantilla oficial, sin ninguna function exportada)
2026-12-15 · backend-de-pedidos · D · firestore.rules y firestore.indexes.json (reglas reales e índices de vencerPedidos)
2026-12-15 · backend-de-pedidos · D · functions/ (las siete functions de pedidos, dominio y contratos copiados)
```

`storage.rules` (de la primera línea) sigue pendiente: no hay bucket.

- **Los intentos 2 a 4 fallaron por permisos** (rol de reglas, actuar como la cuenta de
  App Engine, la API de Cloud Billing); se dieron y se anotaron en el ADR 019.
- **Verificado a mano** con `gcloud`, porque el verificador del CD tenía un error: las
  siete functions `ACTIVE` en `us-east4`, ninguna en `us-central1` (control negativo), y
  `firebase-schedule-vencerPedidos-us-east4` cada 30 minutos, prendido.
- **La tienda no se republicó** en esa corrida (el verificador cortó el job antes).

## 2026-12-17 — Sale del índice: la tienda se publica sola (2026-12-12)

Entró el primer deploy del backend y esta entrada salió de `_index.md` por el tope de 5.
Va tal como estaba (el enlace al ADR, corregido a esta carpeta):

**Qué cambió** (carril B; [ADR 019](../architecture/decisions/019-cd-de-la-tienda.md)).
- **Hay un canal de prueba:** `https://tienda-prueba--zuko-3d.us-east4.hosted.app`.
- **Un push a `main` con el CI en verde sale solo ahí.** Producción queda esperando
  que Agus la apruebe en GitHub; Claude no la aprueba nunca.
- **Cada tienda dice qué commit es** en `/version.txt`; un push de documentación no
  compila nada.
- **Sin claves guardadas:** GitHub entra a Google Cloud con una identidad prestada.
- Costo: dos compilaciones por cambio en vez de una; en Firestore, cero.

**Cómo se verificó y qué no:** en el ADR.

- **Salió de `_index.md`** el 2026-12-17, por el tope, cuando entró el primer deploy del backend.

## 2026-12-17 — Sale del índice: el CI va de lo barato a lo caro (2026-12-12)

Entraron los productos de prueba por script y esta entrada salió de `_index.md` por el tope
de 5. Va tal como estaba (el enlace al ADR, corregido a esta carpeta):

**Qué cambió** (carril B; [ADR 020](../architecture/decisions/020-lo-barato-primero-en-el-ci.md)).
- **Lo que tarda segundos corre primero.** Si falla, no arranca nada más.
- **Sólo se compila la app que cambió** desde el último CI en verde. Un push de
  documentación no compila ninguna.
- **Sonar y ZAP corren aparte** (`sonar.yml`, `zap.yml`): avisan, y el canal de prueba ya
  no los espera.
- Costo en cuota de Firebase: cero.

**Cómo se verificó y qué falta:** en el ADR. Ya corrió en GitHub, con todo en verde.

**Qué sigue:** mirar un push de sólo documentación y uno de sólo la tienda.

## 2026-12-17 — Sale del índice: el cotizador de envío, propuesto (2026-12-12)

Entró `/tienda` leyendo Firestore y esta entrada salió de `_index.md` por el tope de 5. Va
tal como estaba (los enlaces, corregidos a esta carpeta):

**Qué hay** (carril D; [ADR 021](../architecture/decisions/021-cotizador-de-envio.md), **sin
aprobar**). Nada de esto está en la tienda.
- **Andreani se puede calcular exacto sin convenio:** su cotizador web es público y la tarifa
  es una tabla chica.
- **La propuesta, corregida el mismo día** después de que la revisaran dos agentes: el precio sale
  siempre de una tabla propia, con todos los códigos postales averiguados de antemano.
- **Quien compra elige en qué sucursal o punto HOP retira**, y el pedido guarda todo lo que hace
  falta para despachar. La primera versión no lo tenía.
- **Correo Argentino ya se cotizó de verdad** en MiCorreo: para la caja típica sale bastante menos
  que Andreani, y Agus decidió empezar por ahí (sección 9 del ADR).
- **`scripts/envios/tabla_andreani.py`** arma la tabla. Se corre a mano; su salida va a
  `docs/privado/`, que no se versiona.
- Costo en cuota de Firebase: hoy cero; el de la propuesta, en el ADR.

**Cómo se verificó y qué no:** en el ADR.

**Qué sigue:** que Agus lo apruebe y conteste lo "Abierto".

## 2026-12-30 — Sale del índice: el castor nuevo, en los renders de la web (2026-12-14)

Entró el envío por Andreani y esta entrada salió de `_index.md` por el tope de 5. Va tal como
estaba (el enlace al ADR, corregido a esta carpeta):

**Qué cambió** (carril B; [ADR 010](../architecture/decisions/010-assets-de-marca.md), enmienda).
- **Zúko 3D saludando es el castor nuevo**, el mismo modelo que se imprime: en la home, en la
  mesa y los impresos de `/a-pedido`, en la caja de la serie y en el juguete.
- **Los dibujos 2D no cambiaron**, y no se modeló ninguna pose más (Agus).
- **En la caja de la serie conviven los dos castores:** las otras tres poses son las viejas.
- Costo en cuota de Firebase: cero.

**Cómo se verificó y qué no:** en el ADR.

**Desplegado el mismo día** desde `494a42f`, y mirada la home en producción. Ahí se vio que
las fotos bajan enteras, sin achicar: pasaron a WebP (de unos 650 KB a 115 en la vitrina).

**La órbita de cámara** también es del castor nuevo (`zuko-orbita-v2-*`); ninguna página la usa.

**Qué sigue:** publicar las fotos en WebP.

## 2026-12-31 — Sale del índice: el backend de pedidos está escrito, y todavía no corrió nada (2026-12-15)

Entró el pipeline único y esta entrada salió de `_index.md` por el tope de 5. Va tal como
estaba (los enlaces, corregidos a esta carpeta):

**Qué hay** (carril D; [ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md),
enmienda del 2026-12-15, y el cambio
[`backend-de-pedidos`](../../../openspec/changes/backend-de-pedidos/proposal.md)). Nada de esto
se ve en la tienda.
- **Las siete functions de pedidos** (crear, ver el seguimiento, pedir arrepentimiento,
  guardar producto, ajustar stock, cambiar estado y vencer pedidos), con sus reglas de
  Firestore, sus índices y los tests.
- **Las reglas nuevas de Agus entraron:** sin plazo de impresión prometido (hay preventa
  con fecha), arrepentimiento con el plazo de la ley, cajas con chances públicas y la
  devolución de plata a mano.
- **El CI aprendió a probar esto bajo el emulador**, con un test que tiene que fallar y se
  exige que falle.
- **Lo que NO se hizo:** **no se compiló, no se testeó, ni corrió en CI, y no se desplegó.**
  La tarea 0.1 (aprobar las secciones 6 y 7 del ADR 021) sigue sin hacerse: el contrato sigue
  la sección 6 como está escrita.
- Costo en cuota de Firebase: hoy cero (nada desplegado); el estimado, en el ADR 011, sin medir.

**Cómo se verificó y qué no:** `cazador-de-puertas` (cada function tiene su test y su export)
y una revisión de riesgo sin bloqueantes. **No se verificó que sus hallazgos estén cerrados**
ni nada del comportamiento: eso es el CI.

**Qué sigue:** que Agus autorice el push para ver el CI, y valide las decisiones de la
implementación (tabla "Abierto" de la enmienda). Antes del primer deploy, la configuración, el
primer admin y el proyecto de prueba (pendientes arriba).
