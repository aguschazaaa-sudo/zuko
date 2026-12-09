#!/bin/bash
# cierre.sh — Stop. SOFT: recuerda, nunca bloquea.
#
# ===========================================================================
# READ-ONLY. EXIT 0. NUNCA ESCRIBE GIT.
#
# No es estilo. En PadelPunilla había un watcher de auto-commit cableado como
# hook Stop. Una sesión se cortó a mitad de escritura y dejó .git/index y la
# ref de la rama en bytes NUL. Desde ahí todos los auto-commits fallaron EN
# SILENCIO, y ~5 días de trabajo quedaron sin commitear. Fue la peor pérdida
# del proyecto. El commit lo hace Claude en conversación, con la skill
# `commit`, leyendo el diff. probar_hooks.sh verifica que este hook no toque
# .git.
# ===========================================================================
#
# Habla sólo si hay algo que decir (árbol sucio), y sólo una vez por estado
# del árbol: un guardia que grita en todos los turnos deja de ser un guardia.
# El aviso va por additionalContext. En Stop eso NO espera al próximo turno:
# la conversación sigue para que Claude actúe (docs de hooks, 2026-12). Por eso
# el texto dice qué hacer y qué NO: avisarle a la persona, no commitear solo.

. "$(dirname "${BASH_SOURCE[0]}")/_comun.sh"

ENTRADA=$(cat 2>/dev/null)
# Adentro de un subagente, callado: el cierre es del hilo principal.
es_subagente "$ENTRADA" && exit 0

command -v git >/dev/null 2>&1 || exit 0
git -C "$RAIZ" rev-parse --git-dir >/dev/null 2>&1 || exit 0

# Los archivos de estado de los propios hooks no cuentan como trabajo.
# -uall lista cada archivo: sin eso, git colapsa un directorio nuevo en
# "?? .claude/" y el propio memo de este hook cambia la huella.
# --no-optional-locks: `git status` a secas refresca el index y lo REESCRIBE
# (toma .git/index.lock) cuando encuentra datos de stat viejos. Un hook que
# corre al final de cada turno no puede escribir .git/ ni competir por ese
# lock con un `git commit` de la persona. probar_hooks.sh lo prueba con un
# index de stat vencido, que un status sin esta opción sí reescribe.
CAMBIOS=$(git --no-optional-locks -C "$RAIZ" status --porcelain -uall 2>/dev/null \
          | grep -vE '\.claude/\.(cierre-ultimo|contexto-ok)$')
[ -z "$CAMBIOS" ] && exit 0

# Mismo estado que la última vez que avisé -> silencio.
# (Escribe en .claude/, nunca en .git/.)
MEMO="$RAIZ/.claude/.cierre-ultimo"
HUELLA=$(printf '%s' "$CAMBIOS" | cksum | cut -d' ' -f1)
[ -f "$MEMO" ] && [ "$(cat "$MEMO" 2>/dev/null)" = "$HUELLA" ] && exit 0
mkdir -p "$RAIZ/.claude" 2>/dev/null && printf '%s' "$HUELLA" > "$MEMO" 2>/dev/null

N=$(printf '%s\n' "$CAMBIOS" | wc -l | tr -d ' ')
TOCO_CODIGO=$(printf '%s\n' "$CAMBIOS" | grep -cE "$RE_CODIGO")
TOCO_DOCS=$(printf '%s\n' "$CAMBIOS" | grep -cE "$RE_DOCS")

TEXTO="cierre: el árbol tiene $N archivo(s) sin commitear. Decile a la persona cuál de estos pasos falta; no commitees ni despliegues sin que lo pida:
1. Lo que escribiste, ¿se puede ABRIR? Grepeá quién lo usa, no si existe.
2. Commit con la skill commit, leyendo el diff. Commitear es el anteúltimo paso, no el último.
3. Deploy, y verificar producción diciendo CÓMO (un job verde no prueba nada)."

if [ "$TOCO_CODIGO" -gt 0 ] && [ "$TOCO_DOCS" -eq 0 ]; then
  TEXTO="$TEXTO
Además: cambió código y no cambió docs/. Si se tomó una decisión -> ADR. Si cambió el estado -> _index.md (tope 5). Un pendiente lleva fecha y disparador."
fi

avisar_al_modelo Stop "$TEXTO" "cierre: $N archivo(s) sin commitear"
exit 0
