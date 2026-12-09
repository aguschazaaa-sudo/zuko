#!/bin/bash
# probar_hooks.sh — que cada hook mida lo que dice medir.
#
# Uso:  bash scripts/hooks/probar_hooks.sh              (local, segundos)
#       bash scripts/hooks/probar_hooks.sh --estricto   (CI: una regla que no
#                                                         aplica a nada, falla)
#
# ===========================================================================
# POR QUÉ EXISTE
#
# En PadelPunilla el gate del vault fue un no-op durante meses y nadie lo notó.
# En bouquet, una mudanza de carpetas dejó dos hooks midiendo nada ("un hook
# que no aplica no falla: pasa"), y cuatro avisos SOFT salían por un canal que
# el modelo no lee — con el arnés en verde, porque miraba la salida y no el
# canal. Una verificación que no se puede correr no se corre; una que mide lo
# que el hook EMITE en vez de lo que el modelo RECIBE, confirma cualquier cosa.
#
# Cada caso tiene su par: un control positivo (algo que TIENE que pasar) y uno
# negativo (algo parecido que NO tiene que pasar). Sin el negativo, un hook
# roto que bloquea todo pasaría por hook que anda.
# ===========================================================================
#
# Compatible con bash 3.2 (macOS). Usa python3, node o jq para validar JSON si
# hay alguno; si no hay ninguno, lo avisa en vez de dar el JSON por bueno.

set -u
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 1
REPO="$(pwd -P)"
HOOKS="$REPO/scripts/hooks"
ESTRICTO=0; [ "${1:-}" = "--estricto" ] && ESTRICTO=1

# El trap de abajo hace `rm -rf "$TMP"`. Si mktemp falla, TMP queda vacío;
# `cd ""` NO falla (bash 5.2: se queda donde está, que es la raíz del repo),
# `pwd -P` devuelve el repo, y el trap lo borraría entero. Se corta ANTES del
# trap si TMP no es un directorio que exista, o si es el repo o lo contiene.
TMP="$(mktemp -d 2>/dev/null || mktemp -d -t hooks 2>/dev/null)"
if [ -z "$TMP" ] || [ ! -d "$TMP" ]; then
  echo "probar_hooks: mktemp no creó un directorio temporal; no sigo." >&2; exit 1
