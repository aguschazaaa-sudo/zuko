# ADR 019 — El CD de la tienda: a prueba solo, a producción con la aprobación de Agus

- **Fecha:** 2026-12-12
- **Estado:** **aceptada y hecha**: el circuito entero corrió el 2026-12-12.
- **Carril:** B ([workflows](../../workflows.md)): decide qué se publica, no toca
  cobros.
- **Decide:** Agus (el canal de prueba, la aprobación y crear el acceso en Google
  Cloud); Claude, el diseño técnico.
- **Sigue a:** [ADR 002](002-firebase-backend-y-hosting.md), que dejó el deploy a
  mano desde la copia local.

> **Enmendado el 2026-12-31 por el [ADR 023](023-un-solo-pipeline.md):** CI, CD, Sonar y ZAP
> son un solo archivo, `cd.yml`. Donde acá dice `ci.yml`, `sonar.yml` o `zap.yml`, es un job de ése.

## Contexto

Cada deploy de la tienda salía a mano, con la CLI, desde la copia de trabajo de
Agus: subía lo que hubiera en la carpeta, commiteado o no, y directo a la única
URL. Agus: "hacemos el CD", "y un CD a el channel de prueba".

## Decisión

```
push a main → CI en verde → canal de prueba (solo) → Agus aprueba → producción
```

| | Prueba | Producción |
|---|---|---|
| Backend de App Hosting | `tienda-prueba` (creado el 2026-12-12) | `tienda` (el que ya estaba) |
| URL | `https://tienda-prueba--zuko-3d.us-east4.hosted.app` | `https://tienda--zuko-3d.us-east4.hosted.app` |
| Cuándo | Sola, si cambió la tienda y el CI dio verde | Queda esperando; Agus la aprueba en GitHub |
| Buscadores | Cerrada (`robots.txt`, lo escribe el CD) | Abierta |

- **`.github/workflows/cd.yml`**, aparte del CI. Arranca cuando el CI termina en
  `success` sobre un push a `main`, o a mano desde la pestaña Actions (también
  exige el CI en verde). Publica **ese commit**, no una copia de trabajo.
- **`scripts/que_desplegar.sh`** decide si hay algo para publicar. Compara contra
  lo que cada tienda **está sirviendo**, no contra el push anterior: el CD escribe
  el commit en `/version.txt`. Así, lo que falló o no se aprobó viaja en el push
  siguiente, y un push de documentación no compila nada. Lo publicado nunca vuelve
  atrás: una corrida vieja aprobada tarde se frena.
- **`scripts/verificar_release.sh`** corre después de cada deploy: el commit
  servido, el título de cada página, los archivos que pide la portada, y como
  control negativo dos rutas que tienen que dar 404.
- **Una sola aprobación pendiente:** al quedar lista una corrida nueva, retira las
  que esperaban. La nueva las incluye.
- **Claude no aprueba producción**, aunque la sesión de `gh` de esta máquina
  podría: la aprobación es la decisión de Agus.

### Entra a Google Cloud sin claves

GitHub firma quién es cada corrida y Google le presta la cuenta `cd-github` por
un rato (Workload Identity Federation). **No hay ninguna clave guardada**: el repo
es público ([ADR 007](007-repo-publico.md)) y lo que no existe no se filtra.

- Sólo entra **este repo** (por número, no por nombre), desde **`cd.yml` en
  `main`** y en los entornos `prueba` o `produccion`. Renombrar `cd.yml` lo deja
  afuera: hay que cambiar la condición del proveedor `zuko`.
- Permisos de `cd-github`: `firebaseapphosting.developer`, `firebase.viewer`,
  `serviceusage.serviceUsageConsumer` y `storage.bucketViewer` en el proyecto;
  escribir archivos nuevos en el bucket de fuentes de App Hosting; y actuar como
  la cuenta que corre la tienda. **No puede** cambiar permisos, crear ni borrar
  backends, leer secretos ni tocar Firestore.
