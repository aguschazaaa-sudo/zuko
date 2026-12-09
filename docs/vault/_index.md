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

**2026-12-09 · Arranque del sistema de IA. Todavía no hay código.** Hoy sólo se
configura cómo trabaja Claude; el esqueleto de las apps es la primera tarea
después.

Zuco (o Zuco 3D) es una tienda propia de figuras impresas en 3D, con diseño a
pedido. Las decisiones que tomó Agus están en los ADR, desde el
[001](architecture/decisions/001-forma-del-monorepo.md) hasta el
[007](architecture/decisions/007-repo-publico.md); el lenguaje del negocio, en
el [glosario](domain/glossary.md); los carriles de trabajo, en
[workflows](workflows.md). El contexto de negocio está en `docs/privado/` (no
versionado): **sólo su parte 1 es un hecho**, y lo que falta se escribe
`TODO(dato)`.

## Pendientes con disparador

### Del proyecto

| Desde | Qué falta | Se destraba cuando |
|---|---|---|
| 2026-12-09 | El esqueleto: `apps/tienda`, `functions/` y los archivos de Firebase en la raíz ([ADR 001](architecture/decisions/001-forma-del-monorepo.md)) | cierra el arranque: es la primera tarea |
| 2026-12-09 | Nombre e ID del proyecto de Firebase — TODO(dato). El ID no se cambia después ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto |
| 2026-12-09 | Verificar que App Hosting pida plan Blaze y que construya desde una rama de GitHub ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto, antes del primer deploy |
| 2026-12-09 | Plan y cuota de Firebase (Spark o Blaze), sin medir — TODO(dato) | se crea el proyecto o se pasa a Blaze |
| 2026-12-09 | Quién confirma una transferencia — TODO(dato) ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de confirmación de transferencias |
| 2026-12-09 | `apps/gestion`, el panel interno ([ADR 001](architecture/decisions/001-forma-del-monorepo.md)) | hace falta la primera pantalla para alguien de adentro, como confirmar una transferencia (disparador a confirmar con Agus) |
| 2026-12-09 | `packages/`, los contratos compartidos ([ADR 001](architecture/decisions/001-forma-del-monorepo.md)) | dos territorios necesitan el mismo contrato, como el pedido entre `functions/` y `apps/tienda` |
| 2026-12-09 | Que los minutos de CI no escasean en un repo público — a verificar ([ADR 007](architecture/decisions/007-repo-publico.md)) | existe el repo en GitHub |
| 2026-12-09 | Material de marca más completo | Agus lo pasa |

### Piezas del sistema de IA que todavía no entraron

| Desde | Pieza | Entra cuando |
|---|---|---|
| 2026-12-09 | `revisor-de-riesgo` + Workflow D ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de checkout o de confirmación de transferencias |
| 2026-12-09 | `auditor-produccion` + `verificar_release.sh` + el orden de deploy ([workflows](workflows.md)) | el primer deploy a una URL pública |
| 2026-12-09 | `presupuesto` + el número en el ADR (hoy, TODO(dato) en [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | se crea el proyecto de Firebase o se pasa a Blaze |
| 2026-12-09 | CI: `probar_hooks.sh --estricto` y `_verdad.md` generado | existe el repo en GitHub |
| 2026-12-09 | `revisor-acoplamiento` | arranca la segunda feature |
| 2026-12-09 | Regla de guardia `dominio-puro` | existen `packages/` o `lib/dominio` |
| 2026-12-09 | Regla de guardia `colores-de-tokens` | existe `globals.css` con tokens |
| 2026-12-09 | Reglas de Flutter y el escritor de `apps/gestion` | se crea `apps/gestion` |
| 2026-12-09 | `.mcp.json` de Firebase, con su plan B en CLI al lado | el MCP conecta (el 2026-12-09 dio timeout) |
| 2026-12-09 | Skills de Firebase (`npx skills add firebase/agent-skills --agent=claude-code`, sólo `firebase-firestore-standard`, `firestore-security-rules-auditor`, `firebase-app-hosting-basics`, `firebase-local-env-setup`, `firebase-hosting-basics`), con lockfile y sin commitearlas | existe el esqueleto de `apps/tienda` y `functions/` |
| 2026-12-09 | Docs de Next.js que vienen con el paquete (`AGENTS.md`, desde Next 16.2+): commitear el `AGENTS.md` y revisar que no choque con `CLAUDE.md` | se crea `apps/tienda` |
| 2026-12-09 | `playwright-cli` con su skill, para anchos y `prefers-reduced-motion` (el navegador integrado no emula reduced-motion) | la primera página para mirar renderizada |
| 2026-12-09 | `next-dev-loop`, `next-performance`, Chrome DevTools MCP (con `--no-usage-statistics --no-performance-crux`) | hay código corriendo y se midió `next build` |
| 2026-12-09 | **Mercado Pago: sin MCP ni plugin.** El plugin oficial expone el token de producción al contexto. La doc se lee en markdown (URL + `.md`) | — (decisión; se reabre sólo si Agus lo pide) |
| 2026-12-09 | Prueba en vivo del gate: en una sesión **nueva**, pedir editar código sin leer el índice → tiene que bloquear (en esta sesión no se puede: el índice ya se leyó) | la primera sesión del esqueleto |
| 2026-12-09 | `user.email` de este repo con el email `noreply` de GitHub (el global es personal y el repo es público) | antes del primer push |
| 2026-12-09 | Hooks en PowerShell ([ADR 006](architecture/decisions/006-trabajo-con-claude.md)) | Git Bash deja de andar |
| 2026-12-09 | Agentes escritores por territorio | existe el territorio |

## Últimas entradas (máximo 5)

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