fi
TMP="$(cd "$TMP" && pwd -P)"          # absoluto y real (macOS: /var -> /private/var)
case "$REPO/" in
  "$TMP"/*) TMP="" ;;                 # TMP es el repo o una carpeta que lo contiene
esac
if [ -z "$TMP" ] || [ "$TMP" = / ] || [ ! -d "$TMP" ]; then
  echo "probar_hooks: el directorio temporal no es seguro para borrar; no sigo." >&2; exit 1
fi
trap 'rm -rf "$TMP"' EXIT
PROY="$TMP/proyecto"                  # el proyecto falso donde viven los fixtures
mkdir -p "$PROY"
export CLAUDE_PROJECT_DIR="$PROY"

# Las funciones y la configuración reales, para no reescribirlas acá.
# shellcheck source=_comun.sh
. "$HOOKS/_comun.sh"

OK=0; FALLOS=0; AVISOS=0
ok()    { printf '  ok     %s\n' "$1"; OK=$((OK + 1)); }
fallo() { printf '  FALLO  %s\n' "$1"; [ -n "${2:-}" ] && printf '         %s\n' "$2"; FALLOS=$((FALLOS + 1)); }
aviso() { printf '  aviso  %s\n' "$1"; AVISOS=$((AVISOS + 1)); }
titulo(){ printf '\n=== %s ===\n' "$1"; }

# fixture <ruta-relativa> <contenido | @lineas:N>   -> imprime la ruta absoluta
fixture() {
  local abs="$PROY/$1" n i
  mkdir -p "$(dirname "$abs")"
  case "$2" in
    @lineas:*)
      n="${2#@lineas:}"; : > "$abs"; i=1
      while [ "$i" -le "$n" ]; do printf '// linea %s\n' "$i" >> "$abs"; i=$((i + 1)); done ;;
    *) printf '%s\n' "$2" > "$abs" ;;
  esac
  printf '%s' "$abs"
}

# entrada <ruta-absoluta> [transcript]  -> el JSON que manda Claude Code
entrada() {
  printf '{"session_id":"prueba","transcript_path":"%s","hook_event_name":"X","tool_name":"Write","tool_input":{"file_path":"%s","content":"x"}}' \
    "${2:-}" "$1"
}

# correr <hook> <json>  -> CODIGO, SALIDA (stdout), ERROR (stderr), POR SEPARADO
correr() {
  printf '%s' "$2" | bash "$HOOKS/$1" > "$TMP/.salida" 2> "$TMP/.error"
  CODIGO=$?
  SALIDA=$(cat "$TMP/.salida"); ERROR=$(cat "$TMP/.error")
}

# json_valido <texto>  -> 0 válido, 1 inválido, 2 no hay con qué validar
# node primero: en Windows `python3` puede ser el alias de la Store (sin
# Python detrás falla siempre, y el arnés daría "JSON inválido"), y con
# Python detrás lee stdin en cp1252. Si se usa python3, que lea bytes UTF-8
# y que ande de verdad (`-c pass`), no que sólo exista en el PATH.
json_valido() {
  if command -v node >/dev/null 2>&1; then
    printf '%s' "$1" | node -e 'JSON.parse(require("fs").readFileSync(0,"utf8"))' 2>/dev/null
  elif command -v python3 >/dev/null 2>&1 && python3 -c pass >/dev/null 2>&1; then
    printf '%s' "$1" | python3 -c 'import json,sys; json.loads(sys.stdin.buffer.read().decode("utf-8"))' 2>/dev/null
  elif command -v jq >/dev/null 2>&1; then
    printf '%s' "$1" | jq -e . >/dev/null 2>&1
  else
    return 2
  fi
}

# aviso_llega <descripcion> <texto-esperado>
# El aviso tiene que llegar por el canal que Claude lee: JSON válido en stdout
# con hookSpecificOutput.additionalContext, y exit 0.
aviso_llega() {
  if [ "$CODIGO" -ne 0 ]; then fallo "$1" "exit $CODIGO (un aviso no bloquea)"; return; fi
  case "$SALIDA" in
    '{"hookSpecificOutput":'*'"additionalContext":"'*) ;;
    *) fallo "$1" "no salió por additionalContext; Claude no lo vería. stdout: ${SALIDA:0:80}"; return ;;
  esac
  json_valido "$SALIDA"; local v=$?
  if [ "$v" -eq 1 ]; then fallo "$1" "el JSON es inválido: el harness lo descartaría"; return; fi
  [ "$v" -eq 2 ] && aviso "no hay python3/node/jq: no pude validar el JSON de '$1'"
  case "$SALIDA" in
    *"$2"*) ok "$1" ;;
    *) fallo "$1" "el aviso no menciona '$2'" ;;
  esac
}

# callado <descripcion>  -> exit 0 y nada en stdout ni stderr
callado() {
  if [ "$CODIGO" -eq 0 ] && [ -z "$SALIDA" ] && [ -z "$ERROR" ]; then ok "$1"
  else fallo "$1" "esperaba silencio; exit $CODIGO, stdout '${SALIDA:0:60}', stderr '${ERROR:0:60}'"; fi
}

# ejemplo_de_glob <glob>  -> una ruta relativa concreta que lo matchea
ejemplo_de_glob() {
  local g="${1%%|*}"
  g="${g//\*/x}"
  printf '%s' "${g#/}"
}

# ---------------------------------------------------------------------------
titulo "_comun.sh: lectura de rutas y escape JSON"

GOT=$(leer_ruta '{"tool_input":{"file_path":"C:\\Users\\ana\\proy\\src\\x.ts"}}')
[ "$GOT" = "C:/Users/ana/proy/src/x.ts" ] && ok "ruta de Windows se normaliza a barras" \
  || fallo "ruta de Windows se normaliza a barras" "dio '$GOT'"

