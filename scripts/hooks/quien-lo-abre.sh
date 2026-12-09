#!/bin/bash
# quien-lo-abre.sh — SOFT (PostToolUse sobre Edit|Write)
#
# Ataca el modo de falla más caro y más repetido de PadelPunilla: la feature
# 100 % escrita y 0 % alcanzable. Pasó CUATRO veces en seis meses: una cadena
# de tres capas sin un solo call site, una puerta que sólo se dibujaba con 3+
# ítems, una subcolección que ningún picker leía, una página "59/59 completa"
# sin ruta. El vault decía "entregada" las cuatro veces.
#
# Por cada símbolo público del archivo, busca quién lo usa FUERA de su archivo
# y fuera de los tests (un símbolo que sólo usa su test está escrito, no
# entregado). Si no hay nadie, se lo dice a Claude.
#
# NO BLOQUEA: en composición de la hoja a la página, la pieza hoja no tiene
# consumidor durante los minutos que tarda en escribirse la que la compone.
# Un bloqueo ahí haría el flujo imposible. El aviso llega por additionalContext,
# que es el canal que Claude lee; un aviso por stdout plano no le llega.
#
# Lo que NO ve: una página que el framework abre por convención de ruta
# (PUNTOS_DE_ENTRADA) — su puerta es un link, no un import. Eso lo barre el
# agente cazador-de-puertas.

. "$(dirname "${BASH_SOURCE[0]}")/_comun.sh"

RUTA=$(leer_ruta "$(cat)")
[ -z "$RUTA" ] && exit 0
[ -f "$RUTA" ] || exit 0
es_generado "$RUTA" && exit 0
es_test "$RUTA" && exit 0
if coincide "$RUTA" "${PUNTOS_DE_ENTRADA[@]}"; then
  # Para el arnés: el silencio es por ser punto de entrada, no por la extensión.
  [ -n "${HOOKS_DEPURAR:-}" ] && printf 'punto de entrada\n' >&2
  exit 0
fi

# --- Los símbolos públicos, por lenguaje ----------------------------------------
case "$RUTA" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs)
    ER='^export (default )?(declare )?(abstract )?(async )?(class|function\*?|const|let|var|interface|type|enum) ([A-Za-z_$][A-Za-z0-9_$]*).*'
    GRUPO=6 ;;
  *.dart)
    ER='^(abstract |sealed |final |base |interface )*(class|mixin|enum|extension) ([A-Za-z][A-Za-z0-9_]*).*'
    GRUPO=3 ;;
  *.py)
    ER='^(async def|def|class) ([A-Za-z][A-Za-z0-9_]*).*'
    GRUPO=2 ;;
  *.go)
    ER='^(func (\([^)]*\) )?|type )([A-Z][A-Za-z0-9_]*).*'
    GRUPO=3 ;;
  *.kt|*.java|*.swift|*.cs|*.scala)
    ER='^(public |open |internal |final |abstract |sealed |data |static )*(class|interface|object|enum|struct|record|protocol) ([A-Z][A-Za-z0-9_]*).*'
    GRUPO=3 ;;
  *.rs)
    ER='^pub (async )?(fn|struct|enum|trait|type|const) ([A-Za-z_][A-Za-z0-9_]*).*'
    GRUPO=3 ;;
  *) exit 0 ;;
esac

SIMBOLOS=$(sed -nE "s/$ER/\\$GRUPO/p" "$RUTA" 2>/dev/null | sort -u)
# Para el arnés: qué símbolos se juzgaron. Sin esto, un "silencio" por no haber
# extraído nada es indistinguible de un "silencio" porque todos tienen consumidor.
[ -n "${HOOKS_DEPURAR:-}" ] && printf 'simbolos: %s\n' "$(echo $SIMBOLOS)" >&2
[ -z "$SIMBOLOS" ] && exit 0

DONDE=()
for d in "${DIRS_CONSUMIDORES[@]}"; do
  [ -d "$RAIZ/$d" ] && DONDE+=("$RAIZ/$d")
done
[ ${#DONDE[@]} -eq 0 ] && exit 0

# ¿Lo usa alguien que no sea el propio archivo ni un test?
# `-ef` compara el archivo real (inodo), no el nombre: excluir por nombre
# escondería a todos los consumidores que se llamen igual (index.ts, mod.rs).
tiene_consumidor() {
  local f
  while IFS= read -r f; do
    [ "$f" -ef "$RUTA" ] && continue
    es_test "$f" && continue
    return 0
  done < <(grep -rlw --exclude-dir=node_modules --exclude-dir=.git \
             --exclude-dir=build --exclude-dir=dist --exclude-dir=.next \
             -- "$1" "${DONDE[@]}" 2>/dev/null)
  return 1
}

HUERFANOS=""
for S in $SIMBOLOS; do
  tiene_consumidor "$S" || HUERFANOS="$HUERFANOS $S"
done
[ -z "$HUERFANOS" ] && exit 0

avisar_al_modelo PostToolUse \
"quien-lo-abre: nadie usa${HUERFANOS} fuera de $RUTA (los tests no cuentan).
Si recién lo creaste y falta componerlo, seguí. Si estás cerrando la tarea:
- página: ¿está en el router o en la navegación? ¿hay un link que la abra?
- diálogo, panel, acción: ¿quién lo abre, y esa puerta se dibuja siempre o sólo en un caso raro?
- servicio, hook, provider: ¿alguien lo consume?
Lo que nadie puede abrir no está entregado, está escrito." \
"quien-lo-abre: sin consumidor:${HUERFANOS}"
exit 0
