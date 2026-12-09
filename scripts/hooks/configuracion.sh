#!/bin/bash
# configuracion.sh — lo ÚNICO que se adapta por proyecto (junto con guardia.reglas.sh).
#
# Los hooks se escriben contra RUTAS. Por eso la forma del repo se decide antes
# que los hooks (arranque, Fase 2), y por eso las rutas viven acá y no
# desparramadas en siete scripts: el día que muevas una carpeta, se cambia en
# un solo lugar.
#
# Después de tocar este archivo: bash scripts/hooks/probar_hooks.sh
# (bouquet: una mudanza de carpetas dejó DOS hooks midiendo nada, en silencio.
#  "Un hook que no aplica no falla: pasa.")
#
# Tiene que correr en bash 3.2 (el de macOS): nada de arrays asociativos.
#
# Las variables se usan en los hooks que hacen `source` de este archivo; shellcheck,
# que mira cada archivo suelto, las ve "sin usar".
# shellcheck disable=SC2034

# Zuco es un monorepo: apps/tienda (Next.js App Router, sin src/), apps/gestion
# (panel interno, Flutter web; entró con el esqueleto, ADR 008, y sus pantallas
# viven en apps/gestion/lib/ui), functions/ (Cloud Functions en
# TS: fuente en functions/src, compilado en functions/lib), packages/
# (contratos TS compartidos, entra más adelante) y las reglas de Firebase en
# la raíz. Las carpetas que todavía no existen no rompen nada: los hooks las
# saltean, y probar_hooks.sh avisa qué regla no aplica a nada todavía.

# Código de producto. El gate de contexto frena la primera escritura acá hasta
# que se haya leído el índice del vault. Docs, scripts, config de la raíz y
# tests pasan libres: el gate existe para no tocar el producto sin contexto,
# no para hacer fricción en todo. Las reglas de Firestore y Storage cuentan
# como producto: una regla floja es un agujero en producción.
RUTAS_CODIGO=( '*/apps/*' '*/functions/src/*' '*/packages/*' '*/firestore.rules' '*/storage.rules' )

# El dashboard del vault. El gate busca en el transcript de la sesión una
# lectura de este archivo.
INDICE_VAULT='docs/vault/_index.md'

# Dónde buscar quién usa un símbolo, relativo a la raíz: las carpetas de
# código de cada app, functions/src y packages. Lo que todavía no existe se
# saltea (quien-lo-abre.sh mira `[ -d ]` antes de buscar). functions/lib NO:
# es el compilado y repite cada símbolo de functions/src, así que todo
# tendría "consumidor". El PRIMERO también es donde probar_hooks.sh arma sus
# fixtures.
DIRS_CONSUMIDORES=( apps/tienda/components apps/tienda/app apps/tienda/lib apps/gestion/lib functions/src packages )

# Archivos que existen para que los abra el framework y no otro archivo.
# quien-lo-abre.sh no los juzga (su "puerta" es otra: un link, una ruta, un
# registro — eso lo barre el agente cazador-de-puertas).
#
# App Router: los archivos especiales, en app/ o en cualquier segmento. Cada
# nombre va DESPUÉS DE UNA BARRA ('/page.'): con '*page.tsx', homepage.tsx
# también sería punto de entrada y nadie le preguntaría quién lo abre.
# probar_hooks.sh prueba ese vecino. Además de la lista acordada van
# global-error, apple-icon y twitter-image, que son de la misma familia.
PUNTOS_DE_ENTRADA=()
for _especial in page layout route loading error not-found template default \
                 sitemap robots manifest opengraph-image icon \
                 global-error apple-icon twitter-image; do
  PUNTOS_DE_ENTRADA+=( "*/apps/tienda/app/$_especial.*|*/apps/tienda/app/*/$_especial.*" )
done
unset _especial
# Los que Next abre por estar en la raíz de la app (proxy.* es el nombre de
# middleware desde Next 16), los config de cualquier herramienta, y los mains
# de Functions y de la app Flutter.
PUNTOS_DE_ENTRADA+=(
  '*/apps/tienda/middleware.*|*/apps/tienda/proxy.*'
  '*/apps/tienda/instrumentation.*|*/apps/tienda/instrumentation-client.*'
  '*.config.*'
  '*/functions/src/index.ts'
  '*/apps/gestion/lib/main.dart'
)

# Archivos generados: ningún hook los juzga, ni el gate los frena.
GENERADOS=( '*/node_modules/*' '*/.next/*' '*/out/*' '*/build/*' '*/dist/*' '*/coverage/*'
            '*/functions/lib/*' '*/.firebase/*' '*/next-env.d.ts' '*/.dart_tool/*'
            '*.g.dart' '*.freezed.dart' '*/generated/*' )

# Qué es un test (para no contarlo como consumidor: un símbolo que sólo usa
# su test está ESCRITO, no ENTREGADO).
RE_TEST='(^|/)(test|tests|__tests__|spec|specs)/|[._-](test|spec)\.[a-z]+$|_test\.(dart|go|py)$|(^|/)test_[^/]*\.py$'

# Para el recordatorio de cierre: regex sobre las líneas de `git status --porcelain`.
# src/ se conserva aunque el monorepo no lo use en la raíz: el control de
# probar_hooks.sh escribe src/a.ts. El '"?' cubre las rutas que git
# entrecomilla (espacios, acentos).
RE_CODIGO=' "?((src|apps|functions|packages)/|(firestore|storage)\.rules"?$)'
RE_DOCS=' "?docs/'