ORIG=$(printf 'dijo "hola" en C:\\ruta\ny\tsiguió')
ESC="{\"a\":\"$(json_texto "$ORIG")\"}"
json_valido "$ESC"; V=$?
if [ "$V" -eq 0 ]; then ok "comillas, barras invertidas, saltos y tabs producen JSON válido"
elif [ "$V" -eq 2 ]; then aviso "sin validador de JSON: no pude probar json_texto"
else fallo "comillas, barras invertidas, saltos y tabs producen JSON válido" "$ESC"; fi

# ---------------------------------------------------------------------------
titulo "gate-de-contexto: lo mide en el transcript, no lo pregunta"

CODIGO_REL=$(ejemplo_de_glob "${RUTAS_CODIGO[0]}")
ARCH=$(fixture "$CODIGO_REL" "const x = 1;")
DOC=$(fixture "docs/nota.md" "una nota")
T="$TMP/transcript.jsonl"
INDICE_ABS="$PROY/$INDICE_VAULT"
rm -f "$BANDERA_CONTEXTO"

: > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
if [ "$CODIGO" -eq 2 ] && printf '%s' "$ERROR" | grep -qF "$INDICE_VAULT"; then
  ok "código sin haber leído el índice: bloquea y dice qué leer"
else fallo "código sin haber leído el índice: bloquea y dice qué leer" "exit $CODIGO"; fi

correr gate-de-contexto.sh "$(entrada "$DOC" "$T")"
[ "$CODIGO" -eq 0 ] && ok "un archivo fuera de RUTAS_CODIGO pasa libre" \
  || fallo "un archivo fuera de RUTAS_CODIGO pasa libre" "exit $CODIGO"

printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Read","input":{"file_path":"%s"}}]}}\n' "$INDICE_ABS" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 0 ] && ok "Read del índice en el transcript: pasa" \
  || fallo "Read del índice en el transcript: pasa" "exit $CODIGO — ¿cambió el formato del transcript? Ver el patrón en gate-de-contexto.sh"

printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Read","input":{"file_path":"%s/README.md"}}]}}\n' "$PROY" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 2 ] && ok "Read de OTRO archivo no cuenta como haber leído el índice" \
  || fallo "Read de OTRO archivo no cuenta como haber leído el índice" "exit $CODIGO"

printf '{"type":"user","message":{"content":"leé %s antes de seguir"}}\n' "$INDICE_VAULT" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 2 ] && ok "que alguien NOMBRE el índice en un mensaje no es leerlo" \
  || fallo "que alguien NOMBRE el índice en un mensaje no es leerlo" "exit $CODIGO"

printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"cat %s | head -80"}}]}}\n' "$INDICE_VAULT" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 0 ] && ok "leerlo por Bash también cuenta" \
  || fallo "leerlo por Bash también cuenta" "exit $CODIGO"

printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"echo revisar %s mas tarde"}}]}}\n' "$INDICE_VAULT" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 2 ] && ok "un comando que sólo NOMBRA el índice no cuenta como leerlo" \
  || fallo "un comando que sólo NOMBRA el índice no cuenta como leerlo" "exit $CODIGO"

WIN=$(printf 'C:/proy/%s' "$INDICE_VAULT" | sed 's#/#\\\\#g')
printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Read","input":{"file_path":"%s"}}]}}\n' "$WIN" > "$T"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 0 ] && ok "transcript de Windows (barras invertidas): pasa" \
  || fallo "transcript de Windows (barras invertidas): pasa" "exit $CODIGO"

# Subagentes: transcript_path es el de la sesión principal; lo que leyó el
# subagente está en <sesión>/subagents/agent-<agent_id>.jsonl.
TS="$TMP/sesion.jsonl"; SUB="$TMP/sesion/subagents"; mkdir -p "$SUB"
: > "$TS"
# entrada_sub <ruta> <agent_id>  -> el JSON de un Write adentro de un subagente
entrada_sub() {
  printf '{"session_id":"prueba","transcript_path":"%s","agent_id":"%s","agent_type":"general-purpose","hook_event_name":"PreToolUse","tool_name":"Write","tool_input":{"file_path":"%s","content":"x"}}' \
    "$TS" "$2" "$1"
}
LEE_INDICE=$(printf '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Read","input":{"file_path":"%s"}}]}}' "$INDICE_ABS")