- **Límite conocido:** la cuenta es una para los dos canales. Lo que separa prueba
  de producción es la aprobación de GitHub, no Google Cloud.

### La CLI del CD es más nueva que la local, a propósito (NO IGUALAR HACIA ABAJO)

La 15.10.0 (la de la máquina de Agus) crea una cuenta de servicio y reescribe los
permisos del proyecto **en cada deploy**, y falla si no puede: habría que darle al
robot las llaves de todo el proyecto. La 15.39.0 sólo avisa. Leído en el código de
las dos (`apphosting/backend`). Está fija en `FIREBASE_TOOLS`. El aviso "Failed to
grant roles to the default App Hosting compute service account" en el log del CD
es lo esperado.

### Enmienda (2026-12-12): qué espera, y qué mira antes

Con el [ADR 020](020-lo-barato-primero-en-el-ci.md), el CI saltea las apps que no
cambiaron **desde el último verde**: un CI en verde sigue queriendo decir que esa tienda
compiló. Ya no espera a Sonar ni a ZAP. Que las dos entradas de `apphosting` sean iguales
lo exige ahora el CI, no el CD.

## Lo que no entra, y por qué

| Qué | Por qué todavía no | Entra cuando |
|---|---|---|
| ~~**Reglas e índices de Firestore**~~ (entran el 2026-12-16, enmienda de abajo) | **La base no existe, y `firebase deploy --only firestore` la crea sola en `nam5`** (`deploy/firestore/prepare.js` de la CLI) si `firebase.json` no dice otra cosa. La ubicación no se cambia nunca ([ADR 002](002-firebase-backend-y-hosting.md)) | Agus elige la ubicación y se crea la base a propósito |
| Reglas de Storage | No hay bucket de Storage | Se crea, con la subida de comprobantes o fotos |
| ~~Functions~~ (entran el 2026-12-16) | No hay ninguna exportada | Entra la primera ([ADR 011](011-productos-stock-y-pedidos.md)) |
| La gestión (Hosting) | Es la pantalla de inicio de la plantilla, sin login: publicarla es abrir un panel interno vacío | Tiene su primera función y su login |

Cuando entren, van **antes** que la tienda, con `needs:`, en el orden de
[workflows](../../workflows.md).

### Enmienda (2026-12-16): entra el backend, con producción

Agus eligió (2026-12-16): base en **`us-east4`**, **un solo proyecto** (`zuko-3d`)
por ahora, y el backend **por el CD**. Carril B (cambia qué se publica) sobre código
del carril D.

- **Reglas, índices y functions salen en el job `produccion`**, con la misma
  aprobación de Agus y en orden: reglas e índices → functions → tienda. No en el
  canal de prueba: con una sola base, prueba y producción comparten el backend.
- **Sale sólo si cambió:** `que_desplegar.sh` mira un tercer argumento (`tienda`,
  `backend` o `todo`). Producción se mueve con `todo`; el backend, con `backend`.
- **La tienda se vuelve a publicar con el backend**, aunque no haya cambiado: el
  backend no tiene `version.txt` propio, y así el de la tienda de producción dice
  también qué commit tiene el backend. Cuesta una compilación de la tienda.
- **Guarda de la ubicación:** antes de tocar Firestore, el job exige que la base
  `(default)` exista y esté en `us-east4`. **La base la crea Agus a mano**: si no,
  `firebase deploy` la crearía sola en `nam5`, para siempre.
- **Verificación después de desplegar:** las siete functions en `us-east4`, ninguna
  en otra región (control negativo: `us-central1` es la región por defecto), y el
  job de Cloud Scheduler cada 30 minutos.
- **Pendiente:** el proyecto de prueba aparte, **antes del checkout** (que haya
  pedidos de prueba).

**Lo que hace Agus antes del primer deploy del backend** (una sola vez):

1. Crear la base: Firestore → Crear base de datos → edición Standard → ubicación
   **`us-east4`** → modo producción.
