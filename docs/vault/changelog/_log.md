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
