#!/bin/bash
# que_revisar.sh — ¿qué apps tiene que compilar y testear el CI para este commit?
#
# Uso:  bash scripts/que_revisar.sh <commit> [commit-en-verde ...]
#       stdout: cuatro líneas, "functions=si|no", "tienda=si|no", "gestion=si|no"
#       y "sonar=si|no" (las lee el workflow). El porqué, a stderr. Sale 2 si está mal llamado.
#       bash scripts/que_revisar.sh --autoprueba
#
# Lo llama .github/workflows/cd.yml. Necesita la historia de git (fetch-depth: 0).
#
# ===========================================================================
# POR QUÉ COMPARA CONTRA EL ÚLTIMO VERDE Y NO CONTRA EL PUSH ANTERIOR (NO REVERTIR)
#
# El CD publica la tienda de cualquier commit con el CI en verde (ADR 019). Si un
# push rompe la tienda y el siguiente toca sólo documentación, comparar contra el
# push anterior daría "la tienda no cambió": verde sin compilarla, y el CD
# publicaría la tienda rota. Contra el último verde, lo roto (o cancelado) se
# vuelve a revisar hasta que pase.
#
# Ante la duda, corre todo: sin un verde conocido, o si cambió una ruta que este
# archivo no conoce. Saltear de más es un verde falso; correr de más, un minuto.
# ===========================================================================

set -u

decidir() {
  local commit="$1" base="" v cambios ruta f=no t=no g=no s=no
  shift
  commit=$(git rev-parse --verify --quiet "$commit^{commit}") || { echo "no existe el commit" >&2; return 2; }

  # Vienen del más nuevo al más viejo: vale el primero que sea antepasado.
  for v in "$@"; do
    # Este mismo commit ya dio verde: alguien lo volvió a correr, y quiere todo.
    [ "$v" = "$commit" ] && break
    git merge-base --is-ancestor "$v" "$commit" 2>/dev/null && { base="$v"; break; }
  done

  if [ -z "$base" ]; then
    echo "sin un verde anterior contra qué comparar: se revisa todo" >&2
    f=si t=si g=si s=si
  elif ! cambios=$(git -c core.quotePath=false diff --name-only --no-renames "$base" "$commit"); then
    echo "no se pudo comparar con ${base:0:7}: se revisa todo" >&2
    f=si t=si g=si s=si
  else
    echo "comparado con ${base:0:7}, el último verde" >&2
    while IFS= read -r ruta; do
      # Lo que analiza SonarQube Cloud (sonar-project.properties): avisa, no frena.
      case "$ruta" in
        apps/*|functions/*|scripts/*|sonar-project.properties|.github/workflows/cd.yml) s=si ;;
      esac
      case "$ruta" in
        '') ;;
        functions/*)    f=si ;;
        # El contrato se copia a functions/src/contratos (scripts/sincronizar_contratos.sh).
        # Hoy sólo functions lo compila: la tienda no lo importa todavía. El día que
        # la tienda lo consuma, este patrón tiene que sumar `t=si`.
        packages/contratos/*) f=si ;;
        # Los tests de reglas del job `functions` corren contra firestore.rules y
        # los índices, con el emulador: un cambio ahí se prueba sólo en functions.
        firestore.rules|firestore.indexes.json) f=si ;;
        apps/tienda/*)  t=si ;;
        apps/gestion/*) g=si ;;
        # Cambió cómo se revisa: se revisa todo con lo nuevo.
        .github/workflows/cd.yml|scripts/que_revisar.sh) f=si t=si g=si; echo "cambió $ruta: se revisa todo" >&2 ;;
        # Lo que ninguna de las tres compilaciones lee. El job `hooks`, que
        # corre siempre, es el que mira esto.
        docs/*|openspec/*|scripts/*|.claude/*|.github/*) ;;
        firebase.json|.firebaserc|sonar-project.properties|.gitignore) ;;
        */*) f=si t=si g=si; echo "ruta desconocida ($ruta): se revisa todo" >&2 ;;
        *.md) ;;
        *) f=si t=si g=si; echo "ruta desconocida ($ruta): se revisa todo" >&2 ;;
      esac
    done <<< "$cambios"
  fi
  printf 'functions=%s\ntienda=%s\ngestion=%s\nsonar=%s\n' "$f" "$t" "$g" "$s"
}

