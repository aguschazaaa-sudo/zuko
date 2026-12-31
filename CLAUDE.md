# CLAUDE.md — Zuco

Tienda propia de figuras impresas en 3D, con diseño a pedido. Monorepo: tienda
pública, panel interno de gestión y backend en Firebase
([ADR 001](docs/vault/architecture/decisions/001-forma-del-monorepo.md)).
Agus casi no lee código: **explicale en llano qué cambió, qué se ve y cómo lo
verificaste.**

---

## CHECKLIST OBLIGATORIO — cada tarea

1. Leer `docs/vault/_index.md` con la herramienta Read, y el ADR de lo que vas a
   tocar. (El hook `gate-de-contexto` lo mide en el transcript.)
2. **Decir en voz alta por qué carril va la tarea** (A/B/C/D/E,
   [workflows](docs/vault/workflows.md)). Si toca cobros, precios, stock, datos
   del comprador o reglas de Firestore, es **D**, siempre.
3. Escribir el código **de la pieza hoja a la página**, nunca al revés.
4. **Grepear quién abre lo que escribiste.** Si nadie lo referencia, no está
   entregado, está escrito.
5. Actualizar `docs/vault/` con la skill `post-task-doc`: decisión → ADR;
   estado → `_index.md` (tope 5).
6. Commit con la skill `commit`, leyendo el diff.
7. **Deploy.** Un cambio commiteado NO es un cambio entregado.
8. **Verificar producción y decir CÓMO** lo verificaste. Si la tarea tocó
   código, `python scripts/revisar_sonar.py --nuevo` después del job de Sonar: lo que
   salga en ATENDER se arregla o se explica.

**El último paso escrito es lo que el sistema produce.** Si el proceso termina
en "commit", produce commits sin deploys, de forma fiable.

---

## Datos del negocio — no se inventan

El contexto de negocio está en `docs/privado/zuco-negocio.md` (no versionado:
el repo es público). **Sólo su parte 1 es un hecho.** Precios, plazos, ciudad,
cantidades, reseñas, historia de la marca: si no están ahí, no existen. En
código va `TODO(dato)`; en la conversación, se pregunta. Nada de ese archivo se
copia a un archivo versionado.

## Esta máquina

Windows 10, i7-7500U (2 núcleos), 7,9 GB de RAM con ~2 GB libres (medido el
2026-12-09 con `Get-CimInstance` y `systeminfo`).

- **Shell: Git Bash.** La herramienta PowerShell está denegada en
  `.claude/settings.json` ([ADR 006](docs/vault/architecture/decisions/006-trabajo-con-claude.md)):
  los hooks y los permisos están escritos para bash.
- **Scripts como archivo, no como heredoc**: los heredocs largos de Git Bash
  comen barras y fallan con `unexpected EOF` (medido en un proyecto anterior).
- `firebase --version` tardó más de 90 s la primera vez (2026-12-09): todo
  comando de la CLI de Firebase va con timeout.
- Lo que no termina por diseño (`npm run dev`, `firebase emulators:start`) va
  en segundo plano, nunca en primer plano.
- **Acá no se compila, ni se testea, ni se lintea** (Agus, 2026-12-09): `next
  build`, `tsc`, `flutter build`/`test`/`run`/`analyze`, ESLint y los tests van
  en CI (`.github/workflows/cd.yml`, el pipeline entero) y están en `deny`
  ([ADR 008](docs/vault/architecture/decisions/008-esqueleto.md)). Los tests se
  escriben con cada funcionalidad y corren allá.
- **Instalar es lo pesado que queda, y no se corta a mitad de camino**: un corte
  deja `node_modules` corrupto (le pasó a `functions/`). Medido el 2026-12-09:
  `create-next-app` pasó los 590 s; `npm install` de la tienda, 720 s; cada
  paquete que no está en la caché de npm, entre 2 y 6 minutos de descarga. Para
  tocar dependencias: `npm install --package-lock-only`.
- **Una sola espera por proceso largo, sin loops de sondeo**: el 2026-12-09 un
  subagente abrió doce esperas sobre la misma instalación y cargó la máquina.
- **Flutter desde Git Bash:** el script `flutter` falla por el espacio de la
  ruta del SDK. Se llama a `"/c/Users/agusc/Documents/Flutter SDK/flutter/bin/flutter.bat"`,
  y aun así un argumento con espacios lo rompe.

