#!/bin/bash
# auditar_arranque.sh — lo que los documentos invocan, existe (arranque, Fase 10).
#
# Uso:  bash scripts/auditar_arranque.sh [raíz]       (default: la raíz del repo)
#
# ===========================================================================
# POR QUÉ EXISTE
#
# Un documento que invoca lo que no existe es una puerta sin cuarto: el modelo
# lee "corré scripts/x.sh" o "usá el agente y" y lo intenta. En bouquet, varios
# documentos del arranque nombraban scripts y skills que todavía no estaban; en
# PadelPunilla, un CLAUDE.md describía hooks que el settings.json no cableaba.
#
# Sólo lee. No arregla nada: dice qué falta y dónde se nombra.
# ===========================================================================
#
# Compatible con bash 3.2 (macOS).

set -u
RAIZ="${1:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
cd "$RAIZ" 2>/dev/null || { echo "auditar_arranque: no existe $RAIZ" >&2; exit 2; }

# Todo se cuenta DESDE LA SALIDA: muchos chequeos corren dentro de un pipe
# (un subshell), y un contador incrementado ahí se pierde. Un exit 0 con
# FALLOs impresos sería exactamente el verde que no prueba nada.
fallo()    { printf '  FALLO  %s\n' "$1"; }
aviso()    { printf '  ojo    %s\n' "$1"; }
revisada() { echo "+"; }
SALIDA="$(mktemp 2>/dev/null || mktemp -t auditar)"
trap 'rm -f "$SALIDA"' EXIT

# Los documentos que INSTRUYEN al modelo. El changelog y los ADRs no entran:
# hablan, con razón, de archivos que existían cuando se escribieron.
DOCS=()
for f in CLAUDE.md docs/vault/_index.md docs/vault/workflows.md \
         .claude/agents/*.md .claude/commands/*.md .claude/skills/*/SKILL.md; do
  [ -f "$f" ] || continue
  # Una skill de terceros restaurada como symlink no es nuestra: no se juzga.
  [ -L "$(dirname "$f")" ] && continue
  DOCS+=("$f")
done

echo "auditar_arranque — $(pwd)"

auditar() {

# ---------------------------------------------------------------------------
echo "· marcadores sin llenar"
# {{…}} de las plantillas (no ${{ }} de GitHub Actions, que lleva espacio) y
# el comentario de instrucciones de la plantilla, que se borra al llenarla.
for f in ${DOCS[@]+"${DOCS[@]}"} .claude/settings.json scripts/hooks/configuracion.sh scripts/hooks/guardia.reglas.sh; do
  [ -f "$f" ] || continue
  revisada
  grep -nE '(^|[^$])\{\{[^ {]' "$f" | while IFS= read -r l; do
    fallo "$f:${l%%:*}: marcador sin llenar"
  done
  grep -nE 'PLANTILLA — cómo se llena|MOLDE de agente' "$f" | while IFS= read -r l; do
    fallo "$f:${l%%:*}: quedó el comentario de instrucciones de la plantilla"
  done
done
if [ -f .claude/settings.json ]; then
  grep -noE '<[A-Z][A-Z-]{3,}>' .claude/settings.json | while IFS= read -r l; do
    fallo ".claude/settings.json:${l%%:*}: ${l#*:} sin reemplazar (un deny con marcador no deniega nada)"
  done
fi

# ---------------------------------------------------------------------------
echo "· enlaces y rutas que los documentos nombran"
for f in ${DOCS[@]+"${DOCS[@]}"}; do
  dir=$(dirname "$f")
  # Enlaces markdown relativos: relativos al documento.
  grep -oE '\]\([^)[:space:]]+\)' "$f" | sed -e 's/^](//' -e 's/)$//' | while IFS= read -r l; do
    case "$l" in http*|mailto:*|\#*) continue ;; esac
    destino="${l%%#*}"
    [ -n "$destino" ] || continue
    if [ -e "$dir/$destino" ]; then revisada; else fallo "$f → enlace roto: $l"; fi
  done
  # Rutas de infraestructura entre backticks, y scripts invocados: relativas a la raíz.
  { grep -oE '`(scripts|\.claude|docs|\.github)/[^` ]+`' "$f" | tr -d '`'
    grep -oE '(bash|sh|node|python3?) (scripts|\.claude)/[^ `"'"'"')]+' "$f" | sed -E 's/^[a-z0-9]+ //'
  } | sort -u | while IFS= read -r r; do
    case "$r" in *'*'*|*'<'*|*'{'*|*'…'*) continue ;; esac
    if [ -e "$r" ]; then revisada
    # Lo que git ignora A PROPÓSITO (docs/privado/, en un repo público) no
    # viaja al checkout de CI: ahí no se puede verificar, y un FALLO sería
    # falso. Es aviso, y no cuenta como revisada. En la máquina donde el
    # archivo existe, la rama de arriba lo sigue verificando de verdad.
    # (Agus, 2026-12-09, ADR 008.)
    elif git check-ignore -q -- "$r" 2>/dev/null; then
      aviso "$f → nombra $r, que no está acá y git lo ignora a propósito (no viaja al checkout): no se pudo verificar"
    # Una CARPETA que no existe es aviso: a veces se nombra para decir que no
    # va ahí ("aterriza en openspec/, no en docs/specs/"). Un ARCHIVO que no
    # existe es fallo: nadie escribe "corré scripts/x.sh" para decir que no.
    elif [ "${r%/}" != "$r" ]; then revisada; aviso "$f → nombra la carpeta $r, que no existe (¿es a propósito?)"
    else fallo "$f → nombra $r, que no existe"; fi
  done