# En un repo de mentira, en una carpeta temporal: cada caso con lo que tiene que dar.
autoprueba() {
  local dir fallos=0 c0 roto doc
  dir=$(mktemp -d) || exit 2
  trap "rm -rf '$dir'" EXIT
  cd "$dir" || exit 2
  git init -q . && git config user.name prueba && git config user.email prueba@example.invalid
  git config commit.gpgsign false && git config core.autocrlf false && git config core.hooksPath /dev/null

  tocar() { mkdir -p "$(dirname "$1")"; echo "$RANDOM$RANDOM" >> "$1"; git add -A; git commit -qm "$1"; git rev-parse HEAD; }
  # esperar <caso> <functions tienda gestion [sonar]> <commit> [verdes...]
  # Sin el cuarto valor, se comparan sólo las tres tuberías.
  esperar() {
    local caso="$1" quiero="$2" dio
    shift 2
    dio=$(decidir "$@" 2>/dev/null | cut -d= -f2 | head -n "$(echo "$quiero" | wc -w)" | tr '\n' ' ')
    if [ "${dio% }" = "$quiero" ]; then echo "  ok     $caso"
    else fallos=$((fallos + 1)); echo "  FALLO  $caso: dio '${dio% }', se esperaba '$quiero'"; fi
  }

  c0=$(tocar README.md)
  esperar "sólo documentación"               "no no no no" "$(tocar docs/a.md)" "$c0"
  esperar "un script"                        "no no no si" "$(tocar scripts/x.sh)" "$(git rev-parse HEAD~1)"
  esperar "la tienda"                        "no si no si" "$(tocar apps/tienda/a.ts)" "$(git rev-parse HEAD~1)"
  esperar "markdown adentro de la tienda"    "no si no" "$(tocar apps/tienda/a.md)" "$(git rev-parse HEAD~1)"
  esperar "functions"                        "si no no" "$(tocar functions/a.ts)" "$(git rev-parse HEAD~1)"
  esperar "la gestión"                       "no no si" "$(tocar apps/gestion/a.dart)" "$(git rev-parse HEAD~1)"
  esperar "packages/ (compartido)"           "si si si" "$(tocar packages/a.ts)" "$(git rev-parse HEAD~1)"
  esperar "packages/contratos (va a functions)" "si no no" "$(tocar packages/contratos/src/a.ts)" "$(git rev-parse HEAD~1)"
  esperar "otro paquete de packages/"        "si si si" "$(tocar packages/otro/src/a.ts)" "$(git rev-parse HEAD~1)"
  esperar "firestore.rules (va a functions)" "si no no" "$(tocar firestore.rules)" "$(git rev-parse HEAD~1)"
  esperar "firestore.indexes.json (va a functions)" "si no no" "$(tocar firestore.indexes.json)" "$(git rev-parse HEAD~1)"
  esperar "un archivo suelto en la raíz"     "si si si" "$(tocar package.json)" "$(git rev-parse HEAD~1)"
  esperar "el propio pipeline"               "si si si" "$(tocar .github/workflows/cd.yml)" "$(git rev-parse HEAD~1)"
  c0=$(git rev-parse HEAD)
  roto=$(tocar apps/tienda/roto.ts)
  doc=$(tocar docs/b.md)
  esperar "documentación después de una tienda rota" "no si no" "$doc" "$c0"
  esperar "control: contra el push anterior se escaparía" "no no no" "$doc" "$roto"
  esperar "varios verdes: vale el más nuevo" "no no no" "$doc" "$roto" "$c0"
  esperar "sin ningún verde"                 "si si si si" "$doc"
  esperar "un verde que no está en la historia" "si si si" "$doc" 0000000000000000000000000000000000000000
  esperar "volver a correr un commit verde"  "si si si" "$doc" "$doc" "$roto"
  git mv apps/tienda/a.ts docs/a.ts && git commit -qm mover
  esperar "un archivo que sale de la tienda" "no si no" HEAD "$doc"

  echo "que_revisar --autoprueba: $fallos fallos"
  [ "$fallos" -eq 0 ]
}

case "${1:-}" in
  --autoprueba) autoprueba ;;
  '') echo "uso: que_revisar.sh <commit> [commit-en-verde ...] | --autoprueba" >&2; exit 2 ;;
  *) decidir "$@" ;;
esac
