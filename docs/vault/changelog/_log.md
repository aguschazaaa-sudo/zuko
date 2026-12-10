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
