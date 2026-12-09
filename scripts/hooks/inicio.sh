#!/bin/bash
# inicio.sh — SessionStart (sesión nueva, reanudada, /clear o compactación)
#
# 1. Borra la bandera del gate de contexto: contexto nuevo, lectura nueva.
#    La ruta sale de _comun.sh — LA MISMA variable que lee gate-de-contexto.sh.
#    (PadelPunilla: el que leía y el que borraba usaban rutas distintas.)
#    Se borra al EMPEZAR la sesión y no al terminar cada turno: el gate pide
#    leer una vez por sesión, no una vez por mensaje.
#
# 2. Imprime una orientación corta. En SessionStart el texto plano por stdout
#    SÍ llega al contexto de Claude (en PostToolUse y Stop no).
#    Corto a propósito: esto se paga en tokens en cada sesión.
#
# Sale 0 siempre.

. "$(dirname "${BASH_SOURCE[0]}")/_comun.sh"

rm -f "$BANDERA_CONTEXTO" 2>/dev/null

cat << EOF
Este repo tiene un gate de contexto: antes de escribir código de producto,
leé $INDICE_VAULT y el ADR de lo que vas a tocar.
Si un hook bloquea, abrí su .sh en scripts/hooks/ y leé su regla.
El último paso de una tarea es verificar y decir CÓMO se verificó.
EOF
exit 0
