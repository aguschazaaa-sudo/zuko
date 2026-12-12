#!/bin/bash
# verificar_release.sh — que la tienda publicada sea la de ESTE commit, y que ande.
#
# Uso:  bash scripts/verificar_release.sh <url> <commit> <prueba|produccion>
#       Sale 0 si todo da, 1 si algo falla, 2 si está mal llamado.
#
# Lo corre .github/workflows/cd.yml después de cada deploy, y se puede correr acá:
# son pedidos web, tarda segundos.
#
# Un 200 no prueba nada (CLAUDE.md): se compara el commit que sirve la tienda en
# /version.txt, se busca el título propio de cada página y se bajan los archivos
# que la portada pide. Controles negativos: una ruta inventada tiene que dar 404.
#
# Qué NO prueba: que se vea bien. Para eso está el canal de prueba y mirarlo.

set -u
[ $# -eq 3 ] || { echo "uso: verificar_release.sh <url> <commit> <prueba|produccion>" >&2; exit 2; }
URL="${1%/}"; COMMIT="$2"; CANAL="$3"
case "$CANAL" in prueba|produccion) ;; *) echo "canal desconocido: $CANAL" >&2; exit 2 ;; esac
printf '%s' "$COMMIT" | grep -qE '^[0-9a-f]{40}$' || { echo "el commit va entero (40 caracteres): $COMMIT" >&2; exit 2; }

# Cuánto se espera a que la versión nueva aparezca: 10 intentos, 15 s entre cada uno.
INTENTOS="${INTENTOS:-10}"
ESPERA="${ESPERA:-15}"

fallos=0
bien()  { printf '  bien   %s\n' "$1"; }
fallo() { printf '  FALLO  %s\n' "$1"; fallos=$((fallos + 1)); }
CUERPO=$(mktemp); trap 'rm -f "$CUERPO"' EXIT
# Deja el cuerpo en $CUERPO y devuelve el código HTTP (000 si no hubo respuesta).
pedir() { curl -sS --max-time 30 -o "$CUERPO" -w '%{http_code}' "$URL$1" 2>/dev/null; }

echo "verificar_release — $URL ($CANAL), commit ${COMMIT:0:7}"

# 1. Es esta versión, no la anterior.
for ((i = 1; i <= INTENTOS; i++)); do
  codigo=$(pedir "/version.txt?c=$COMMIT-$i")
  servido=$(tr -d '[:space:]' < "$CUERPO" | head -c 40)
  [ "$codigo" = 200 ] && [ "$servido" = "$COMMIT" ] && break
  [ "$i" -lt "$INTENTOS" ] && sleep "$ESPERA"
done
if [ "$codigo" = 200 ] && [ "$servido" = "$COMMIT" ]; then bien "sirve el commit $COMMIT"
else fallo "/version.txt da $codigo y dice '$servido', no $COMMIT"; fi

# 2. Cada página responde con SU título (no con el de otra ni con un error).
pagina() {
  codigo=$(pedir "$1")
  if [ "$codigo" = 200 ] && grep -qF "<title>$2</title>" "$CUERPO"; then bien "$1 → $2"
  else fallo "$1 da $codigo, sin el título '$2'"; fi
}
pagina /tienda   "Tienda · Zuco"
pagina /a-pedido "Diseño a pedido · Zuco"
pagina /         "Zuco"

# 3. Los estilos y el código que pide la portada existen (si no, se ve rota con 200).
#    $CUERPO es todavía la portada.
archivos=$(grep -oE '/_next/static/[^"\\]+\.(css|js)' "$CUERPO" | sort -u)
total=0; rotos=0
for a in $archivos; do
  total=$((total + 1))
  [ "$(pedir "$a")" = 200 ] || { rotos=$((rotos + 1)); echo "         no baja: $a"; }
done
if [ "$total" -gt 0 ] && [ "$rotos" -eq 0 ]; then bien "los $total archivos de la portada bajan"
else fallo "archivos de la portada: $total encontrados, $rotos rotos"; fi

# 4. Control negativo: lo que no existe da 404. El laboratorio tampoco se publica.
for r in "/no-existe-$COMMIT" /exploracion/juguete; do
  codigo=$(pedir "$r")
  if [ "$codigo" = 404 ]; then bien "$r da 404"; else fallo "$r da $codigo y tendría que dar 404"; fi
done

# 5. Sólo el canal de prueba le pide a los buscadores que no entren.
codigo=$(pedir "/robots.txt?c=$COMMIT")
cerrado=no; [ "$codigo" = 200 ] && grep -qE '^Disallow: /[[:space:]]*$' "$CUERPO" && cerrado=si
case "$CANAL-$cerrado" in
  prueba-si)     bien "cerrada a los buscadores" ;;
  produccion-no) bien "abierta a los buscadores" ;;
  prueba-no)     fallo "el canal de prueba está abierto a los buscadores" ;;
  produccion-si) fallo "PRODUCCIÓN está cerrada a los buscadores" ;;
esac

[ "$fallos" -eq 0 ] && { echo "Todo bien."; exit 0; }
echo "$fallos fallos."; exit 1
