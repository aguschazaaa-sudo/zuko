# Cambios al kit `arranque` encontrados en Zuco (2026-12-09)

Este archivo vuelve al kit. Cada entrada dice el archivo, la línea en la
plantilla del kit (`plantillas/hooks/` o `plantillas/scripts/`), qué se cambió
y por qué. Las líneas "en Zuco" son las de `scripts/hooks/` de este repo.

Lo que es adaptación del proyecto (las rutas de `configuracion.sh` y las
reglas de `guardia.reglas.sh`) no va acá. Sí van los defectos de las
plantillas que esa adaptación dejó a la vista.

## Arreglados

### a) `probar_hooks.sh`: mktemp vacío borraba el repo
- **Kit:** líneas 32-34. **En Zuco:** 31-47.
- **Qué:** si `mktemp` falla, `TMP` queda vacío; `cd ""` no falla en bash 5.2
  (se queda en la raíz del repo, adonde el script ya hizo `cd`), `pwd -P`
  devuelve el repo y el `trap 'rm -rf "$TMP"' EXIT` lo borra entero.
- **Arreglo:** se corta antes del trap si `TMP` está vacío o no es un
  directorio, y de nuevo después de resolverlo con `pwd -P` si quedó vacío,
  es `/`, o es el repo o una carpeta que lo contiene.
- **Probado:** con un `mktemp` falso que falla y con uno que devuelve la raíz
  del repo, sobre una copia del repo con un archivo canario. En los dos casos el
  arnés corta con exit 1 y el canario sigue ahí.

### b) `cierre.sh`: `git status` reescribía `.git/index`
- **Kit:** línea 34. **En Zuco:** 39.
- **Qué:** `git status` a secas refresca el index y lo reescribe (toma
  `.git/index.lock`) cuando encuentra datos de stat vencidos. Un hook `Stop`
  que corre en cada turno escribía `.git/` y competía por el lock con un
  `git commit` de la persona (principio A6).
- **Arreglo:** `git --no-optional-locks -C "$RAIZ" status ...`.

### b') `probar_hooks.sh`: el control del cksum del index no medía nada
- **Kit:** líneas 343-352 y 373-376. **En Zuco:** 400-413 y 436-450.
- **Qué:** el control comparaba el cksum de `.git/index` antes y después del
  hook, pero el index ya estaba fresco (recién commiteado y refrescado por la
  primera corrida del hook), así que ningún `git status` lo reescribía. Medido:
  con el `git status` a secas, el control daba verde igual.
- **Arreglo:** (1) `touch -t 200101010000 LEEME` deja el stat vencido antes de
  tomar el cksum, que ahora se toma ANTES de la primera corrida del hook;
  (2) control positivo del control: con otra fecha vencida, un
  `GIT_OPTIONAL_LOCKS=1 git status` tiene que cambiar el cksum; si no, el
  control es ciego y falla.
- **Probado por mutación:** sin `--no-optional-locks` en `cierre.sh`, el arnés
  da `FALLO cierre.sh ESCRIBIÓ en git`.

### b'') `probar_hooks.sh`: el detector de "un hook escribe git" no veía opciones globales
- **Kit:** línea 385. **En Zuco:** 459-467.
- **Qué:** el patrón sólo admitía `git -C x <verbo>`. Con el arreglo b), un
  `git --no-optional-locks -C x commit` se le escapaba.
- **Arreglo:** admite cualquier cantidad de opciones globales (`--x`, `-C x`,
  `-c k=v`) entre `git` y el verbo, con su propio control: tiene que ver dos
  escrituras de ejemplo y no ver el `status` de `cierre.sh`.