done

# ---------------------------------------------------------------------------
echo "· cableado: settings.json ↔ scripts/hooks/"
if [ ! -f .claude/settings.json ]; then
  fallo "no hay .claude/settings.json: ningún hook está cableado"
else
  revisada
  # node primero: en Windows `python3` puede ser el alias vacío de la Store, y
  # open() sin encoding lee en cp1252. Un python3 que no anda no cuenta.
  for v in node python3 jq; do
    command -v "$v" >/dev/null 2>&1 || continue
    [ "$v" = python3 ] && ! python3 -c pass >/dev/null 2>&1 && continue
    case "$v" in
      python3) python3 -c 'import json,sys; json.load(open(sys.argv[1], encoding="utf-8"))' .claude/settings.json 2>/dev/null ;;
      node)    node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' .claude/settings.json 2>/dev/null ;;
      jq)      jq empty .claude/settings.json 2>/dev/null ;;
    esac || fallo ".claude/settings.json no es JSON válido: Claude Code lo ignora entero"
    break
  done
  for s in $(grep -oE 'scripts/hooks/[A-Za-z0-9_.-]+\.sh' .claude/settings.json | sort -u); do
    revisada
    [ -f "$s" ] || fallo "settings.json cablea $s, que no existe (el hook falla en cada llamada)"
  done
