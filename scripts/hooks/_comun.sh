#!/bin/bash
# _comun.sh — lo que comparten todos los hooks. No se edita por proyecto:
# lo que cambia por proyecto está en configuracion.sh.
#
# ===========================================================================
# LA RUTA DE LA BANDERA SE DEFINE ACÁ Y EN NINGÚN OTRO LADO.
#
# En PadelPunilla el hook que LEÍA la bandera miraba la raíz del repo y el que
# la BORRABA borraba la de .claude/. El gate se desbloqueó una vez y no volvió
# a frenar nunca: era el hook más caro del sistema y el único que no medía
# nada. Definirla una sola vez, en un archivo que los dos extremos importan,
# hace que esa clase de bug no se pueda escribir.
# ===========================================================================
#
# LOS DOS CANALES — esto no es estilo, es lo que llega o no llega al modelo:
#
#   bloquear  -> stderr + exit 2. Claude ve el motivo. En PreToolUse frena la
#                herramienta; en PostToolUse la escritura ya ocurrió y Claude
#                tiene que corregirla.
#   avisar_al_modelo -> JSON con hookSpecificOutput.additionalContext + exit 0.
#                No frena nada y Claude SÍ lo lee.
#
#   Texto plano por stdout con exit 0 en PostToolUse o Stop NO llega a Claude
#   (sólo SessionStart, UserPromptSubmit, UserPromptExpansion y PostModelSwitch
#   agregan su stdout al contexto — docs de hooks, 2026-12).
#   bouquet tuvo cuatro avisos "SOFT" escritos así, y su arnés de pruebas les
#   daba verde porque miraba la salida con 2>&1, no el canal. Un aviso que el
#   modelo no recibe no existe.

DIR_HOOKS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# RAIZ con barras '/', como las rutas que devuelve leer_ruta. En Windows
# CLAUDE_PROJECT_DIR llega como C:\Users\...\proy: sin normalizar, cada ruta
# armada desde acá (bandera, memo del cierre, carpetas de consumidores) queda
# mezclada (C:\...\proy/.claude/...) y depende de cómo la interprete cada
# herramienta. Mismo criterio que normalizar_ruta, de más abajo.
RAIZ="$(printf '%s' "${CLAUDE_PROJECT_DIR:-$(pwd)}" | tr '\\' '/' | tr -s '/')"
[ "$RAIZ" = / ] || RAIZ="${RAIZ%/}"
# shellcheck source=configuracion.sh
. "$DIR_HOOKS/configuracion.sh"

# shellcheck disable=SC2034  # la usan inicio.sh y gate-de-contexto.sh
BANDERA_CONTEXTO="$RAIZ/.claude/.contexto-ok"

# campo <json> <nombre>  -> valor de un campo string plano, o vacío.
# Sin python ni jq a propósito: corren varios hooks por edición y el arranque
# de un intérprete se nota. Si el JSON trae el campo dos veces gana el último.
campo() {
  printf '%s' "$1" \
    | sed -n "s/.*\"$2\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" \
    | head -1
}

# es_subagente <json>  -> 0 si el hook corre adentro de un subagente.
# Los hooks de settings.json corren TAMBIÉN adentro de los subagentes, y el
# input trae agent_id (docs de hooks, 2026-12). Lo que le habla al hilo
# principal — commit, deploy, cierre — no tiene que hablarle a un subagente:
# el commit lo decide el que orquesta. (bouquet: el recordatorio de commit le
# saltaba a cada subagente.) Sólo agent_id: agent_type también viene cuando la
# sesión PRINCIPAL se lanza con --agent, y silenciarla sería el bug inverso.
es_subagente() { [ -n "$(campo "$1" agent_id)" ]; }

# normalizar_ruta <ruta>  -> barras hacia adelante, sin dobles.
# En Windows el JSON trae "C:\\Users\\...": se vuelve C:/Users/...
normalizar_ruta() { printf '%s' "$1" | tr '\\' '/' | tr -s '/'; }

# leer_ruta <json-del-hook>  -> tool_input.file_path normalizado (siempre absoluto).
leer_ruta() {
  local p; p=$(campo "$1" file_path)
  [ -z "$p" ] && return 0
  normalizar_ruta "$p"
}

# coincide <ruta> <glob...>  -> 0 si la ruta matchea algún glob.
# Cada glob puede traer alternativas separadas por '|'.  '*' cruza barras.
coincide() {
  local ruta="$1" g alt resto
  shift
  for g in "$@"; do
    [ -z "$g" ] && continue
    # Partir por '|' sin IFS ni expansión: un `for x in $g` expandiría el glob
    # contra los archivos del directorio actual y mediría otra cosa.
    resto="$g"
    while :; do
      alt="${resto%%|*}"
      # shellcheck disable=SC2053  # el glob va sin comillas: es un patrón
      [ -n "$alt" ] && [[ "$ruta" == $alt ]] && return 0
      [ "$resto" = "$alt" ] && break
      resto="${resto#*|}"
    done
  done
  return 1
}

es_generado() { coincide "$1" "${GENERADOS[@]}"; }
es_test()     { printf '%s' "$1" | grep -qE "$RE_TEST"; }

# bloquear <motivo> [linea...]  -> stderr, exit 2.
# Un bloqueo que no dice por qué es indistinguible de un hook roto, y la
# reacción natural —quedarse quieto— es la que no lo destraba.
bloquear() {
  printf 'BLOQUEADO — %s\n' "$1" >&2
  shift
  local l
  for l in "$@"; do printf '  %s\n' "$l" >&2; done
  exit 2
}

# json_texto <texto>  -> el texto escapado para ir dentro de un string JSON.
json_texto() {
  printf '%s' "$1" | tr -d '\r' | tr '\t' ' ' \
    | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' \
    | awk '{ printf "%s%s", (NR > 1 ? "\\n" : ""), $0 }'
}

# avisar_al_modelo <evento> <texto-para-claude> [resumen-para-la-persona]
# No corta nada. El texto llega a Claude como recordatorio del sistema; el
# resumen (opcional) se le muestra a la persona.
avisar_al_modelo() {
  local evento="$1" texto="$2" resumen="${3:-}"
  printf '{"hookSpecificOutput":{"hookEventName":"%s","additionalContext":"%s"}' \
    "$evento" "$(json_texto "$texto")"
  [ -n "$resumen" ] && printf ',"systemMessage":"%s"' "$(json_texto "$resumen")"
  printf '}\n'
}
