#!/bin/bash
# sincronizar_contratos.sh — copia packages/contratos/src a functions/src/contratos
# y a apps/tienda/lib/contratos.
#
# Uso:  bash scripts/sincronizar_contratos.sh              copia (regenera la copia entera)
#       bash scripts/sincronizar_contratos.sh --verificar  no escribe nada; sale 1 si la copia
#                                                          difiere de la fuente, 0 si es exacta
#
# POR QUÉ EXISTE (openspec backend-de-pedidos, design.md, decisión 2): el deploy de
# Firebase sube SÓLO la carpeta functions/, no la raíz del repo. Un `import` de
# "../../packages/contratos" compila acá y se rompe al desplegar. Entonces la
# fuente de verdad vive en packages/contratos/src (la leen también la tienda y la
# gestión) y functions/ lleva una COPIA GENERADA, commiteada. Nada de workspaces
# ni de un build previo: functions/ se construye solo.
#
# La tienda tiene el mismo problema (App Hosting sube sólo apps/tienda: ADR 022) y
# lleva su propia copia, con una diferencia: importa con extensión `.ts` (así la
# leen `node --test` y Next), así que en su copia `from "./x.js"` pasa a
# `from "./x.ts"`. Las dos copias se verifican juntas.
#
# Cada archivo copiado lleva un encabezado "GENERADO ... no editar a mano". El
# encabezado forma parte de lo que se compara, así que --verificar atrapa tanto
# una copia vieja como un archivo editado a mano, uno que sobra o uno que falta.
# Los finales de línea se normalizan a LF (en Windows, git puede dejar CRLF).
#
# Lo corre el job `hooks` del CI con --verificar: verde no prueba que la copia sea
# la fuente, esto sí. Lo prueba por sí mismo: ver --autoprueba.

set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FUENTE="$RAIZ/packages/contratos/src"
DESTINO="$RAIZ/functions/src/contratos"
DESTINO_TIENDA="$RAIZ/apps/tienda/lib/contratos"

