#!/bin/bash
# openspec_freno.sh — que Claude no invoque por su cuenta las skills y los
# comandos de OpenSpec.
#
# Uso:  bash scripts/openspec_freno.sh            agrega el flag donde falta
#       bash scripts/openspec_freno.sh --check    sólo mira; sale 1 si falta en alguno
#
# Correlo después de cada `openspec init` u `openspec update`: los dos
# reescriben esos archivos, y el flag se pierde.
#
# ===========================================================================
# POR QUÉ EXISTE
#
# OpenSpec entra al repo, pero en Zuco no se usa salvo que Agus lo pida
# explícitamente (docs/vault/architecture/decisions/006-trabajo-con-claude.md).
# Claude elige una skill por su descripción, y las de OpenSpec dicen, por
# ejemplo, "Use when the user wants to start implementing": con eso, cualquier
# tarea podría arrancar con una propuesta formal. En bouquet, una descripción
# que decía "SIEMPRE" metió ceremonia en lo chico.
#
# Con `disable-model-invocation: true` en el frontmatter, Claude no la puede
# invocar solo, y Agus la sigue usando con /nombre.
# ===========================================================================
#
# Qué archivos mira (los de OpenSpec en .claude/):
#   - .claude/skills/openspec-*/SKILL.md, y cualquier otra skill cuyo
#     frontmatter diga `author: openspec`;
#   - .claude/commands/opsx/*.md (OpenSpec 1.x) y .claude/commands/openspec/*.md
#     (versiones anteriores).
#
# Sale:  0  todos tienen el flag
#        1  falta en alguno, no encontró ningún archivo de OpenSpec, o un
#           frontmatter no cierra (ése no se toca)
#        2  uso incorrecto
#
# Compatible con bash 3.2.

set -u

MODO=aplicar
case "${1:-}" in
  "")        ;;
  --check)   MODO=check ;;
  -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
  *)         echo "openspec_freno: no entiendo '$1' (uso: $0 [--check])" >&2; exit 2 ;;
esac
[ $# -le 1 ] || { echo "openspec_freno: sobra '$2' (uso: $0 [--check])" >&2; exit 2; }

RAIZ="$(cd "$(dirname "$0")/.." && pwd)" || exit 2
cd "$RAIZ" || exit 2

FLAG='disable-model-invocation'

# El frontmatter de un archivo, sin los `---` y sin \r. Vacío si no empieza en
# la línea 1.
frontmatter() {
  awk 'NR == 1 { sub(/\r$/, ""); if ($0 != "---") exit; next }
       { sub(/\r$/, "") }
       /^---$/ { exit }
       { print }' "$1"
}

# ¿El flag está en el FRONTMATTER, en true? En el cuerpo no cuenta.
tiene_flag() {
  frontmatter "$1" | grep -qE "^${FLAG}:[[:space:]]*true[[:space:]]*$"
}

archivos() {
  local f
  for f in .claude/skills/*/SKILL.md; do
    [ -f "$f" ] || continue
    case "$f" in
      .claude/skills/openspec-*/SKILL.md) echo "$f" ;;
      *) frontmatter "$f" | grep -qE '^[[:space:]]*author:[[:space:]]*"?openspec"?[[:space:]]*$' \
           && echo "$f" ;;
    esac
  done
  for f in .claude/commands/opsx/*.md .claude/commands/openspec/*.md; do
    [ -f "$f" ] && echo "$f"
  done
  return 0
}

# Agrega el flag. Si la clave ya está con otro valor, la pone en true; si no
# está, la agrega al final del frontmatter; si no hay frontmatter, lo crea. El
# resto del archivo queda igual, salvo los finales de línea: el awk de Git Bash
# lee CRLF como LF (medido el 2026-12-09), y el repo va en LF. Sale 3, sin
# escribir, si el frontmatter no cierra.
aplicar() {
  local f="$1" tmp="$1.freno.tmp"
  awk -v flag="$FLAG" '
    NR == 1 {
      l = $0; sub(/\r$/, "", l)
      if (l != "---") { print "---"; print flag ": true"; print "---"; print ""; print; next }
      cr = ($0 ~ /\r$/) ? "\r" : ""
      print; dentro = 1; next
    }
    dentro {
      l = $0; sub(/\r$/, "", l)
      if (index(l, flag ":") == 1) { print flag ": true" cr; puesto = 1; next }
      if (l == "---") { if (!puesto) print flag ": true" cr; print; dentro = 0; next }
    }
    { print }
    END { if (dentro) exit 3 }
  ' "$f" > "$tmp"
  local r=$?
  if [ "$r" -ne 0 ]; then rm -f "$tmp"; return "$r"; fi
  mv "$tmp" "$f"
}

LISTA="$(archivos)"
if [ -z "$LISTA" ]; then
  echo "openspec_freno: no encontré ningún archivo de OpenSpec en .claude/."
  echo "  ¿Se corrió 'openspec init'? ¿Cambió dónde los escribe? No mirar nada no es pasar."
  exit 1
fi

echo "openspec_freno ($MODO) — $RAIZ"
CON=0; SIN=0; AGREGADOS=0; ROTOS=0
while IFS= read -r f; do
  if tiene_flag "$f"; then
    printf '  ok         %s\n' "$f"; CON=$((CON + 1)); continue
  fi
  if [ "$MODO" = check ]; then
    printf '  FALTA      %s\n' "$f"; SIN=$((SIN + 1)); continue
  fi
  if aplicar "$f" && tiene_flag "$f"; then
    printf '  agregado   %s\n' "$f"; CON=$((CON + 1)); AGREGADOS=$((AGREGADOS + 1))
  else
    printf '  FALLO      %s (el frontmatter no cierra o no se pudo escribir: no se tocó)\n' "$f"
    SIN=$((SIN + 1)); ROTOS=$((ROTOS + 1))
  fi
done <<EOF
$LISTA
EOF

echo
if [ "$MODO" = check ]; then
  printf 'openspec_freno: %d con el flag · %d sin el flag\n' "$CON" "$SIN"
  [ "$SIN" -eq 0 ] || echo "  Corré 'bash scripts/openspec_freno.sh' (sin --check) para agregarlo."
else
  printf 'openspec_freno: %d con el flag (%d agregados ahora) · %d con problemas\n' "$CON" "$AGREGADOS" "$ROTOS"
fi
[ "$SIN" -eq 0 ]