: > "$SUB/agent-a1b2c3.jsonl"
correr gate-de-contexto.sh "$(entrada_sub "$ARCH" a1b2c3)"
[ "$CODIGO" -eq 2 ] && ok "subagente que no leyó el índice (ni la sesión principal): bloquea" \
  || fallo "subagente que no leyó el índice (ni la sesión principal): bloquea" "exit $CODIGO"

printf '%s\n' "$LEE_INDICE" > "$SUB/agent-a1b2c3.jsonl"
correr gate-de-contexto.sh "$(entrada_sub "$ARCH" a1b2c3)"
[ "$CODIGO" -eq 0 ] && ok "subagente que leyó el índice en SU transcript: pasa" \
  || fallo "subagente que leyó el índice en SU transcript: pasa" "exit $CODIGO — ¿mira <sesión>/subagents/agent-<agent_id>.jsonl?"

correr gate-de-contexto.sh "$(entrada_sub "$ARCH" otro9)"
[ "$CODIGO" -eq 2 ] && ok "lo que leyó OTRO subagente no cuenta" \
  || fallo "lo que leyó OTRO subagente no cuenta" "exit $CODIGO"
rm -rf "$TMP/sesion" "$TS"

# ---------------------------------------------------------------------------
titulo "bandera: UNA sola ruta entre quien la lee y quien la borra (el bug de PadelPunilla)"

: > "$T"
mkdir -p "$(dirname "$BANDERA_CONTEXTO")"; : > "$BANDERA_CONTEXTO"
correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 0 ] && ok "con la bandera puesta, el gate deja pasar" \
  || fallo "con la bandera puesta, el gate deja pasar" "exit $CODIGO"

correr inicio.sh '{"hook_event_name":"SessionStart","source":"startup"}'
if [ ! -e "$BANDERA_CONTEXTO" ] && printf '%s' "$SALIDA" | grep -qF "$INDICE_VAULT"; then
  ok "inicio.sh borra la bandera y orienta (en SessionStart el stdout sí llega)"
else fallo "inicio.sh borra la bandera y orienta" "bandera: $( [ -e "$BANDERA_CONTEXTO" ] && echo sigue || echo borrada ), stdout: ${SALIDA:0:60}"; fi

correr gate-de-contexto.sh "$(entrada "$ARCH" "$T")"
[ "$CODIGO" -eq 2 ] && ok "después de inicio.sh el gate vuelve a frenar" \
  || fallo "después de inicio.sh el gate vuelve a frenar" "exit $CODIGO — la bandera que se borra no es la que se lee"

# ---------------------------------------------------------------------------
titulo "guardia: cada regla de guardia.reglas.sh con su par de controles"

R_IDS=(); R_INC=(); R_EXC=()
E_ESP=(); E_ID=(); E_RUTA=(); E_CONT=()
prohibir() { R_IDS+=("$1"); R_INC+=("$2"); R_EXC+=("$3"); }
tope()     { R_IDS+=("$1"); R_INC+=("$2"); R_EXC+=("$3"); }
bloquea()  { E_ESP+=(2); E_ID+=("$1"); E_RUTA+=("$2"); E_CONT+=("$3"); }
pasa()     { E_ESP+=(0); E_ID+=("$1"); E_RUTA+=("$2"); E_CONT+=("$3"); }
# shellcheck source=guardia.reglas.sh
. "$HOOKS/guardia.reglas.sh"