# generar <carpeta-destino> [ts]: arma la copia esperada, archivo por archivo. Con
# `ts`, los imports relativos `.js` pasan a `.ts` (la copia de la tienda).
generar() {
  local destino="$1" modo="${2:-}" f nombre
  mkdir -p "$destino"
  shopt -s nullglob
  for f in "$FUENTE"/*.ts; do
    nombre="$(basename "$f")"
    {
      echo "// GENERADO desde packages/contratos/src/$nombre: no editar a mano."
      echo "// Se regenera con: bash scripts/sincronizar_contratos.sh"
      echo
      if [ "$modo" = ts ]; then
        tr -d '\r' < "$f" | sed -E 's#(from "\./[^"]+)\.js"#\1.ts"#g'
      else
        tr -d '\r' < "$f"
      fi
    } > "$destino/$nombre"
  done
  shopt -u nullglob
}

# verificar_uno <destino> <modo> <nombre>: compara una copia con la que se generaría.
verificar_uno() {
  local destino="$1" modo="$2" nombre="$3" temporal
  [ -d "$FUENTE" ] || { echo "No existe $FUENTE" >&2; return 2; }
  [ -d "$destino" ] || { echo "Falta $nombre: corré bash scripts/sincronizar_contratos.sh" >&2; return 1; }
  temporal="$(mktemp -d)"
  generar "$temporal/esperado" "$modo"
  # Sin archivos fuente no hay nada que comparar: un contrato vacío es un error, no un verde.
  if [ -z "$(ls -A "$temporal/esperado")" ]; then
    echo "packages/contratos/src no tiene ningún .ts" >&2
    rm -rf "$temporal"
    return 2
  fi
  if diff -r --strip-trailing-cr "$temporal/esperado" "$destino" > "$temporal/diferencias"; then
    rm -rf "$temporal"
    echo "$nombre es copia exacta de packages/contratos/src"
    return 0
  fi
  echo "$nombre NO es la copia de packages/contratos/src:" >&2
  head -n 40 "$temporal/diferencias" >&2
  echo "Corré: bash scripts/sincronizar_contratos.sh" >&2
  rm -rf "$temporal"
  return 1
}

# Las dos copias: sale con el peor resultado (2 antes que 1 antes que 0).
verificar() {
  local a=0 b=0
  verificar_uno "$DESTINO" "" "functions/src/contratos" || a=$?
  verificar_uno "$DESTINO_TIENDA" ts "apps/tienda/lib/contratos" || b=$?
  [ "$a" -ge "$b" ] && return "$a" || return "$b"
}

copiar() {
  [ -d "$FUENTE" ] || { echo "No existe $FUENTE" >&2; return 2; }
  # Se borra la copia entera: un archivo que se sacó de la fuente no puede quedar de huérfano.
  rm -rf "$DESTINO" "$DESTINO_TIENDA"
  generar "$DESTINO"
  generar "$DESTINO_TIENDA" ts
  echo "Copiado: $(ls "$DESTINO" | wc -l | tr -d ' ') archivos en functions/src/contratos y en apps/tienda/lib/contratos"
}

# Contra una fuente y un destino de mentira, en una carpeta temporal: cada caso con
# lo que tiene que dar. Cambia FUENTE y DESTINO a la carpeta temporal.
autoprueba() {
  local dir fallos=0
  dir="$(mktemp -d)"
  # Comillas dobles: $dir se expande acá, porque al salir la variable local ya no existe.
  trap "rm -rf '$dir'" EXIT
  FUENTE="$dir/packages/contratos/src"
  DESTINO="$dir/functions/src/contratos"
  DESTINO_TIENDA="$dir/apps/tienda/lib/contratos"
  mkdir -p "$FUENTE"
  printf 'export const a = 1;\n' > "$FUENTE/a.ts"
  printf 'export const b = 2;\n' > "$FUENTE/b.ts"

  esperar() {
    local caso="$1" quiero="$2" dio=0
    verificar > /dev/null 2>&1 || dio=$?
    if [ "$dio" = "$quiero" ]; then echo "  ok     $caso"
    else fallos=$((fallos + 1)); echo "  FALLO  $caso: salió $dio, se esperaba $quiero"; fi
  }

  esperar "sin copia todavía" 1
  copiar > /dev/null
  esperar "copia recién hecha" 0
  printf 'export const a = 99;\n' > "$FUENTE/a.ts"
  esperar "la fuente cambió y la copia quedó vieja" 1
  copiar > /dev/null
  esperar "copia rehecha" 0
  echo "// editado a mano" >> "$DESTINO/b.ts"
  esperar "la copia se editó a mano" 1
  copiar > /dev/null
  printf 'export const c = 3;\n' > "$DESTINO/c.ts"
  esperar "sobra un archivo en la copia" 1
  copiar > /dev/null
  printf 'export const d = 4;\n' > "$FUENTE/d.ts"
  esperar "falta un archivo en la copia" 1
  copiar > /dev/null
  esperar "copia con el archivo nuevo" 0
  echo "// editado a mano" >> "$DESTINO_TIENDA/a.ts"
  esperar "la copia de la tienda se editó a mano" 1
  copiar > /dev/null
  printf 'export * from "./a.js";\n' > "$FUENTE/e.ts"
  copiar > /dev/null
  if grep -q 'from "./a.ts"' "$DESTINO_TIENDA/e.ts" && grep -q 'from "./a.js"' "$DESTINO/e.ts"; then
    echo "  ok     la tienda importa .ts y functions .js"
  else fallos=$((fallos + 1)); echo "  FALLO  la tienda importa .ts y functions .js"; fi
  rm "$FUENTE/e.ts"
  copiar > /dev/null
  rm "$FUENTE/d.ts"
  esperar "se sacó un archivo de la fuente" 1
  copiar > /dev/null
  printf 'export const a = 99;\r\n' > "$FUENTE/a.ts"
  esperar "la fuente con CRLF y la copia en LF" 0
  rm "$FUENTE"/*.ts
  esperar "fuente vacía" 2

  echo "sincronizar_contratos --autoprueba: $fallos fallos"
  [ "$fallos" -eq 0 ]
}

case "${1:-}" in
  '') copiar ;;
  --verificar) verificar ;;
  --autoprueba) autoprueba ;;
  *) echo "uso: sincronizar_contratos.sh [--verificar | --autoprueba]" >&2; exit 2 ;;
esac
