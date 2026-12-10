#!/bin/bash
# guardia.reglas.sh — las fronteras de ESTE proyecto, medidas por guardia.sh.
#
# =============================================================================
# CÓMO SE ESCRIBE UNA REGLA
#
#   prohibir <id> <incluir> <excluir> <patrón-ERE> <por qué y qué hacer>
#   tope     <id> <incluir> <excluir> <máx-líneas> <por qué y qué hacer>
#   bloquea  <id> <ruta-relativa> <contenido | @lineas:N>   ← control POSITIVO
#   pasa     <id> <ruta-relativa> <contenido | @lineas:N>   ← control NEGATIVO
#
# - <incluir>/<excluir>: globs ('*' cruza barras), alternativas con '|'.
# - El patrón es ERE de grep. Sin \b ni \d: no existen en todos los grep.
# - El <por qué> lo lee Claude cuando lo bloquea. Que diga la causa y la salida,
#   no sólo "no se puede".
# - CADA regla lleva al menos un `bloquea` y un `pasa`. probar_hooks.sh falla
#   si falta alguno. Sin el negativo, una regla rota que bloquea TODO pasaría
#   por regla que anda. Un `pasa` corre guardia.sh entero: si dispara OTRA
#   regla, también falla.
# - Una regla que no aplica a ningún archivo del repo es sospechosa:
#   probar_hooks.sh avisa (y con --estricto, falla).
#
# QUÉ VA ACÁ Y QUÉ NO
# - Va: lo que se viola en UNA línea y se ve en el archivo — un import
#   prohibido, un literal fuera de su lugar, un tamaño.
# - No va: lo que es de criterio ("esto no debería ser compartido"). Eso lo
#   mira una persona en el diff, o un agente verificador. Un hook que finge
#   medir criterio da falsos verdes.
#
# Reglas de Zuco desde el arranque (2026-12-09). Las de PadelPunilla y bouquet
# que todavía no se vivieron acá van marcadas EXTRAPOLADO. dominio-puro y
# colores-de-tokens, del kit, no entraron: su disparador está en
# docs/vault/_index.md. Las de Flutter (ui-sin-datos-gestion, y ui-chica
# extendida a apps/gestion/lib/ui) entraron con apps/gestion, en el esqueleto
# (ADR 008, 2026-12-09).
# =============================================================================

# --- 1. La UI no va a buscar los datos -----------------------------------------
# EXTRAPOLADO de PadelPunilla: un widget con el SDK adentro quedó imposible de
# testear sin refactorizarlo, desde el commit inicial, con la prohibición
# escrita en un prompt. En Next, además, un componente que importa lib/server/
# arrastra código de servidor (y sus secretos) hacia el bundle del cliente.
# El patrón mira el especificador del módulo después de from / import /
# import( / require(, así que agarra el "} from '...'" de un import de varias
# líneas y los import() dinámicos, no sólo las líneas que empiezan con import.
prohibir ui-sin-datos \
  '*/apps/tienda/components/*' '' \
  "(from|import|require)[[:space:]]*\\(?[[:space:]]*[\"'\`][^\"'\`]*(firebase|/server[/\"'\`])" \
  'Un componente recibe los datos por props; no los va a buscar. Firebase y lib/server/ se usan desde app/ (Server Components, route handlers, server actions); los tipos compartidos van en packages/. Pasale al componente lo que necesita ya resuelto.'
bloquea ui-sin-datos 'apps/tienda/components/Tarjeta.tsx' "import { db } from '@/lib/firebase';"
bloquea ui-sin-datos 'apps/tienda/components/Tarjeta.tsx' $'import {\n  collection,\n  getDocs,\n} from \'firebase/firestore\';'
bloquea ui-sin-datos 'apps/tienda/components/Tarjeta.tsx' "const { listar } = await import('@/lib/server/catalogo');"
bloquea ui-sin-datos 'apps/tienda/components/Tarjeta.tsx' "import { precios } from '../../lib/server';"
pasa    ui-sin-datos 'apps/tienda/components/Tarjeta.tsx' $'import { Boton } from \'./Boton\';\nimport { formatearPrecio } from \'@/lib/formato\';'
pasa    ui-sin-datos 'apps/tienda/lib/firebase.ts' "import { initializeApp } from 'firebase/app';"