fi
# Los hooks y agentes que CLAUDE.md lista en sus tablas, existen.
if [ -f CLAUDE.md ]; then
  # Tokens `kebab-case` de las filas de tabla bajo un título "## …". Con
  # col=1, sólo la primera columna (en la tabla de hooks, la segunda describe
  # qué bloquean y nombra paquetes como `firebase-admin`).
  seccion() {
    awk -v re="$1" -v col="${2:-0}" -F'|' '
      /^## / { dentro = ($0 ~ re) }
      dentro && /^\|/ { if (col > 0) print $(col + 1); else print }' CLAUDE.md \
      | grep -oE '`[a-z][a-z0-9]*(-[a-z0-9]+)*`' | tr -d '`' | sort -u
  }
  for h in $(seccion '[Hh]ooks' 1); do
    revisada
    [ -f "scripts/hooks/$h.sh" ] || fallo "CLAUDE.md lista el hook '$h' y no existe scripts/hooks/$h.sh"
    [ -f .claude/settings.json ] && ! grep -q "scripts/hooks/$h.sh" .claude/settings.json \
      && [ -f "scripts/hooks/$h.sh" ] && aviso "el hook '$h' existe pero settings.json no lo cablea (¿lo llama otro hook?)"
  done
  for a in $(seccion '[Aa]gent'); do
    revisada
    [ -f ".claude/agents/$a.md" ] || fallo "CLAUDE.md lista el agente '$a' y no existe .claude/agents/$a.md"
  done
fi

# ---------------------------------------------------------------------------
echo "· agentes y skills: frontmatter"
for f in .claude/agents/*.md; do
  [ -f "$f" ] || continue
  revisada
  n=$(basename "$f" .md)
  [ "$(head -1 "$f")" = "---" ] || { fallo "$f: el frontmatter no empieza en la línea 1 — Claude Code no lo reconoce como agente"; continue; }
  fm=$(awk 'NR == 1 {next} /^---$/ {exit} {print}' "$f")
  [ "$(printf '%s\n' "$fm" | sed -n 's/^name:[[:space:]]*//p')" = "$n" ] || fallo "$f: name: distinto del nombre del archivo"
  printf '%s\n' "$fm" | grep -q '^description:' || fallo "$f: sin description: (no se sabe cuándo usarlo)"
  tools=$(printf '%s\n' "$fm" | sed -n 's/^tools:[[:space:]]*//p')
  if [ -z "$tools" ]; then
    aviso "$f: sin tools: hereda TODAS las herramientas"
  fi
  case "$n" in
    *revisor*|*auditor*|*cazador*|*presupuesto*|*verific*)
      case ",$tools," in
        *Edit*|*Write*) fallo "$f: es un verificador y tiene Edit/Write — un revisor que puede arreglar deja de revisar" ;;
        ,,) fallo "$f: es un verificador sin tools: → hereda Edit y Write" ;;
      esac
      # Sin Edit/Write no es "no escribe": Bash escribe igual (sed -i, >, git).
      # Lo frena un hook en su propio frontmatter, o no tener Bash.
      case ",$tools," in
        *Bash*) printf '%s\n' "$fm" | grep -q '^hooks:' \
                  || aviso "$f: verificador con Bash y sin hooks: en el frontmatter — puede escribir con Bash (sed -i, >, git); el 'no escribe' es un prompt" ;;
      esac ;;
  esac
done
for f in .claude/skills/*/SKILL.md; do
  [ -f "$f" ] || continue
  d=$(dirname "$f"); [ -L "$d" ] && continue
  revisada
  [ "$(head -1 "$f")" = "---" ] || { fallo "$f: el frontmatter no empieza en la línea 1"; continue; }
  n=$(awk 'NR == 1 {next} /^---$/ {exit} {print}' "$f" | sed -n 's/^name:[[:space:]]*//p')
  [ "$n" = "$(basename "$d")" ] || fallo "$f: name: '$n' distinto de la carpeta '$(basename "$d")'"
done

# ---------------------------------------------------------------------------
echo "· máquina: finales de línea y estado de sesión"
if ls scripts/hooks/*.sh >/dev/null 2>&1; then
  revisada
  # Se le pregunta a git qué VA a hacer, no se busca un texto: `* text=auto
  # eol=lf` cubre los .sh igual que `*.sh text eol=lf`, y un patrón que busca
  # la segunda forma da por roto un repo bien configurado.
  primero=$(ls scripts/hooks/*.sh | head -1)
  if git rev-parse --git-dir >/dev/null 2>&1; then
    git check-attr eol -- "$primero" | grep -q ': eol: lf$' \
      || fallo ".gitattributes no fuerza eol=lf para $primero — en Windows los hooks fallan con \$'\\r' (agregá '*.sh text eol=lf')"
  else
    grep -qE '^\*(\.sh)?[[:space:]].*eol=lf' .gitattributes 2>/dev/null \
      || fallo ".gitattributes no fuerza eol=lf para los .sh (no es un repo git: miré el texto)"
  fi
  for s in scripts/hooks/*.sh; do
    grep -q $'\r' "$s" && fallo "$s tiene CRLF"
  done
  if [ -f scripts/hooks/gate-de-contexto.sh ]; then
    grep -qF '.claude/.contexto-ok' .gitignore 2>/dev/null \
      || aviso ".gitignore no ignora .claude/.contexto-ok (estado de sesión, no del proyecto)"
  fi
fi

}   # fin de auditar

auditar > "$SALIDA"
grep -v '^+$' "$SALIDA"
REVISADAS=$(grep -c '^+$' "$SALIDA")
FALLOS=$(grep -c '^  FALLO' "$SALIDA")
AVISOS=$(grep -c '^  ojo' "$SALIDA")

echo
if [ "$REVISADAS" -eq 0 ]; then
  echo "auditar_arranque: no revisé NINGUNA referencia. No mirar nada no es pasar: ¿es ésta la raíz del proyecto?"
  exit 1
fi
printf 'auditar_arranque: %d referencias revisadas · %d fallos · %d avisos\n' "$REVISADAS" "$FALLOS" "$AVISOS"
[ "$FALLOS" -eq 0 ]