| Sí corre local (segundos) | Qué atrapa |
|---|---|
| `bash scripts/hooks/probar_hooks.sh` | Que los hooks sigan midiendo |
| `bash scripts/auditar_arranque.sh` | Documentos que nombran lo que no existe |
| `bash scripts/verificar_release.sh <url> <commit> <prueba\|produccion>` | Una tienda publicada que no es ese commit, o que no responde |
| `bash scripts/verificar_marca.sh` | Un asset de `@/marca` que falta, o que está y nadie nombra |
| `python scripts/revisar_sonar.py` (`--nuevo`, `--pr N`) | Lo que SonarQube Cloud encontró, separado en ATENDER / MIRAR / RUIDO con los criterios del [ADR 015](docs/vault/architecture/decisions/015-criterios-de-sonar.md). Lee lo ya pusheado: corrélo después de que termine el job `Aviso · SonarQube Cloud` del pipeline |
| `bash scripts/que_revisar.sh HEAD <último commit en verde>` | Qué apps va a compilar el CI y por qué ([ADR 020](docs/vault/architecture/decisions/020-lo-barato-primero-en-el-ci.md)) |

## Deploy — orden: reglas e índices → functions → front

**La tienda la publica el CD** ([ADR 019](docs/vault/architecture/decisions/019-cd-de-la-tienda.md)):
un push a `main` con el CI en verde sale solo al canal de prueba, y a producción
**sólo con la aprobación de Agus en GitHub. Claude no aprueba nunca.** CI y CD son
un solo pipeline, `cd.yml` ([ADR 023](docs/vault/architecture/decisions/023-un-solo-pipeline.md)). Por eso
Claude **pregunta antes** de cada push y de cualquier deploy a mano (`ask` en
settings). El resto, por objetivo, en [workflows](docs/vault/workflows.md).

⚠️ **El front se reconstruye desde la rama pusheada: arrastra TODO lo
mergeado, no sólo tu cambio.** Antes de publicar, leé
[`_pendiente_deploy.md`](docs/vault/_pendiente_deploy.md) y preguntate qué
**más** se mergeó.

## Verificación — no le creas al color

| No prueba nada | Lo que sí prueba |
|---|---|
| Un job verde | El artifact |
| `Deploy: success` | La lista de jobs (`skipped` cuenta) |
| `gh run watch` exit 0 | Devuelve **0 en corridas canceladas** |
| Un HTTP 200 | El hash del contenido |
| Que un recurso esté `READY` | Ejecutar la operación real |
| Que el componente exista | Quién lo abre |
| Que la suite "pasó" | La resta contra la corrida anterior |

Toda verificación lleva **control positivo** (algo que tiene que aparecer) y
**negativo** (algo inventado que no puede dar lo mismo). Compilar, pasar tests,
desplegar y **mirarlo renderizado** son cuatro cosas distintas: decí cuál
hiciste. **No toques un test para que pase**: si el test está mal, decilo.

## Los hooks

Miden de verdad. **Si uno bloquea, abrí su `.sh` y leé su regla**: quedarse
quieto es exactamente lo que no lo destraba.

| Hook | Qué hace |
|---|---|
| `inicio` | Al abrir la sesión: qué leer primero |
| `gate-de-contexto` | Frena el código hasta leer el índice del vault |
| `guardia` | Las fronteras de `scripts/hooks/guardia.reglas.sh` |
| `quien-lo-abre` | *(avisa)* Lo que nadie referencia |
| `cierre` | *(avisa)* Árbol sucio, código sin docs |

Miran sólo `Edit` y `Write`: **escribí código con esas herramientas**, no con
`sed -i` ni redirecciones, o los hooks no lo ven. **Ningún hook escribe git,
nunca**: un watcher de auto-commit corrompió `.git/index` y costó ~5 días de
trabajo en un proyecto anterior.

## Los agentes

`tools:` restringe **herramientas, no rutas.** Los verificadores de este repo
no tienen `Edit`, `Write` **ni `Bash`** (con `Bash` se puede escribir igual).

| Escriben | Verifican |
|---|---|
| `vault` — `docs/vault/` | `cazador-de-puertas` — ¿alguien lo abre? |

### Cuándo delegar — tenés autorización para hacerlo sin preguntar

Agus prefiere subagentes a hilos enormes.

| Si… | Entonces |
|---|---|
| Vas a leer algo que no vas a volver a mirar (más de ~5 archivos, un log, una suite entera) | Un subagente lo lee y te devuelve la conclusión |
| La tarea toca más de un territorio, o tiene más de una fase | Una fase por subagente, **en serie**, cada una con contrato: qué entrega, cómo se verifica, qué no toca. Vos orquestás y leés reportes |
| Hay que verificar | Siempre un verificador: el que hizo no juzga lo suyo |
| Lo próximo no depende de lo anterior | Escribí el estado en `docs/vault/_index.md` y pedí una sesión nueva |

