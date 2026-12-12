# ADR 019 — El CD de la tienda: a prueba solo, a producción con la aprobación de Agus

- **Fecha:** 2026-12-12
- **Estado:** aceptada y escrita. Qué corrió de verdad, en "Cómo se verificó".
- **Carril:** B ([workflows](../../workflows.md)): decide qué se publica, no toca
  cobros.
- **Decide:** Agus (el canal de prueba, la aprobación y crear el acceso en Google
  Cloud); Claude, el diseño técnico.
- **Sigue a:** [ADR 002](002-firebase-backend-y-hosting.md), que dejó el deploy a
  mano desde la copia local.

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

## Lo que no entra, y por qué

| Qué | Por qué todavía no | Entra cuando |
|---|---|---|
| **Reglas e índices de Firestore** | **La base no existe, y `firebase deploy --only firestore` la crea sola en `nam5`** (`deploy/firestore/prepare.js` de la CLI) si `firebase.json` no dice otra cosa. La ubicación no se cambia nunca ([ADR 002](002-firebase-backend-y-hosting.md)) | Agus elige la ubicación y se crea la base a propósito |
| Reglas de Storage | No hay bucket de Storage | Se crea, con la subida de comprobantes o fotos |
| Functions | No hay ninguna exportada | Entra la primera ([ADR 011](011-productos-stock-y-pedidos.md)) |
| La gestión (Hosting) | Es la pantalla de inicio de la plantilla, sin login: publicarla es abrir un panel interno vacío | Tiene su primera función y su login |

Cuando entren, van **antes** que la tienda, con `needs:`, en el orden de
[workflows](../../workflows.md).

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

**Con la corrida real:** falta — se completa después del primer push.