# --- 1b. La UI de la gestión tampoco va a buscar los datos ---------------------
# EXTRAPOLADO de PadelPunilla, el mismo porqué de ui-sin-datos y en su propio
# terreno: un widget con cloud_firestore adentro quedó imposible de testear sin
# refactorizarlo. En apps/gestion (Flutter, ADR 008) la pantalla recibe los
# datos; los busca un repositorio en lib/data/.
# Mira el especificador de import/export de Dart: los SDK de datos
# (cloud_firestore, cloud_functions, firebase_*, http, dio) y la capa de datos
# propia, se escriba relativa ('../data/') o como paquete ('package:gestion/
# data/', que es lo mismo con otro nombre). Una ruta relativa es la que no
# tiene ':' (no es package: ni dart:); así 'package:timezone/data/...' de un
# tercero no cuenta como pasar por la capa de datos.
prohibir ui-sin-datos-gestion \
  '*/apps/gestion/lib/ui/*' '' \
  "(import|export)[[:space:]]+[\"'](package:(cloud_firestore|cloud_functions|firebase_[a-z0-9_]+|http|dio|gestion/data)/|[^\"':]*/data/)" \
  'Una pantalla recibe los datos (por constructor o por el estado que la envuelve); no los va a buscar. Firestore, Firebase, http y dio se usan sólo desde un repositorio en apps/gestion/lib/data/, y a la pantalla le llega lo que necesita ya resuelto. La UI tampoco importa lib/data/: la conecta quien la compone (main.dart o la capa de estado).'
bloquea ui-sin-datos-gestion 'apps/gestion/lib/ui/pantalla_pedidos.dart' $'import \'package:flutter/material.dart\';\nimport \'package:cloud_firestore/cloud_firestore.dart\';'
bloquea ui-sin-datos-gestion 'apps/gestion/lib/ui/pantalla_pedidos.dart' "import '../data/pedidos.dart';"
bloquea ui-sin-datos-gestion 'apps/gestion/lib/ui/pantalla_pedidos.dart' 'import "package:firebase_auth/firebase_auth.dart";'
bloquea ui-sin-datos-gestion 'apps/gestion/lib/ui/pantalla_pedidos.dart' "import 'package:gestion/data/pedidos.dart';"
pasa    ui-sin-datos-gestion 'apps/gestion/lib/ui/pantalla_pedidos.dart' $'import \'package:flutter/material.dart\';\nimport \'widgets/tarjeta_pedido.dart\';\nimport \'package:http_parser/http_parser.dart\';'
pasa    ui-sin-datos-gestion 'apps/gestion/lib/data/pedidos.dart' "import 'package:cloud_firestore/cloud_firestore.dart';"

# --- 2. Lo que lleva credenciales vive sólo en lib/server/ ----------------------
# EXTRAPOLADO de bouquet: firebase-admin fuera de la carpeta de servidor es la
# service account en el bundle. Mira sólo código (.ts/.tsx/.js/.jsx/.mjs/.cjs):
# package.json TIENE que declarar firebase-admin, y .env.example / apphosting.yaml
# nombran las variables sin ser código que se empaquete.
prohibir solo-servidor \
  '*/apps/tienda/*.ts|*/apps/tienda/*.tsx|*/apps/tienda/*.js|*/apps/tienda/*.jsx|*/apps/tienda/*.mjs|*/apps/tienda/*.cjs' \
  '*/apps/tienda/lib/server/*' \
  'firebase-admin|firebase-functions|PRIVATE_KEY|GOOGLE_APPLICATION_CREDENTIALS' \
  'firebase-admin, firebase-functions y las credenciales (PRIVATE_KEY, GOOGLE_APPLICATION_CREDENTIALS) viven sólo en apps/tienda/lib/server/. Fuera de ahí pueden terminar en el bundle del cliente. Escribí la función en lib/server/ y llamala desde el route handler, la server action o el Server Component.'
bloquea solo-servidor 'apps/tienda/app/api/pedidos/route.ts' "import { getFirestore } from 'firebase-admin/firestore';"
bloquea solo-servidor 'apps/tienda/lib/firebase.ts' "const clave = process.env.FIREBASE_PRIVATE_KEY;"
bloquea solo-servidor 'apps/tienda/lib/server.ts' "import { initializeApp } from 'firebase-admin/app';"
pasa    solo-servidor 'apps/tienda/lib/server/firebase.ts' $'import { initializeApp, cert } from \'firebase-admin/app\';\nconst clave = process.env.FIREBASE_PRIVATE_KEY;'
pasa    solo-servidor 'apps/tienda/app/api/pedidos/route.ts' "import { crearPedido } from '@/lib/server/pedidos';"
pasa    solo-servidor 'apps/tienda/package.json' '{ "dependencies": { "firebase-admin": "^13.0.0" } }'