### c) `gate-de-contexto.sh`: adentro de un subagente no veía lo que el subagente leyó
- **Kit:** líneas 38-45. **En Zuco:** 38-67.
- **Qué:** `transcript_path` es el de la sesión principal también adentro de
  un subagente. Las lecturas del subagente están en
  `<transcript_path sin .jsonl>/subagents/agent-<agent_id>.jsonl`, observado
  en esta máquina el 2026-12-09
  (`...\7a4e5c6d-...\subagents\agent-a305a95d7a94ba956.jsonl`, con el mismo
  formato `"name":"Read","input":{"file_path":...`). Un subagente que sí leyó
  el índice quedaba frenado igual.
- **Arreglo:** si la entrada trae `agent_id`, se busca la lectura en los dos
  archivos. El `agent_id` sólo se usa si es `[A-Za-z0-9_-]+` (va a una ruta).
- **Arnés (en Zuco 201-226):** tres casos nuevos. Bloquea: el subagente no
  leyó, ni la sesión principal. Pasa: el subagente leyó en su transcript. Bloquea:
  el índice lo leyó OTRO subagente.
- **Probado por mutación:** con `subagentes/` en vez de `subagents/`, el arnés
  da `FALLO subagente que leyó el índice en SU transcript: pasa`.

### d) `_comun.sh`: `RAIZ` con barras invertidas
- **Kit:** línea 31. **En Zuco:** 30-37.
- **Qué:** en Windows `CLAUDE_PROJECT_DIR` llega como `C:\Users\...\proy`, y
  cada ruta armada desde `RAIZ` (bandera del gate, memo del cierre, carpetas de
  consumidores) quedaba mezclada (`C:\...\proy/.claude/.contexto-ok`), mientras
  que `leer_ruta` ya normalizaba `file_path` a `/`.
- **Arreglo:** `RAIZ` pasa por el mismo `tr '\\' '/' | tr -s '/'` y pierde
  la barra final.

### e) `probar_hooks.sh`: validación de JSON con python3 primero
- **Kit:** líneas 76-86. **En Zuco:** 88-104.
- **Qué:** en Windows `python3` es el alias de la Store. Sin Python instalado
  falla siempre, y el arnés diría "JSON inválido". Con Python instalado, lee
  stdin en cp1252: medido en esta máquina, `sys.stdin.encoding` da cp1252
  (con surrogateescape), así que valida bytes mal decodificados.
- **Arreglo:** node primero. Si se cae a python3, tiene que andar de verdad
  (`python3 -c pass`) y leer `sys.stdin.buffer` como UTF-8.

### f1) `auditar_arranque.sh`: el mismo bug de e)
- **Kit:** líneas 98-106. **En Zuco:** 98-108.
- **Qué:** valida `settings.json` con el primer intérprete que encuentra y
  prueba python3 primero, con `open()` en la codificación del sistema (cp1252):
  un `statusMessage` con acentos, o el alias vacío de la Store, da un falso
  "settings.json no es JSON válido".
- **Arreglo:** orden node → python3 (si anda; con `encoding="utf-8"`) → jq.

### f2) `quien-lo-abre.sh` y `probar_hooks.sh`: el control de punto de entrada podía pasar sin medir nada
- **Kit:** `quien-lo-abre.sh` línea 30 y `probar_hooks.sh` 330-334.
  **En Zuco:** `quien-lo-abre.sh` 30-34 y `probar_hooks.sh` 372-392.
- **Qué:** el control arma el fixture con `ejemplo_de_glob` del primer
  `PUNTOS_DE_ENTRADA`. Con un glob de extensión libre (`.../page.*`) el ejemplo
  sale `page.x`, que el hook saltea por la extensión, no por ser punto de
  entrada: el control daba verde sin medir. Y no tenía control negativo: el
  glob de la plantilla, `*/app/*page.tsx`, también calla a `homepage.tsx`.
- **Arreglo:** con `HOOKS_DEPURAR`, el hook dice `punto de entrada` por stderr
  cuando saltea por eso, y el arnés exige ese motivo. Control negativo nuevo: un
  vecino de código cuyo nombre termina igual (`homepage.ts`) tiene que
  avisar.