2. Dar permisos a `cd-github@zuko-3d.iam.gserviceaccount.com`. Confirmados en la
   documentación de Firebase para desplegar functions: `roles/cloudfunctions.developer`
   y `roles/iam.serviceAccountUser` (sobre la cuenta que corre las functions,
   `PROYECTO-compute@developer.gserviceaccount.com`). **A confirmar en la primera
   corrida** (la documentación leída no los nombra): `roles/firebaserules.admin`
   (reglas), `roles/datastore.indexAdmin` (índices), `roles/datastore.viewer` (leer
   la ubicación de la base), `roles/cloudscheduler.admin` (la programada) y
   `roles/artifactregistry.admin` (la política de limpieza de imágenes). Si falta
   uno, el paso falla y dice cuál.
3. Habilitar las APIs: Cloud Functions, Cloud Run, Cloud Build, Artifact Registry,
   Cloud Scheduler, Eventarc y Firestore (lista sin confirmar en la documentación).

Con esto, `cd-github` **sí** toca Firestore y functions: el párrafo de abajo
("No puede… tocar Firestore") vale hasta esta enmienda.

**Hecho el 2026-12-17 (pasos 2 y 3), con la cuenta de Agus desde `gcloud`:**

- **Roles de `cd-github` en el proyecto**, leídos después con `gcloud projects
  get-iam-policy` (no con el "ok" de cada comando): los cuatro de la tienda
  (`firebaseapphosting.developer`, `firebase.viewer`,
  `serviceusage.serviceUsageConsumer`, `storage.bucketViewer`) más
  `firebaserules.admin`, `datastore.indexAdmin`, `datastore.viewer`,
  `cloudfunctions.developer`, `run.admin`, `cloudscheduler.admin` y
  `artifactregistry.admin`. **`run.admin` no estaba en la lista de arriba:** las
  functions de segunda generación corren sobre Cloud Run, y el deploy las crea y
  les da permisos ahí.
- **`iam.serviceAccountUser` sobre `PROYECTO-compute@developer.gserviceaccount.com`**
  (la cuenta que corre las functions), y es el único permiso de esa cuenta.
- **`iam.serviceAccountUser` también sobre `zuko-3d@appspot.gserviceaccount.com`**
  (la cuenta de App Engine), dado el mismo día: la corrida `49842521735`, intento
  3, ya pasó reglas e índices y frenó en functions con `Missing permissions
  required for functions deploy… iam.serviceAccounts.ActAs` sobre esa cuenta.
  La documentación leída no lo nombraba. El intento 2 había frenado antes, en
  reglas, con un 403: corrió nueve minutos antes de que se dieran los roles.
- **APIs prendidas:** Cloud Functions, Cloud Build, Artifact Registry, Cloud Run,
  Eventarc, Pub/Sub, Cloud Storage y Cloud Scheduler; Firestore y Firebase Rules ya
  estaban. Pub/Sub y Storage no estaban en la lista de arriba. **Cloud Billing**
  se prendió después, el mismo día: el intento 4 frenó en functions con
  `Permissions denied enabling cloudbilling.googleapis.com` (la CLI la usa para ver
  que el proyecto esté en Blaze, y `cd-github` no puede prender APIs, a propósito).
- **Sigue sin probar** que alcancen: lo dice la primera corrida del CD con backend.
  Si falta uno, el paso falla y nombra el permiso.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Vincular App Hosting a GitHub (rollout en cada push) | Publica sin esperar al CI ni a Agus, y también los push de documentación |
