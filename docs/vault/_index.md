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
vive en CI. La primera corrida compiló la tienda y functions y falló en el
análisis de la gestión; el arreglo está en camino. No hay proyecto de Firebase,
así que no hay nada para desplegar.

Zuco (o Zuco 3D) es una tienda propia de figuras impresas en 3D, con diseño a
pedido. Las decisiones que tomó Agus están en los ADR, desde el
[001](architecture/decisions/001-forma-del-monorepo.md) hasta el
[008](architecture/decisions/008-esqueleto.md); el lenguaje del negocio, en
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
| 2026-12-09 | **Una corrida del CI con los cuatro jobs en `success`** (ninguno `skipped` ni cancelado). La primera (`48401587948`) dio `hooks`, `functions` y `tienda` en `success` y `gestion` en `failure` por el `material.dart` obsoleto en Flutter 3.50.2. Agus eligió migrar a `material_ui`, con el CI fijo en 3.50.2 ([ADR 008](architecture/decisions/008-esqueleto.md)) | el push del arreglo |
| 2026-12-09 | Actualizar el Flutter local (3.41.4) a 3.47 o más: hasta entonces el editor marca errores en `apps/gestion`, porque no puede resolver `material_ui`. No afecta a nada que corra acá | Agus decide bajar el SDK nuevo (es una descarga grande) |
| 2026-12-09 | **El CD.** `firebase.json` publica `apps/gestion/build/web`, que hoy no produce nadie: el CI la compila pero no la guarda ni la despliega, y acá no se compila. Lo mismo para functions y las reglas: no hay workflow que despliegue | se crea el proyecto de Firebase: un workflow de deploy con el orden de [workflows](workflows.md) impuesto por `needs:` |
| 2026-12-09 | `apps/tienda/next.config.ts` trae `cacheComponents: true` y `partialPrefetching: true`: los activa `create-next-app` 16.5.1 con `--yes`. Nadie los eligió, y cómo cachea la tienda se decide con el número de cuota ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | la tienda escribe su primera lectura de Firestore |
| 2026-12-09 | Los tests de cobros contra el emulador ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) y los emuladores "medidos antes de correrlos al lado de `next dev`" ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) suponen correr acá, y desde el ADR 008 no se corre nada: hay que decidir si el emulador corre en CI | arranca la primera tarea de cobros |
| 2026-12-09 | Nombre e ID del proyecto de Firebase — TODO(dato). El ID no se cambia después ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto |
| 2026-12-09 | Verificar que App Hosting pida plan Blaze y que construya desde una rama de GitHub ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto, antes del primer deploy |
| 2026-12-09 | Plan y cuota de Firebase (Spark o Blaze), sin medir — TODO(dato) | se crea el proyecto o se pasa a Blaze |
| 2026-12-09 | Quién confirma una transferencia — TODO(dato) ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de confirmación de transferencias |
| 2026-12-09 | `packages/`, los contratos compartidos ([ADR 001](architecture/decisions/001-forma-del-monorepo.md)) | dos territorios necesitan el mismo contrato, como el pedido entre `functions/` y `apps/tienda` |
| 2026-12-09 | Que los minutos de CI no escasean en un repo público — a verificar ([ADR 007](architecture/decisions/007-repo-publico.md)). El repo ya existe | la primera corrida del CI: se mira su uso de minutos |
| 2026-12-09 | Material de marca más completo | Agus lo pasa |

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

### El esqueleto del monorepo (2026-12-09)

**Qué cambió.** Hay repo armado: `apps/tienda` (Next.js, con
`gsap` y `lenis` enganchados en `ScrollSuave` y los tokens de `zuco-paginas` en
`globals.css`; la página es provisoria: "Estamos armando la tienda."),
`apps/gestion` (Flutter web, con una pantalla de inicio: "Todavía no hay
pantallas."), `functions/` (la plantilla oficial, sin ninguna function) y en la
raíz `firebase.json` con las reglas de Firestore y Storage **cerradas del
todo**. Además, `.github/workflows/ci.yml` (no despliega) y reglas de guardia
nuevas para Flutter. Agus decidió que la gestión entra ahora y que acá no se
compila ni se testea nada: todo va en CI. Detalle y descartes en el
[ADR 008](architecture/decisions/008-esqueleto.md).

**Cómo se verificó (2026-12-09):**
- **Gate de contexto, en vivo (sesión nueva):** un `Write` a código sin haber
  leído este índice quedó bloqueado; después de leerlo, el mismo `Write` pasó.
  Se cierra el pendiente.
- Arnés de hooks: 74 ok · 0 fallos · 5 avisos (reglas sin archivos en git,
  porque todavía no hay commit). Sin el `pasa` de la regla nueva, el arnés falla.
- `auditar_arranque.sh`: 124 revisadas · 0 fallos · 0 avisos en local; en un
  checkout simulado de CI, 0 fallos y un aviso. Una ruta inventada sigue dando
  FALLO.
- Comandos de "Cómo se verifica" de los ADR [001](architecture/decisions/001-forma-del-monorepo.md)
  y [003](architecture/decisions/003-stack-de-la-tienda.md): dieron bien.
- **No se verificó:** que el CI corra (no hubo push), ni que algo compile, pase
  tests o se vea renderizado. Es "escrito", no "entregado".

**Qué sigue:** que Agus aplique los pendientes de `deny` y `CLAUDE.md`, y el
primer push para ver el CI.

### Arranque del sistema de IA (2026-12-09)

**Qué cambió.** Claude quedó configurado para Zuco, sin código todavía:
`CLAUDE.md`; este vault (ADR 001 a 007, glosario, workflows); permisos en
`.claude/settings.json` (PowerShell y dos skills de diseño denegadas, secretos
sin lectura, deploy y push preguntando); 5 hooks en `scripts/hooks/`; las
skills `commit`, `post-task-doc`, `zuco-paginas` y `zuco-refinar` (con sus
[excepciones](../../.claude/skills/zuco-excepciones.md)); los agentes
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