### f3) `probar_hooks.sh`: ruido de autocrlf en la salida
- **Kit:** líneas 345-346. **En Zuco:** 403-404.
- **Qué:** con `core.autocrlf=true` global (esta máquina), el `git add` del
  repo de prueba imprime `warning: ... LF will be replaced by CRLF` en medio
  de los resultados.
- **Arreglo:** `-c core.autocrlf=false` en el `add` y el `commit` del repo
  de prueba.

## Defectos de las plantillas de proyecto (se corrigieron al adaptarlas)

- `configuracion.sh` línea 37: `'*/app/*page.tsx' '*/app/*layout.tsx'` también
  toma `homepage.tsx` o `mainlayout.tsx` como puntos de entrada. En Zuco cada
  nombre va después de una barra (`.../app/page.*|.../app/*/page.*`), y f2) lo
  prueba.
- `guardia.reglas.sh` línea 49 (`ui-sin-datos`): `^import .*(...)` no ve el
  `} from '...'` de un import de varias líneas ni los `import()` dinámicos. En
  Zuco el patrón mira el especificador después de `from`, `import`, `import(`
  y `require(`.
- `guardia.reglas.sh` línea 58 (`solo-servidor`): `from ['"](firebase-admin...`
  no ve `require(`/`import()`. Y la regla aplicada a todos los archivos de una
  carpeta bloquearía `package.json`, que TIENE que declarar `firebase-admin`. En
  Zuco busca el nombre del paquete en cualquier parte de la línea y mira sólo
  archivos de código.

## Anotados, sin arreglar (dudosos)

1. **`gate-de-contexto.sh`, el patrón del Read no está anclado al repo.** Leer
   `docs/vault/_index.md` de OTRO proyecto en la misma sesión destraba el gate.
   Anclarlo a `RAIZ` choca con la mayúscula de la unidad: en esta máquina
   conviven `C:\` y `c:\` (ver `~/.claude/projects/c--Users-...`).
2. **`gate-de-contexto.sh`, Bash con la ruta entre comillas.** En el transcript,
   `cat "C:/.../docs/vault/_index.md"` queda como `cat \"C:/...` y
   `[^\"|;&]*` corta en la comilla escapada: no cuenta como lectura. Falla
   cerrado (pide un Read), así que no deja pasar nada que no deba.
3. **`gate-de-contexto.sh`, escape incompleto de `INDICE_VAULT`.** Escapa
   `. [ * ^ $`, pero no `+ ? ( ) { } |`. Con `_index.md` no importa.
4. **Globs sin anclar a la raíz** (`RUTAS_CODIGO` y las reglas). Los globs
   empiezan con `*/`, así que una ruta de otro repo editada desde esta sesión
   (`.../otro/apps/x.ts`) también entra. Mismo problema de mayúsculas que el 1.
5. **`probar_hooks.sh`, la cobertura usa `git ls-files`.** Un archivo nuevo
   que todavía no se agregó al índice de git no cuenta: el aviso dice "no aplica
   a ningún archivo" aunque ya exista. `--others --exclude-standard` lo
   incluiría. En CI da lo mismo.
6. **`cierre.sh` no mira `stop_hook_active`.** Si Claude reacciona al aviso
   cambiando el árbol, el próximo `Stop` ve otra huella y vuelve a avisar.
   Puede encadenar unos turnos. No lo verifiqué en vivo.
7. **`quien-lo-abre.sh`.** Usa `grep -w` con regex, no `-F`: un `$` en un
   identificador de TS es un ancla. Y `DIRS_CONSUMIDORES` sólo toma carpetas:
   un consumidor en un archivo suelto en la raíz de la app (`middleware.ts`,
   `instrumentation.ts`) no se busca y el símbolo sale "huérfano".
8. **`guardia.sh`, `tope` cuenta con `wc -l`.** Un archivo sin salto de línea
   final cuenta una línea menos.
