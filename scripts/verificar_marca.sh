#!/bin/bash
# verificar_marca.sh — el índice de assets de la tienda (apps/tienda/marca/*.ts)
# y los archivos que nombra coinciden, en los dos sentidos:
#   1. cada import './…' de marca/*.ts existe en el disco;
#   2. cada ruta '/marca/…' (videos en public/) existe en public/;
#   3. cada imagen de marca/ y cada archivo de public/marca/ está nombrado en el índice
#      (un asset sin entrada no lo encuentra nadie).
# Por qué: los tipos de Next declaran '*.svg' y '*.png' con comodín, así que un
# import con una ruta mal escrita compila igual en tsc; recién falla en el build.
#
# Uso: bash scripts/verificar_marca.sh [raiz-de-la-tienda]   (por defecto apps/tienda)
# Devuelve 0 si todo coincide, 1 si no.

set -u
TIENDA="${1:-apps/tienda}"
MARCA="$TIENDA/marca"
PUBLICO="$TIENDA/public"
fallos=0
revisados=0

[ -d "$MARCA" ] || { echo "FALLO: no existe $MARCA"; exit 1; }

# 1. imports relativos de los .ts del índice
while IFS=: read -r ts ruta; do
  revisados=$((revisados + 1))
  if [ ! -f "$MARCA/$ruta" ]; then
    echo "FALLO: $ts importa ./$ruta, que no existe"
    fallos=$((fallos + 1))
  fi
done < <(grep -oE "from '\./[^']+\.(png|svg|jpg|webp)'" "$MARCA"/*.ts | sed -E "s#^$MARCA/##; s#from '\./##; s#'\$##")

# 2. rutas públicas (videos y portada)
while IFS=: read -r ts ruta; do
  revisados=$((revisados + 1))
  if [ ! -f "$PUBLICO$ruta" ]; then
    echo "FALLO: $ts nombra $ruta, que no está en $PUBLICO"
    fallos=$((fallos + 1))
  fi
done < <(grep -oE "'/marca/[^']+'" "$MARCA"/*.ts | sed -E "s#^$MARCA/##; s#'##g")

# 3. lo que está en el disco y nadie nombra
nombrados=$(cat "$MARCA"/*.ts)
while read -r archivo; do
  revisados=$((revisados + 1))
  case "$archivo" in
    "$MARCA"/*) rel="./${archivo#$MARCA/}" ;;
    *) rel="${archivo#$PUBLICO}" ;;
  esac
  if ! grep -qF "'$rel'" <<<"$nombrados"; then
    echo "FALLO: $archivo no está en el índice (marca/*.ts)"
    fallos=$((fallos + 1))
  fi
done < <(find "$MARCA" "$PUBLICO/marca" -type f \( -name '*.png' -o -name '*.svg' -o -name '*.jpg' -o -name '*.webp' -o -name '*.mp4' -o -name '*.webm' \) 2>/dev/null | sort)

echo "verificar_marca: $revisados revisados · $fallos fallos"
[ "$fallos" -eq 0 ]
