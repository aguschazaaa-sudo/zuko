#!/bin/bash
# que_desplegar.sh — ¿hay algo de la tienda en este commit que no esté publicado?
#
# Uso:  bash scripts/que_desplegar.sh <url> <commit>
#       stdout: "si" o "no", y nada más (lo lee el workflow). El porqué, a stderr.
#       Sale 2 si está mal llamado.
#
# Lo llama .github/workflows/cd.yml. Necesita la historia de git (fetch-depth: 0).
#
# Compara contra LO QUE ESTÁ PUBLICADO, no contra el push anterior: la tienda
# sirve su propio commit en /version.txt (lo escribe el CD). Si un deploy falló o
# nadie lo aprobó, el push siguiente lo arrastra igual, aunque sea de documentación.
#
# "no" también cuando lo publicado es MÁS NUEVO que el commit: una corrida vieja
# aprobada tarde no puede volver la tienda para atrás (ADR 018).

set -u
[ $# -eq 2 ] || { echo "uso: que_desplegar.sh <url> <commit>" >&2; exit 2; }
URL="${1%/}"
COMMIT=$(git rev-parse --verify --quiet "$2^{commit}") || { echo "no existe el commit $2" >&2; exit 2; }

# Lo único que cambia lo que App Hosting compila. firebase.json entra porque dice
# qué carpeta se sube y qué se ignora.
RUTAS=(apps/tienda firebase.json .firebaserc)

responder() { echo "$2" >&2; echo "$1"; exit 0; }

publicado=$(curl -fsS --max-time 30 --retry 2 "$URL/version.txt?c=$COMMIT" 2>/dev/null | tr -d '[:space:]')

# Sin versión legible (nunca desplegada, o desplegada a mano sin el CD) no se
# sabe qué hay: se despliega. Una página de error no pasa por hash.
printf '%s' "$publicado" | grep -qE '^[0-9a-f]{40}$' \
  || responder si "$URL no dice qué versión tiene: se despliega"
git cat-file -e "$publicado^{commit}" 2>/dev/null \
  || responder si "lo publicado ($publicado) no está en la historia: se despliega"

[ "$publicado" = "$COMMIT" ] && responder no "$URL ya tiene este commit"
git merge-base --is-ancestor "$COMMIT" "$publicado" \
  && responder no "$URL tiene algo más nuevo (${publicado:0:7}) que ${COMMIT:0:7}: no se vuelve atrás"
git diff --quiet "$publicado" "$COMMIT" -- "${RUTAS[@]}" \
  && responder no "nada de la tienda cambió desde ${publicado:0:7}"

git diff --stat "$publicado" "$COMMIT" -- "${RUTAS[@]}" >&2
responder si "hay cambios de la tienda desde ${publicado:0:7}"