| Una clave de cuenta de servicio como secreto de GitHub (lo que decía el pendiente) | Es una clave que vence, se rota y se puede filtrar. Sin clave hace lo mismo |
| Un canal de Firebase Hosting para la tienda | La tienda necesita servidor (SSR) y eso es App Hosting, que no tiene canales. Para la gestión sí van a servir |
| Otro proyecto de Firebase para prueba (lo que recomienda [Firebase](https://firebase.google.com/docs/app-hosting/multiple-environments)) | Hoy la tienda no lee ni escribe datos: no hay nada que separar. **Se reabre** cuando lea Firestore o cobre: prueba no puede tocar pedidos reales |
| Producción sola si prueba anduvo | Agus eligió aprobar: nadie la miró antes |
| Un job de deploy adentro de `ci.yml` | El CI cancela la corrida anterior en cada push; un deploy no se corta a la mitad. Y `ci.yml` está en la lista blanca porque no despliega |

## Costo en el recurso escaso — campo obligatorio

- **Compilación:** cada cambio aprobado compila **dos veces** (prueba y
  producción) contra 2500 minutos sin cargo por mes por cuenta de facturación
  ([ADR 002](002-firebase-backend-y-hosting.md)). De crear el rollout a terminar
  tardaron unos 2 a 3 minutos los tres del 2026-12-12 (API de App Hosting):
  alrededor de 5 minutos por cambio, unos 500 cambios por mes.
- **Servidor:** `tienda-prueba` sin visitas no corre. Sigue sin tope
  (`maxInstances`, pendiente del [índice](../../_index.md)), y ahora son dos.
- **Firestore:** cero, la tienda no lo usa.
- **RAM de la máquina:** cero. Es lo que se gana: ya no se sube nada desde acá.

## Cómo se verificó

**Acá, 2026-12-12:**
- `que_desplegar.sh` contra un servidor local con un `version.txt` a medida: mismo
  commit, sólo documentación y corrida vieja dan "no"; la tienda cambiada, un
  commit desconocido y una página de error dan "si"; un commit inventado sale 2.
- `verificar_release.sh` contra producción, que todavía no tenía `version.txt`:
  falla en eso y sólo en eso, y lo demás da bien (control negativo del script).
- Las dos entradas de `apphosting` en `firebase.json` son iguales salvo
  `backendId`; el CD lo exige en cada corrida.
- La cuenta `cd-github` no tiene claves, y sus permisos son los de arriba.

**Con la corrida real, 2026-12-12**, CD `49007296884` sobre `06c18f6`:
- **Llegó solo a prueba:** CI en verde (seis jobs) → `Canal de prueba` en `success`
  en 3 min 39 s → `Producción` en `waiting`, sin publicar nada.
- **Es ese commit:** `verificar_release.sh` corrido también desde la máquina de Agus
  da todo bien contra la URL de prueba.
- **Se subió sólo la tienda** (la CLI es otra: había que repetir la prueba del
  `ignore` del [ADR 002](002-firebase-backend-y-hosting.md)): el paquete bajado del
  bucket tiene los 346 archivos que git rastrea en `apps/tienda`, más `version.txt`
  y `robots.txt`. Ni el archivo de acceso de la corrida ni nada de afuera.
- **Mirada** en el navegador integrado: `/tienda` y la portada se ven, sin errores en
  la consola. En `/tienda`, ninguna foto rota; 8 de 36 no habían terminado de cargar.
- **Control negativo:** el CI del commit anterior quedó `cancelled` y su CD
  (`49007077082`) se salteó entero. Producción siguió igual: `/version.txt` da 404.
- Aparece el aviso esperado de la CLI sobre los permisos, y el deploy sigue.

**El circuito entero, el mismo día**, CD `49015162689` sobre `fc29436` (con las
cabeceras de seguridad del [ADR 018](018-dependabot-y-zap.md)):
- **Prueba, aprobación y producción:** los cuatro jobs en `success`; la aprobación de
  `produccion` la dio Agus. El job de producción tardó casi 7 minutos (el de prueba, 3).
- **Producción sirve ese commit:** `verificar_release.sh` desde esta máquina da todo
  bien. Control negativo: pidiéndole el commit anterior, falla.
- **La aprobación vieja se retiró sola:** la corrida `49007296884`, que esperaba,
  quedó `cancelled` cuando la nueva estuvo lista.
- **Un push de documentación no publica:** `que_desplegar.sh` con el HEAD siguiente,
  que sólo tiene documentación, da "no" en los dos canales.

**No se verificó:** el disparo a mano desde Actions, ni volver atrás con un `revert`.