**Como máximo dos subagentes en paralelo**: en un proyecto anterior, seis en
paralelo murieron cinco con error 429 (2026-09-15). `sonnet` para lo mecánico;
el modelo más capaz para cobros, reglas y backend. Delegar también cuesta: lo
que necesita todo lo que esta conversación ya sabe, se hace acá.

## Skills

| Para | Skill |
|---|---|
| Páginas o secciones de la tienda | `zuco-paginas` |
| Pulir, auditar o animar lo que ya existe | `zuco-refinar` |
| Documentar al cerrar una tarea | `post-task-doc` |
| Commitear | `commit` |

- **En la UI de Zuco mandan `zuco-paginas` y `zuco-refinar`**, con sus
  [excepciones](.claude/skills/zuco-excepciones.md). `high-end-visual-design`
  y `redesign-existing-projects` están denegadas en este repo; otras skills de
  diseño sólo aportan donde no contradicen a las de Zuco.
- **Los assets de marca están en `apps/tienda/marca/`** (logo, Zúko por pose,
  recursos, patrones, figuras, video) y se importan de `@/marca`. Antes de
  armar una sección, leé su [LEEME](apps/tienda/marca/LEEME.md): ahí dice qué
  significa cada uno y qué está roto o en prueba. No se copian ni se redibujan.
- **OpenSpec está instalado pero no se usa salvo que Agus lo pida
  explícitamente.** Por defecto: ADR con su lista de tareas.

## Convenciones

**UI y documentos en español rioplatense, con voseo. Dominio en español en el
código (`pedido`, `figura`, `coleccion`, sin tildes ni ñ en identificadores),
infraestructura en inglés.** Nombres de la marca y glosario en
[docs/vault/domain/glossary.md](docs/vault/domain/glossary.md) (nunca
"Insat Web").

**Antes de proponer algo que consuma cuota de Firebase, cuantificá el costo**
contra la cuota del plan (todavía sin medir:
[ADR 002](docs/vault/architecture/decisions/002-firebase-backend-y-hosting.md)).
Es un campo obligatorio del ADR, no una nota al pie.

**El repo es público** ([ADR 007](docs/vault/architecture/decisions/007-repo-publico.md)):
ni secretos ni datos personales en nada versionado.

Antes de código nuevo, **una dependencia conocida**. Lo propio, para lo que es
del dominio.

## Quién decide qué

| Decisión | Quién |
|---|---|
| Reglas del negocio | Agus |
| Diseño visual | Agus; el sistema visual ya está cerrado en las skills de Zuco |
| Plataforma y proceso | Agus, con evidencia que mide la IA |
| Diseño técnico | La IA propone, Agus aprueba |
| Producción | Agus |

## Decisiones tomadas — NO re-proponer

| | |
|---|---|
| Forma del repo | **Monorepo: `apps/tienda`, `apps/gestion`, `functions/`** ([ADR 001](docs/vault/architecture/decisions/001-forma-del-monorepo.md)) |
| Backend y hosting | **Firebase: App Hosting para la tienda, Hosting para gestión** ([ADR 002](docs/vault/architecture/decisions/002-firebase-backend-y-hosting.md)) |
| Stack de la tienda | **Next.js App Router + CSS Modules + GSAP/Lenis, sin 3D pesado** ([ADR 003](docs/vault/architecture/decisions/003-stack-de-la-tienda.md)) |
| Cobros | **Mercado Pago o transferencia; la verdad se consulta a MP** ([ADR 004](docs/vault/architecture/decisions/004-contrato-de-cobros.md)) |
| Idioma | **Sólo español rioplatense, sin i18n** ([ADR 005](docs/vault/architecture/decisions/005-solo-espanol-rioplatense.md)) |
| Trabajo con Claude | **Git Bash, OpenSpec a pedido, sin Obsidian** ([ADR 006](docs/vault/architecture/decisions/006-trabajo-con-claude.md)) |
| Repo | **Público; lo privado fuera** ([ADR 007](docs/vault/architecture/decisions/007-repo-publico.md)) |

## Tres cosas que hago mal si no me las decís

1. **Construyo de arriba hacia abajo.** Empezá por el componente hoja.
2. **Digo "listo" cuando compila.** Compilar, pasar tests y desplegarse son tres
   cosas distintas de que **alguien lo haya mirado renderizado**.
3. **Le creo a la documentación.** Si el vault dice "completa", grepeá igual.