# --- 3. Las reglas de Firebase no abren la base --------------------------------
# "if true", un allow sin condición y el modo de prueba de la consola
# (request.time < timestamp.date(...)) dejan leer y escribir a cualquiera que
# tenga la config pública de la app, que viaja en el bundle. El modo de prueba,
# encima, se cierra solo en la fecha y rompe producción ese día.
prohibir reglas-firestore \
  '*/firestore.rules|*/storage.rules' '' \
  "allow[^;]*:[[:space:]]*if[[:space:]]*\\(?[[:space:]]*true[[:space:]]*\\)?[[:space:]]*(;|\\}|\\|\\||//|$)|allow[[:space:]]+[a-z]+([[:space:]]*,[[:space:]]*[a-z]+)*[[:space:]]*;|request\\.time[[:space:]]*<[[:space:]]*timestamp" \
  'Escribí la condición real: request.auth, dueño del documento, rol. Si algo tiene que ser público (las fotos del catálogo), acotalo: allow get y no read/write, la ruta exacta y, en Storage, tipo y tamaño del archivo.'
bloquea reglas-firestore 'firestore.rules' $'rules_version = \'2\';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /productos/{id} {\n      allow read, write: if true;\n    }\n  }\n}'
bloquea reglas-firestore 'firestore.rules' "      allow read, write: if request.time < timestamp.date(2027, 1, 8);"
bloquea reglas-firestore 'firestore.rules' "      allow read;"
bloquea reglas-firestore 'storage.rules' $'service firebase.storage {\n  match /b/{bucket}/o {\n    match /{todo=**} {\n      allow read, write: if true;\n    }\n  }\n}'
pasa    reglas-firestore 'firestore.rules' $'rules_version = \'2\';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /productos/{id} {\n      allow read: if resource.data.publicado == true;\n      allow write: if request.auth != null && request.auth.token.admin == true;\n    }\n    match /pedidos/{id} {\n      allow update: if request.auth.uid == resource.data.cliente && request.time < resource.data.cierre;\n    }\n  }\n}'
pasa    reglas-firestore 'storage.rules' $'service firebase.storage {\n  match /b/{bucket}/o {\n    match /productos/{foto} {\n      allow get: if resource.contentType.matches(\'image/.*\');\n    }\n  }\n}'

# --- 4. Los componentes de UI son chicos ---------------------------------------
# Composición de la hoja a la página. Un archivo de 400 líneas "partido" con
# funciones privadas no partió nada. Los tests quedan afuera: partir una suite
# para bajar de 200 líneas sólo esconde cobertura. Vale igual para los widgets
# de la gestión (apps/gestion/lib/ui, ADR 008); en Dart el test es *_test.dart.
tope ui-chica \
  '*/apps/tienda/components/*|*/apps/gestion/lib/ui/*' '*/test/*|*/tests/*|*/__tests__/*|*.test.*|*.spec.*|*_test.dart' \
  200 \
  'Partí el componente o el widget: extraé la pieza hoja a su propio archivo y componela.'
bloquea ui-chica 'apps/tienda/components/Catalogo.tsx' '@lineas:201'
pasa    ui-chica 'apps/tienda/components/Catalogo.tsx' '@lineas:200'
pasa    ui-chica 'apps/tienda/components/Catalogo.test.tsx' '@lineas:400'
bloquea ui-chica 'apps/gestion/lib/ui/pantalla_pedidos.dart' '@lineas:201'
pasa    ui-chica 'apps/gestion/lib/ui/pantalla_pedidos.dart' '@lineas:200'
pasa    ui-chica 'apps/gestion/lib/ui/pantalla_pedidos_test.dart' '@lineas:400'

# --- 5. Zúko asomado está roto: no se usa hasta arreglarlo ----------------------
# Agus, 2026-12-09: al PNG del kit de marca (zuko-asomado.png) le falta el color de
# una patita. Está en apps/tienda/marca/ con el nombre asomadoRoto, y para usarlo
# hay que rehacerlo desde la imagen original. Esta regla se BORRA cuando el archivo
# arreglado reemplace al roto (y asomadoRoto pase a llamarse asomado).
prohibir asomado-roto \
  '*/apps/tienda/app/*|*/apps/tienda/components/*' '' \
  'asomadoRoto|zuko-asomado' \
  'Zúko asomado está roto: a una patita le falta el color. No se usa en la tienda hasta que se rehaga desde la imagen original (ver apps/tienda/marca/LEEME.md). Para "algo termina" o un estado vacío, mientras tanto, preguntale a Agus; no lo reemplaces por otra pose sin preguntar.'
bloquea asomado-roto 'apps/tienda/components/Pie.tsx' "import { asomadoRoto } from '@/marca';"
bloquea asomado-roto 'apps/tienda/app/page.tsx' "import asomado from '@/marca/zuko/stickers/zuko-asomado.png';"
pasa    asomado-roto 'apps/tienda/components/Pie.tsx' "import { stickers, poseSegun } from '@/marca';"
pasa    asomado-roto 'apps/tienda/marca/zuko.ts' "import asomadoPng from './zuko/stickers/zuko-asomado.png';"
