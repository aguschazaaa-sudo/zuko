# ADR 008 — El esqueleto: tienda, functions, gestión y reglas, sin compilar Flutter en esta máquina

- **Fecha:** 2026-12-09
- **Estado:** aceptada en lo que decidió Agus (la gestión entra ahora; Flutter
  no se compila ni se testea acá). **Propuesta** en lo técnico: la IA propone,
  Agus aprueba.
- **Decide:** Agus

## Contexto

[ADR 001](001-forma-del-monorepo.md) fijó la forma del repo y dejó
`apps/gestion` y `packages/` con disparador. El 2026-12-09, con el esqueleto en
marcha, Agus cambió dos cosas:

1. **`apps/gestion` entra con el esqueleto**, en Flutter, y no cuando haga falta
   su primera pantalla.
2. **En esta máquina no se compila Flutter ni se corre ningún test**: "el
   buildeo de flutter es re pesado" y "la máquina no da para procesos así". `next
   build` sí se puede correr para probar, pero **en general se buildea por CD**.
3. **Los tests van en CI, con cada funcionalidad**: "testeo de ningún tipo [...]
   (al menos en local)", "si querés testear, vas a tener que montar el CI", "quiero
   que testees cuando hagas funcionalidades, pero en CI".
4. **Compilar también va en CI, sin excepción**: ni `next build`, ni `tsc`, ni
   `flutter build`. Agus no tendría que haberlo tenido que decir: "¿necesito ser
   explícito en que compilación va en CI?". Esto reemplaza el "medir `next build`"
   del plan original **y el punto 2**: el "`next build` sí se puede correr para
   probar" quedó superado.

## Decisión

| Pieza | Qué queda | Por qué |
|---|---|---|
| `apps/tienda` | `create-next-app` con App Router, TypeScript, **sin `src/`**, sin Tailwind, ESLint, npm, alias `@/*` y su `AGENTS.md` | [ADR 003](003-stack-de-la-tienda.md). El `AGENTS.md` apunta a la documentación que trae el paquete de Next, de la versión instalada |
| Estilos de la tienda | Los tokens de `zuco-paginas` en `globals.css`, tal cual; Bagel Fat One en `--font-titulo` e Inter con `next/font/google` | La skill los fija; `--font-titulo` porque Bagel está en prueba |
| Movimiento | `gsap` y `lenis`, enganchados en un solo componente (`ScrollSuave`) que monta el layout y que no hace nada con `prefers-reduced-motion` | ADR 003; el scroll de Lenis es global según `zuco-paginas`. `@gsap/react` entra con la primera animación, no antes |
| `functions/` | La plantilla oficial de `firebase-tools` 15.10.0 (TypeScript, sin lint), **Node 24**, sin ninguna function exportada | Node 24 está en GA en la CLI instalada y es el de esta máquina (24.11.1). Una function sin uso sería una puerta sin cuarto |
| `apps/gestion` | `flutter create --platforms web --no-pub`, con el contador de ejemplo reemplazado por una pantalla en español en `lib/ui/` | Se publica en Firebase Hosting ([ADR 002](002-firebase-backend-y-hosting.md)): web. `lib/ui/` es donde miden las reglas de guardia de Flutter |
| Raíz | `firebase.json` (Firestore, Storage, Functions y el Hosting de la gestión), reglas **cerradas del todo** e índices vacíos | Las reglas abiertas son la puerta de atrás de los cobros (carril D): hasta que exista la primera colección, nadie lee ni escribe |
| App Hosting | **Todavía no va en `firebase.json`** | Necesita el ID del backend, que nace con el proyecto: TODO(dato) |
| `.firebaserc` | **No existe** | El ID del proyecto lo decide Agus — TODO(dato) |
| Workspaces de npm | **No**: cada paquete con su `package-lock.json` | No hay `packages/` que enlazar. Lo deja abierto ADR 001 y se decide cuando entre `packages/` |
| Lo pesado | Compilar y testear, en `deny` de `.claude/settings.json`: `next build`, `tsc`, `npm run build`, `flutter build`, `flutter test` y los comandos de test de npm. En local queda generar archivos e instalar | Lo pidió Agus. Lo que no está en un permiso, no está |
| Lockfiles | Para agregar o cambiar una dependencia, `npm install --package-lock-only`: resuelve el lockfile sin bajar `node_modules` | Instalar entero es lo otro pesado: el primer `npm install` de functions no terminó en 300 s |
| CI | `.github/workflows/ci.yml`, que **no despliega**: el arnés de hooks en `--estricto`, compilar functions, compilar y lintear la tienda, y en la gestión `analyze`, `test` y `build web` | Los tests viven ahí (Agus). Se ve andar recién con el primer push, que se pregunta |
| Tests de la gestión | El de ejemplo de Flutter se reescribe para la pantalla de inicio; corre sólo en CI | El del contador fallaría contra la pantalla nueva |
| Flutter de la gestión (enmienda, 2026-12-09) | **CI fijo en Flutter 3.50.2**, y la UI importa `package:material_ui/material_ui.dart` (`material_ui` ^1.13.0, `sdk: ^3.13.0`, `flutter: >=3.47.0`) | La primera corrida del CI (`48401587948`) usó el estable de turno, 3.50.2, que marca como obsoleto `package:flutter/material.dart`; `flutter analyze` salió con exit 1. Agus eligió migrar. La versión se fija para que un estable nuevo no rompa el CI solo: se sube a propósito, con su tarea |
| Flutter local | **Queda en 3.41.4** (Dart 3.11.1), que no puede resolver `material_ui` | El editor marca errores en la gestión hasta que Agus actualice el SDK. No afecta a nada que corra acá: Flutter no se compila en esta máquina |
| `flutter run` | También va a `deny` | Agus, 2026-12-09: Flutter no se corre en esta máquina |
| `scripts/auditar_arranque.sh` | Cuando una ruta nombrada no existe **y git la ignora a propósito** (como `docs/privado/`, que no viaja a CI), da **aviso** y no fallo. Una ruta inventada y no ignorada sigue dando FALLO | Lo aprobó Agus. Sin esto, el job `hooks` del CI fallaría siempre: el repo es público y `docs/privado/` no se sube ([ADR 007](007-repo-publico.md)) |
| `user.email` del repo | El email personal de Agus (no se escribe acá) | Lo eligió Agus el 2026-12-09, con el repo público a la vista. Cierra el pendiente "`user.email` noreply antes del primer push" |

### Lo que la sesión no pudo aplicar: lo aplica Agus

El sistema no deja que una sesión de Claude edite `.claude/`, y el clasificador
frenó la edición de `CLAUDE.md`. Por eso **quedan pendientes, con fecha**
(2026-12-09) en el [índice](../../_index.md):

- **Las 23 entradas nuevas de `deny`** en `.claude/settings.json`. Hasta que
  Agus las aplique, "no se compila ni se testea acá" **no está impuesto por
  ningún permiso**, sólo escrito. Y, como dice la tabla de arriba, lo que no está
  en un permiso, no está.
- **La sección "Esta máquina" de `CLAUDE.md`**, que todavía dice que `next build`
  se mide cuando exista el esqueleto.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| `firebase init` | Es interactivo y pide un proyecto, que no existe. Se usó su plantilla, copiada de la CLI instalada |
| Workspaces de npm desde el día 1 | No hay nada que enlazar. Y `firebase deploy --only functions` sube sólo `functions/`: un symlink de workspace no viaja |
| Compilar o testear Flutter acá, o cualquier test en local | Agus, 2026-12-09: la máquina no da. Va por CI y CD |
| Un `npm install` en primer plano sin medir | El de `functions/` no terminó en 300 s (medido el 2026-12-09); se corre con tope o en segundo plano |
| Firebase en la gestión (`flutterfire configure`) | Necesita el proyecto: entra con el ID |
| Un `helloWorld` en functions | Capacidad declarada que nadie usa |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. No se despliega nada; las reglas cerradas no
  dejan leer, y no hay functions.
- **RAM:** no se compila acá; nada que medir. Lo único pesado que queda en
  local es instalar dependencias.
- **Minutos de CI:** cada push corre cuatro jobs (hooks, functions, tienda,
  gestión). En un repo público no escasean (a verificar,
  [ADR 007](007-repo-publico.md)).
- **Disco:** los `node_modules` de la tienda y de functions no se versionan.

## Por qué existe esto (no revertir)

Medido en esta máquina el 2026-12-09, con 2 GB de RAM libres:

- El primer `npm install` de `functions/` no terminó en 300 s y, **cortado a
  mitad de camino, dejó `node_modules` corrupto** (`google-gax` sin `.d.ts`).
  Un `npm ci` limpio después tardó 41 s. Regla: una instalación no se corta.
- `create-next-app` pasó el tope de 590 s y murió antes de generar el
  `AGENTS.md`; el `npm install` aparte de la tienda tardó 720 s. Los paquetes
  que no estaban en la caché de npm tardaron entre 2 y 6 minutos cada uno.
- Un subagente abrió doce esperas sobre la misma instalación. Lo lento se
  espera una vez, no se reintenta en paralelo.
- Desde Git Bash, el script `flutter` falla por el espacio de la ruta del SDK:
  se usa `flutter.bat` entre comillas.

De ahí sale "compilar y testear van en CI" y, para las dependencias,
`npm install --package-lock-only`. Antes de revertirlo, hay que volver a medir.

## Tareas, cada una con su contrato

Orden de abajo hacia arriba: reglas → functions → tienda → gestión.

| # | Entrega | Cómo se verifica | No toca | Estado |
|---|---|---|---|---|
| 1 | `firestore.rules` y `storage.rules` cerradas, `firestore.indexes.json` vacío | La regla de guardia `reglas-firestore` las deja pasar, y `grep -c 'if false'` da 1 en cada una | ninguna colección | **hecha** (2026-12-09): guardia exit 0 en las dos; `if false` = 1 y 1. Control: la misma regla con `if true` → exit 2 |
| 2 | `firebase.json` | `node -e "require('./firebase.json')"` no falla, y nombra `functions`, `firestore`, `storage` y `hosting` | `.firebaserc` | **hecha**: las cuatro claves. Control: un JSON roto da `SyntaxError` |
| 3 | `functions/` | `npm run build` en `functions/` deja `lib/index.js` (antes de la decisión 4; desde ahí, en CI) | el deploy | **hecha**: exit 0 tras `npm ci` limpio (41 s). El primer `npm install` lo cortó el tope de 300 s y dejó `node_modules` corrupto (`google-gax` sin `.d.ts`): **nunca se corta una instalación a mitad de camino** |
| 4 | `apps/tienda`: tokens, fuentes, `ScrollSuave`, layout y página | Las dependencias y la forma, con grep; **la compilación, en CI** | cobros, datos | **hecha sin compilar**: `next`, `gsap` y `lenis` están; sin Tailwind ni `src/`; el layout abre `ScrollSuave`. `create-next-app` pasó el tope de 590 s y quedó cortado: `npm install` aparte, 720 s. El `AGENTS.md` es el bloque oficial copiado de `node_modules/next/dist/docs/app/guides/ai-agents.md` (16.5.1) |
| 5 | `apps/gestion` | Están `pubspec.yaml`, `lib/main.dart` y `lib/ui/`; **no se compila** | Firebase | **hecha sin compilar**: sólo web (no hay `android/`, `ios/`, etc.); `main.dart` abre `PantallaInicio`; el test la monta y corre en CI. Sin `pubspec.lock` (no hubo `pub get`). En Git Bash, el script `flutter` falla por el espacio de la ruta del SDK: se llama a `flutter.bat` entre comillas, y un argumento con espacios igual lo rompe |
| 6 | CI | El YAML parsea; después del push (que se pregunta), la lista de jobs de la corrida, todos `success` y ninguno `skipped` | el deploy | **corrió una vez, con un fallo** (2026-12-09, corrida `48401587948` sobre `4eea6e7`): `hooks`, `functions` y `tienda` en `success`. La tienda hizo `npm ci` (345 paquetes) en 7 s, lint sin problemas y `next build` compilado en 1,8 s, con `/` estática. `gestion` dio `failure` en `flutter analyze` (el `material.dart` obsoleto en 3.50.2): ni el test ni el build web llegaron a correr. Arreglo: la enmienda "Flutter de la gestión", arriba. **Hecha** con la corrida `48403584129` sobre `82725aa`: los cuatro jobs y todos sus pasos en `success`, ninguno `skipped`. Gestión con Flutter 3.50.2 y `material_ui` 1.13.0: "No issues found!", "1 test passed" y compilación web de `lib/main.dart` en 33,6 s. Tienda compilada en 2,3 s, con `/` estática |
| 7 | Guardia, `deny` y arnés | `probar_hooks.sh --estricto` con 0 fallos; `ui-sin-datos`, `solo-servidor`, `reglas-firestore` y `ui-chica` aplican a archivos reales | — | **a medias**. Guardia: entraron las reglas de Flutter, `ui-sin-datos-gestion` y `ui-chica`, sobre `apps/gestion/lib/ui/`. Arnés (2026-12-09): **74 ok · 0 fallos · 5 avisos**; los avisos son reglas sin archivos en git porque todavía no hay commit. Control negativo: sin el `pasa` de la regla nueva, el arnés falla. `--estricto`: pendiente, lo corre el hilo al stagear. `deny`: **sin aplicar**, ver abajo |

## Cómo se verifica

- Los comandos de "Cómo se verifica" de [ADR 001](001-forma-del-monorepo.md) y
  [ADR 003](003-stack-de-la-tienda.md), corridos sobre el esqueleto.
- **Positivo:** `git ls-files apps/gestion/lib` lista `main.dart`.
- **Negativo:** `ls .firebaserc` falla; `grep -rn "if true" firestore.rules
  storage.rules` no devuelve nada.

## ⚠️ EXTRAPOLADO

- Que App Hosting construya `apps/tienda` con `rootDir` y su propio lockfile no
  se probó: se verifica con el primer backend ([ADR 002](002-firebase-backend-y-hosting.md)).
