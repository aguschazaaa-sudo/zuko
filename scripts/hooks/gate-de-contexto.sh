#!/bin/bash
# gate-de-contexto.sh — HARD (PreToolUse sobre Edit|Write)
#
# Frena la primera escritura de código de la sesión hasta que se haya leído el
# índice del vault (configuracion.sh: INDICE_VAULT).
#
# LO MIDE, no lo pregunta. Busca en el transcript de la sesión una lectura del
# índice (una herramienta Read sobre el archivo, o un comando de Bash que lo
# nombre). En PadelPunilla y en bouquet el gate era de palabra: se desbloqueaba
# escribiendo una bandera, y escribir una bandera no prueba haber leído nada.
#
# La bandera sigue existiendo como salida manual, por dos razones:
#   - el formato del transcript NO es un contrato documentado. Si cambia, este
#     gate deja de encontrar la lectura y frena siempre (falla cerrado), y la
#     bandera es la salida mientras se corrige el patrón de abajo;
#   - se puede tener contexto por otra vía (la persona lo pegó en el chat).
# inicio.sh borra la bandera en cada SessionStart: sesión nueva, contexto nuevo.

. "$(dirname "${BASH_SOURCE[0]}")/_comun.sh"

ENTRADA=$(cat)
RUTA=$(leer_ruta "$ENTRADA")
[ -z "$RUTA" ] && exit 0
coincide "$RUTA" "${RUTAS_CODIGO[@]}" || exit 0
es_generado "$RUTA" && exit 0
es_test "$RUTA" && exit 0

# --- 1. ¿El transcript muestra que se leyó el índice? -----------------------
# Formato observado (2026-12): una línea JSON por evento, compacta, con
#   "name":"Read","input":{"file_path":"/ruta/absoluta"...
#   "name":"Bash","input":{"command":"cat docs/vault/_index.md"...
# En Windows la ruta viene con \\ : el patrón acepta las dos barras.
#
# Por Bash cuenta sólo un comando que LEE el archivo (cat, head, tail, sed -n…),
# no uno que lo nombra: la primera versión aceptaba cualquier mención, y el
# control contra un transcript real dio verde para un archivo que nunca se
# abrió, porque el comando de la propia prueba lo nombraba.
#
# Adentro de un subagente, transcript_path sigue siendo el de la sesión
# PRINCIPAL, y las lecturas del subagente quedan en su propio archivo:
#   <transcript_path sin .jsonl>/subagents/agent-<agent_id>.jsonl
# (observado en Windows, 2026-12-09). Sin mirarlo, un subagente que sí leyó
# el índice quedaba frenado igual. Se busca en los dos; la lectura de OTRO
# subagente no cuenta.
transcripts() {
  local t aid
  t=$(normalizar_ruta "$(campo "$ENTRADA" transcript_path)")
  [ -n "$t" ] || return 0
  printf '%s\n' "$t"
  aid=$(campo "$ENTRADA" agent_id)
  # agent_id va a una ruta: sólo [A-Za-z0-9_-], nada de ../
  case "$aid" in ''|*[!A-Za-z0-9_-]*) return 0 ;; esac
  printf '%s\n' "${t%.jsonl}/subagents/agent-$aid.jsonl"
}

leyo_el_indice() {
  local t idx
  idx=$(printf '%s' "$INDICE_VAULT" | sed -e 's/[.[*^$]/\\&/g' -e 's#/#[/\\\\]+#g')
  while IFS= read -r t; do
    [ -n "$t" ] && [ -r "$t" ] || continue
    grep -qE "\"name\":\"Read\",\"input\":\\{\"file_path\":\"[^\"]*$idx\"" "$t" && return 0
    grep -qE "\"name\":\"Bash\",\"input\":\\{\"command\":\"[^\"]*(cat|head|tail|less|more|bat|sed -n)[[:space:]][^\"|;&]*$idx" "$t" && return 0
  done <<EOF
$(transcripts)
EOF
  return 1
}

leyo_el_indice && exit 0

# --- 2. Salida manual ----------------------------------------------------------
[ -f "$BANDERA_CONTEXTO" ] && exit 0

bloquear "escritura de código frenada: en esta sesión no se leyó $INDICE_VAULT." \
  "" \
  "Archivo: $RUTA" \
  "" \
  "Antes de escribir código:" \
  "  1. Leé $INDICE_VAULT (con la herramienta Read: este gate lo busca en el transcript)." \
  "  2. Leé el ADR de lo que vas a tocar." \
  "" \
  "Si ya tenés el contexto por otra vía, la salida manual es crear" \
  "  .claude/.contexto-ok" \
  "y decirle a la persona por qué. Se borra sola al empezar la próxima sesión."
