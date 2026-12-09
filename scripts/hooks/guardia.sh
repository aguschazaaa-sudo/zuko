#!/bin/bash
# guardia.sh — HARD (PostToolUse sobre Edit|Write). El motor de las reglas por ruta.
#
# "Lo que no está en un hook, no está." En PadelPunilla el agente de
# presentación prohibía en su texto que un widget hablara con Firebase, y un
# widget importó cloud_firestore desde el commit inicial: la regla vivía en un
# prompt, donde no se aplica. Este motor es el lugar donde se aplica.
#
# Las reglas NO se escriben acá: van en guardia.reglas.sh, una por bloque,
# cada una con su par de controles (un caso que tiene que bloquear y uno que
# tiene que pasar). probar_hooks.sh corre los pares y falla si a una regla le
# falta alguno.
#
# Es PostToolUse a propósito: mira el archivo como quedó, no el fragmento que
# se iba a escribir. La escritura ya ocurrió; el exit 2 le devuelve a Claude el
# motivo y lo obliga a corregirla en el turno.

. "$(dirname "${BASH_SOURCE[0]}")/_comun.sh"

RUTA=$(leer_ruta "$(cat)")
[ -z "$RUTA" ] && exit 0
[ -f "$RUTA" ] || exit 0
es_generado "$RUTA" && exit 0

VIOLACIONES=()

# _aplica <incluir> <excluir>
_aplica() {
  coincide "$RUTA" "$1" || return 1
  [ -n "$2" ] && coincide "$RUTA" "$2" && return 1
  return 0
}

# prohibir <id> <incluir> <excluir> <patrón-ERE> <por qué y qué hacer>
prohibir() {
  _aplica "$2" "$3" || return 0
  local hallazgos
  hallazgos=$(grep -nE -- "$4" "$RUTA" 2>/dev/null | head -3)
  [ -z "$hallazgos" ] && return 0
  VIOLACIONES+=("[$1] $5" "$hallazgos" "")
}

# tope <id> <incluir> <excluir> <máximo-de-líneas> <por qué y qué hacer>
tope() {
  _aplica "$2" "$3" || return 0
  local n; n=$(wc -l < "$RUTA" | tr -d ' ')
  [ "$n" -gt "$4" ] || return 0
  VIOLACIONES+=("[$1] $n líneas; el tope es $4. $5" "")
}

# Los pares de controles sólo los usa probar_hooks.sh.
bloquea() { :; }
pasa()    { :; }

# shellcheck source=guardia.reglas.sh
. "$DIR_HOOKS/guardia.reglas.sh"

[ ${#VIOLACIONES[@]} -eq 0 ] && exit 0

bloquear "$RUTA rompe una regla de arquitectura." \
  "" \
  "${VIOLACIONES[@]}" \
  "Las reglas, con su porqué, están en scripts/hooks/guardia.reglas.sh." \
  "No se esquivan: si la regla está mal para este caso, se discute y se cambia la regla."