if [ ${#R_IDS[@]} -eq 0 ]; then
  aviso "guardia.reglas.sh no declara ninguna regla"
fi

i=0
while [ "$i" -lt ${#E_ID[@]} ]; do
  id="${E_ID[$i]}"; esp="${E_ESP[$i]}"
  conocida=0; for r in "${R_IDS[@]:-}"; do [ "$r" = "$id" ] && conocida=1; done
  if [ "$conocida" -eq 0 ]; then
    fallo "[$id] ejemplo de una regla que no existe" "¿error de tipeo en el id?"
    i=$((i + 1)); continue
  fi
  F=$(fixture "${E_RUTA[$i]}" "${E_CONT[$i]}")
  correr guardia.sh "$(entrada "$F")"
  if [ "$esp" -eq 2 ]; then
    if [ "$CODIGO" -eq 2 ] && printf '%s' "$ERROR" | grep -qF "[$id]"; then
      ok "[$id] bloquea ${E_RUTA[$i]}"
    else fallo "[$id] tenía que bloquear ${E_RUTA[$i]}" "exit $CODIGO; stderr: ${ERROR:0:120}"; fi
  else
    if [ "$CODIGO" -eq 0 ]; then ok "[$id] deja pasar ${E_RUTA[$i]}"
    else fallo "[$id] tenía que dejar pasar ${E_RUTA[$i]}" "lo bloqueó: ${ERROR:0:160}"; fi
  fi
  rm -f "$F"
  i=$((i + 1))
done

# Cada regla con su par, y cada regla aplicada a algo real.
if [ -d "$REPO/.git" ] && command -v git >/dev/null 2>&1; then
  ARCHIVOS=$(git -C "$REPO" ls-files 2>/dev/null)
else
  ARCHIVOS=$(cd "$REPO" && find . -type f -not -path './.git/*' -not -path '*/node_modules/*' | sed 's#^\./##')
fi

j=0
while [ "$j" -lt ${#R_IDS[@]} ]; do
  id="${R_IDS[$j]}"; pos=0; neg=0; k=0
  while [ "$k" -lt ${#E_ID[@]} ]; do
    if [ "${E_ID[$k]}" = "$id" ]; then
      [ "${E_ESP[$k]}" -eq 2 ] && pos=$((pos + 1)) || neg=$((neg + 1))
    fi
    k=$((k + 1))
  done
  [ "$pos" -gt 0 ] || fallo "[$id] no tiene ningún 'bloquea' (control positivo)"
  [ "$neg" -gt 0 ] || fallo "[$id] no tiene ningún 'pasa' (control negativo)"

  n=0
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if coincide "$REPO/$f" "${R_INC[$j]}"; then
      [ -n "${R_EXC[$j]}" ] && coincide "$REPO/$f" "${R_EXC[$j]}" && continue
      n=$((n + 1))
    fi
  done <<< "$ARCHIVOS"
  if [ "$n" -eq 0 ]; then
    if [ "$ESTRICTO" -eq 1 ]; then
      fallo "[$id] no aplica a NINGÚN archivo del repo" "¿cambió la estructura? Un hook que no aplica no falla: pasa."
    else
      aviso "[$id] no aplica a ningún archivo del repo todavía (con --estricto, falla)"
    fi
  fi
  j=$((j + 1))
done

# ---------------------------------------------------------------------------
titulo "quien-lo-abre: avisa por el canal que Claude lee"

# Con HOOKS_DEPURAR el hook dice por stderr qué símbolos juzgó. Así un
# silencio se puede distinguir de "no extraje nada": la primera versión de
# este hook no extraía ningún símbolo de TypeScript, y sus dos controles
# negativos pasaban igual, por el motivo equivocado.
export HOOKS_DEPURAR=1

# miro_y_callo <descripcion> <simbolo>  -> lo juzgó y no avisó
miro_y_callo() {
  if [ "$CODIGO" -eq 0 ] && [ -z "$SALIDA" ] && printf '%s' "$ERROR" | grep -qw -- "$2"; then ok "$1"
  else fallo "$1" "exit $CODIGO; stdout '${SALIDA:0:60}'; juzgados: '${ERROR:0:80}'"; fi
}

B="${DIRS_CONSUMIDORES[0]}"
F=$(fixture "$B/pruebaqla/huerfano.ts" "export function sinNadieQueLaUse() {}")
correr quien-lo-abre.sh "$(entrada "$F")"
aviso_llega "TS sin consumidor: avisa" "sinNadieQueLaUse"

F=$(fixture "$B/pruebaqla/usada.ts" "export const laUsanAfuera = 1;")
fixture "$B/pruebaqla/consumidor.ts" "import { laUsanAfuera } from './usada';" > /dev/null
correr quien-lo-abre.sh "$(entrada "$F")"
miro_y_callo "TS con consumidor: lo juzga y calla" "laUsanAfuera"

F=$(fixture "$B/pruebaqla/solo.ts" "export class SoloLaUsaSuTest {}")
fixture "$B/pruebaqla/solo.test.ts" "new SoloLaUsaSuTest();" > /dev/null
correr quien-lo-abre.sh "$(entrada "$F")"
aviso_llega "usado SÓLO por su test: avisa (escrito, no entregado)" "SoloLaUsaSuTest"

F=$(fixture "$B/pruebaqla/a/index.ts" "export const deIndexA = 1;")
fixture "$B/pruebaqla/b/index.ts" "import { deIndexA } from '../a';" > /dev/null
correr quien-lo-abre.sh "$(entrada "$F")"
miro_y_callo "consumidor con el MISMO nombre de archivo cuenta (se excluye por inodo, no por nombre)" "deIndexA"

F=$(fixture "$B/pruebaqla/tarjeta.dart" "class TarjetaHuerfana extends StatelessWidget {}")
correr quien-lo-abre.sh "$(entrada "$F")"
aviso_llega "Dart sin consumidor: avisa" "TarjetaHuerfana"

F=$(fixture "$B/pruebaqla/servicio.py" "def calcular_envio_huerfano():")
correr quien-lo-abre.sh "$(entrada "$F")"
aviso_llega "Python sin consumidor: avisa" "calcular_envio_huerfano"

F=$(fixture "$B/pruebaqla/privado.py" "def _solo_interna():")
correr quien-lo-abre.sh "$(entrada "$F")"
if [ "$CODIGO" -eq 0 ] && [ -z "$SALIDA" ] && ! printf '%s' "$ERROR" | grep -q "_solo_interna"; then
  ok "Python privado (_nombre): no se juzga"
else fallo "Python privado (_nombre): no se juzga" "stdout '${SALIDA:0:60}'; juzgados: '${ERROR:0:80}'"; fi

F=$(fixture "$B/pruebaqla/repo.go" "func GuardarHuerfano() {}")
correr quien-lo-abre.sh "$(entrada "$F")"
aviso_llega "Go exportado sin consumidor: avisa" "GuardarHuerfano"

if [ ${#PUNTOS_DE_ENTRADA[@]} -gt 0 ]; then
  # El silencio tiene que ser POR ser punto de entrada: con un glob como
  # 'page.*' el ejemplo sale 'page.x', que el hook saltea por la extensión, y
  # el control pasaría sin medir nada. Con HOOKS_DEPURAR el hook dice el motivo.
  EJ=$(ejemplo_de_glob "${PUNTOS_DE_ENTRADA[0]}")
  F=$(fixture "$EJ" "export default function PaginaPorConvencion() {}")
  correr quien-lo-abre.sh "$(entrada "$F")"
  if [ "$CODIGO" -eq 0 ] && [ -z "$SALIDA" ] && [ "$ERROR" = "punto de entrada" ]; then
    ok "punto de entrada (lo abre el framework): no se juzga"
  else fallo "punto de entrada (lo abre el framework): no se juzga" "exit $CODIGO; stdout '${SALIDA:0:60}'; stderr '${ERROR:0:80}'"; fi

  # Control negativo: un archivo de código al lado, cuyo nombre TERMINA igual
  # (homepage.tsx junto a page.tsx), sí se juzga. Un glob '*page.tsx' lo
  # tomaría por punto de entrada y lo callaría.
  B_EJ=$(basename "$EJ"); EXT="${B_EJ##*.}"
  case "$EXT" in ts|tsx|js|jsx|mjs|cjs|dart|py|go|kt|java|swift|cs|scala|rs) ;; *) EXT=ts ;; esac
  F=$(fixture "$(dirname "$EJ")/home${B_EJ%.*}.$EXT" "export function VecinaSinPuerta() {}")
  correr quien-lo-abre.sh "$(entrada "$F")"
  aviso_llega "vecino que no es punto de entrada (home${B_EJ%.*}.$EXT): sí se juzga" "VecinaSinPuerta"
fi
unset HOOKS_DEPURAR

# ---------------------------------------------------------------------------
titulo "cierre: avisa una vez por estado, y NO toca git"

if command -v git >/dev/null 2>&1; then
  G="$TMP/repo-cierre"; mkdir -p "$G"
  export CLAUDE_PROJECT_DIR="$G"
  git -C "$G" init -q
  printf 'x\n' > "$G/LEEME"
  git -C "$G" -c core.autocrlf=false add LEEME
  git -C "$G" -c core.autocrlf=false -c user.email=prueba@ejemplo -c user.name=prueba commit -qm inicial
  # Stat vencido: mismo contenido, otra fecha. Un `git status` que puede
  # tomar el lock REESCRIBE el index para refrescar el stat; sin esto el index
  # ya está fresco, ningún status lo reescribe, y comparar su cksum no mide
  # nada (se probó: con el `git status` a secas el control daba verde igual).
  touch -t 200101010000 "$G/LEEME"
  ANTES_INDEX=$(cksum < "$G/.git/index"); ANTES_HEAD=$(git -C "$G" rev-parse HEAD)

  correr cierre.sh '{"hook_event_name":"Stop"}'
  callado "árbol limpio: silencio"

  mkdir -p "$G/src"; printf 'x\n' > "$G/src/a.ts"
  correr cierre.sh '{"hook_event_name":"Stop"}'
  aviso_llega "árbol sucio: avisa sin bloquear" "sin commitear"
  case "$SALIDA" in *ADR*) ok "cambió código y no docs/: lo menciona" ;;
    *) fallo "cambió código y no docs/: lo menciona" ;; esac

  correr cierre.sh '{"hook_event_name":"Stop"}'
  callado "mismo estado del árbol: no repite el aviso"

  mkdir -p "$G/docs"; printf 'x\n' > "$G/docs/b.md"
  correr cierre.sh '{"hook_event_name":"Stop"}'
  aviso_llega "estado nuevo: vuelve a avisar" "sin commitear"
  case "$SALIDA" in *ADR*) fallo "con docs/ tocado no pide ADR" ;; *) ok "con docs/ tocado no pide ADR" ;; esac

  # Subagentes: los hooks de settings.json corren también adentro de ellos.
  printf 'x\n' > "$G/src/c.ts"
  correr cierre.sh '{"hook_event_name":"Stop","agent_id":"a1b2","agent_type":"cazador-de-puertas"}'
  callado "adentro de un subagente (agent_id): el cierre no le habla"
  correr cierre.sh '{"hook_event_name":"Stop","agent_type":"principal"}'
  aviso_llega "sesión principal lanzada con --agent (agent_type sin agent_id): SÍ avisa" "sin commitear"

  if [ "$(cksum < "$G/.git/index")" = "$ANTES_INDEX" ] && [ "$(git -C "$G" rev-parse HEAD)" = "$ANTES_HEAD" ] \
     && [ -z "$(git -C "$G" diff --cached --name-only)" ]; then
    ok "cierre.sh no tocó .git/index, HEAD ni el stage"
  else fallo "cierre.sh ESCRIBIÓ en git" "ningún hook escribe git, nunca (¿falta --no-optional-locks en su git status?)"; fi

  # Control positivo del control: con el stat vencido, un status que SÍ toma
  # el lock cambia el index. Si no lo cambia, la comparación de arriba es ciega.
  # Otra fecha que la de arriba: si cierre.sh ya refrescó el index (el bug),
  # la misma fecha no lo dejaría vencido y este control fallaría de rebote.
  touch -t 200202020000 "$G/LEEME"
  ANTES_INDEX=$(cksum < "$G/.git/index")
  GIT_OPTIONAL_LOCKS=1 git -C "$G" status --porcelain >/dev/null 2>&1
  [ "$(cksum < "$G/.git/index")" != "$ANTES_INDEX" ] \
    && ok "el control del index ve una reescritura (un git status con lock lo cambia)" \
    || fallo "el control del index no ve una reescritura de git status" "la comparación de cksum no mide nada en este git"
  export CLAUDE_PROJECT_DIR="$PROY"
else
  aviso "no hay git: no pude probar cierre.sh"
fi

# ---------------------------------------------------------------------------
titulo "el sistema de hooks, entero"

# Opciones globales entre `git` y el verbo (--no-optional-locks, -C x, -c k=v):
# si el patrón sólo admite `-C x`, `git --no-optional-locks commit` se le escapa.
RE_ESCRIBE_GIT='(^|[^a-zA-Z_])git([[:space:]]+(-C[[:space:]]+"?[^ ]+"?|-c[[:space:]]+[^ ]+|--?[a-zA-Z][^[:space:]]*))*[[:space:]]+(add|commit|push|reset|checkout|stash|update-ref|tag|rm|mv|merge|rebase|restore)([[:space:]]|$)'
if printf '%s\n' 'git --no-optional-locks -C "$RAIZ" commit -qm x' 'git -c user.name=x add -A' | grep -cE "$RE_ESCRIBE_GIT" | grep -qx 2 \
   && ! printf '%s\n' 'git --no-optional-locks -C "$RAIZ" status --porcelain -uall' | grep -qE "$RE_ESCRIBE_GIT"; then
  ok "el detector de escrituras git ve un commit con opciones globales, y no un status"
else fallo "el detector de escrituras git está ciego o grita de más" "revisá RE_ESCRIBE_GIT"; fi
ESCRIBE_GIT=$(grep -nE "$RE_ESCRIBE_GIT" \
  "$HOOKS"/*.sh 2>/dev/null | grep -v '/probar_hooks.sh:' | grep -vE '^[^:]+:[0-9]+:[[:space:]]*#')
[ -z "$ESCRIBE_GIT" ] && ok "ningún hook tiene un comando que escriba git" \
  || fallo "un hook escribe git" "$ESCRIBE_GIT"

CRLF=$(grep -l "$(printf '\r')" "$HOOKS"/*.sh 2>/dev/null)
[ -z "$CRLF" ] && ok "los .sh tienen fin de línea LF" \
  || fallo "hay .sh con CRLF (bash falla con \$'\\r'): $CRLF" "agregá '*.sh text eol=lf' a .gitattributes"

SETTINGS="$REPO/.claude/settings.json"
if [ -f "$SETTINGS" ]; then
  json_valido "$(cat "$SETTINGS")"; V=$?
  [ "$V" -eq 1 ] && fallo ".claude/settings.json no es JSON válido"
  for h in $(grep -oE 'scripts/hooks/[A-Za-z0-9_.-]+\.sh' "$SETTINGS" | sort -u); do
    [ -f "$REPO/$h" ] && ok "cableado y existe: $h" \
      || fallo "settings.json llama a $h y no existe" "la puerta escrita, sin cuarto detrás"
  done
  for h in "$HOOKS"/*.sh; do
    b=$(basename "$h")
    case "$b" in _comun.sh|configuracion.sh|guardia.reglas.sh|probar_hooks.sh) continue ;; esac
    grep -qF "scripts/hooks/$b" "$SETTINGS" \
      || fallo "$b existe y settings.json no lo llama" "un hook escrito y no cableado no corre nunca"
  done
else
  aviso "no hay .claude/settings.json: los hooks no están cableados a nada"
fi

# ---------------------------------------------------------------------------
echo
echo "-------------------------------------------"
printf 'ok: %s   fallos: %s   avisos: %s\n' "$OK" "$FALLOS" "$AVISOS"
[ "$FALLOS" -eq 0 ] || exit 1
echo "Los hooks miden lo que dicen medir."
echo "Falta lo que este arnés no puede ver: que Claude reciba los avisos en una"
echo "sesión real. Probalo una vez por versión de Claude Code (arranque, Fase 11)."
