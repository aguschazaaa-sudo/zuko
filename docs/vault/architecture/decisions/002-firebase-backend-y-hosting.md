# ADR 002 — Firebase de backend y de hosting: la tienda en App Hosting y la gestión en Hosting

- **Fecha:** 2026-12-09
- **Estado:** aceptada · enmendada el 2026-12-11: el proyecto existe y las dos
  verificaciones se cerraron (ver "Enmienda del 2026-12-11") · desde el
  2026-12-12 la tienda la publica el CD, con un segundo backend de prueba
  ([ADR 019](019-cd-de-la-tienda.md)); lo de "se despliega desde la copia local"
  queda como plan B
- **Decide:** Agus

## Contexto

Agus domina Firebase (contexto de negocio en `docs/privado/`, no versionado).
La tienda necesita SSR ([ADR 003](003-stack-de-la-tienda.md)), un backend para
cobrar ([ADR 004](004-contrato-de-cobros.md)) y un lugar privado para los
comprobantes. **El proyecto de Firebase todavía no existe.**

## Decisión

- **Backend en Firebase**, en todo lo que sea compatible: Firestore, Storage,
  Cloud Functions, y Auth para quien administra (lo pide
  [ADR 004](004-contrato-de-cobros.md): los comprobantes son sólo para admin).
- **Hosting en Firebase:**

  | App | Dónde | Por qué |
  |---|---|---|
  | `apps/tienda` | **App Hosting** | Next.js con SSR |
  | `apps/gestion` (cuando exista) | **Firebase Hosting** | panel interno |

- **Deploy:** Claude pregunta antes (`ask`). La intención es CI/CD con GitHub
  Actions apenas haya repo. Los comandos y el orden están en
  [workflows](../../workflows.md).
- **Se decide al crear el proyecto, y no se cambia después:**
  - el **nombre y el ID** del proyecto — TODO(dato). El ID es para siempre;
  - la **ubicación de Firestore** — TODO(dato). Tampoco se cambia;
  - la **región de App Hosting** — TODO(dato).

## Lo que falta verificar

Se destraba al crear el proyecto, **antes del primer deploy**:

1. **¿App Hosting pide plan Blaze?** Si es así, el proyecto pasa a Blaze antes
   del primer deploy de la tienda, y eso dispara `presupuesto` y el número de
   este ADR ([índice](../../_index.md)).
2. **¿Construye desde una rama de GitHub?** Si es así, el deploy de la tienda
   **reconstruye desde el HEAD** de esa rama. Y si los rollouts automáticos
   están prendidos, **un push a la rama viva es un deploy**, aunque el cambio
   sólo haya tocado documentación.

## Enmienda del 2026-12-11: el proyecto existe

Agus pidió crearlo "que se llame zuko" (carril B).

- **ID `zuko-3d`, nombre visible "zuko".** El ID `zuko` lo rechazó Google:
  `project_id must be at least 6 characters long`. Agus eligió `zuko-3d` entre
  `zuko-3d`, `zuko-tienda` y `zuko-figuras`. Es para siempre. Va en
  `.firebaserc` como `default`.
- **Plan Blaze**, desde el 2026-12-11: lo pasó Agus (verificado con
  `gcloud beta billing projects describe zuko-3d` → `billingEnabled: True`).
- **App Hosting: backend `tienda`, región `us-east4` (Virginia)**, con su web app
  de Firebase del mismo nombre. URL:
  `https://tienda--zuko-3d.us-east4.hosted.app`.
  - **Por qué `us-east4`:** no hay región de App Hosting en Sudamérica (las que
    hay: `us-central1`, `us-east4`, `us-east5`, `asia-east1`, `asia-southeast1`,
    `europe-west4`, según
    [about-app-hosting](https://firebase.google.com/docs/app-hosting/about-app-hosting)).
    La costa este se eligió por cercanía a Argentina, **razonado y sin medir**:
    gcping.com cerró, y un ping a una API de Google contesta en el borde más
    cercano, no en la región. Pesa menos de lo que parece: App Hosting sirve con
    CDN, y la región se nota en lo que se arma en el servidor sin caché.
  - **Descartadas:** `us-central1` (Iowa, más lejos de la costa por donde entra
    el tráfico de Sudamérica, sin medir) y `us-east5` (Columbus, más nueva; sin
    verificar qué servicios tiene).
  - **Consecuencia:** la ubicación de Firestore (todavía TODO(dato)) conviene
    que quede en la misma región, o cada lectura de la tienda cruza de región.
- **Se despliega desde la copia local, sin GitHub.** El backend se creó con
  `--non-interactive` y no tiene repositorio vinculado (la API del backend no
  devuelve `codebase`). La entrada `apphosting` de `firebase.json` **compila en
  la nube** (`localBuild: false`): acá no se compila
  ([ADR 008](008-esqueleto.md)).

### Por qué el `ignore` de `apphosting` es una lista blanca (NO REVERTIR)

**2026-12-11, primer deploy.** Con `rootDir: "apps/tienda"` y un `ignore` de
cinco nombres, la CLI subió **todo el repo** (353 archivos) a un bucket del
proyecto. Al compilar en la nube, la CLI (15.10.0,
`lib/deploy/apphosting/util.js`) zipea la **carpeta del proyecto**, no el
`rootDir`, y respeta sólo el `.gitignore` de la raíz. Así entraron
`.claude/launch.json` y la configuración del editor de la gestión, que ignora
un `.gitignore` interno. `docs/privado/` se salvó porque lo ignora la raíz.
**Ninguna clave se filtró:** el bucket lo leen sólo los miembros del proyecto
(un pedido anónimo da 403), y lo subido no tenía claves (escaneado). Es la
tercera vez que conectar Firebase deja algo expuesto o a punto de estarlo
(Agus), y esto se cerró antes de que lo fuera.

El arreglo: el `ignore` arranca con `/*`, `!/apps`, `/apps/*`, `!/apps/tienda`
(todo afuera salvo la tienda; **sin barra final**: con `!/apps/` el zip quedó
vacío) y suma los patrones de claves (`.env*`, `*.pem`, `*.key`, cuentas de
servicio). **Cómo se verifica**, sin desplegar: un simulacro que llama a
`createArchive` de la CLI con esta configuración, con un `.env`, una `.pem` y
una clave de cuenta de servicio falsos dentro de la tienda. Dio 268 archivos,
exactamente los que git rastrea en `apps/tienda`, y ninguno de los falsos.
El simulacro se repite si se toca el `ignore` o se actualiza la CLI.

### Las dos verificaciones, cerradas

1. **¿App Hosting pide Blaze? Sí.** Lo dice la
   [página de costos](https://firebase.google.com/docs/app-hosting/costs): "App
   Hosting requires a project that's on the pay-as-you-go Blaze pricing plan."
   Antes de Blaze, la CLI devolvía 403 al habilitar la API.
2. **¿Construye desde una rama de GitHub? Hoy no.** Puede, pero este backend no
   está vinculado: **un push a `main` no es un deploy**. El deploy es
   `firebase deploy --only apphosting`, y sube **la copia de trabajo** de
   `apps/tienda`, incluido lo que no esté commiteado. Por eso, antes de
   desplegar: `git status --porcelain apps/tienda` tiene que dar vacío.

### Primer deploy (2026-12-11)

Rollout `build-2026-12-11-001`, `SUCCEEDED`, desde `cd202f0`. Se llevó los
polizones de la tienda de [`_pendiente_deploy.md`](../../_pendiente_deploy.md)
(movidos al [changelog](../../changelog/_log.md)). Cómo se verificó, en el
[índice](../../_index.md).

## Por qué entra `_pendiente_deploy.md`

El deploy arrastra todo lo mergeado, no sólo tu cambio. Si App Hosting
construye desde la rama (punto 2), cada rollout se lleva lo que haya en el
HEAD: un cambio de carril E que se mergeó sin deploy propio viaja **de
polizón** en el próximo rollout, aunque lo dispare otra persona por otro
motivo. Por eso [`_pendiente_deploy.md`](../../_pendiente_deploy.md) entra hoy,
antes del primer commit, y quien despliega lo lee primero.

Si la verificación diera que App Hosting no construye desde la rama, el archivo
**se queda igual**: `firebase deploy` (reglas, functions, Hosting) publica lo
que hay en la copia de trabajo, y eso también incluye lo que mergearon otros.
Cambiaría la redacción de esta sección, no la regla.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Vercel | El hosting es Firebase (Agus, 2026-12-09). La tienda y su backend quedan en el mismo proyecto y con la misma CLI. |
| Shopify o Tiendanube | La tienda es propia ([ADR 003](003-stack-de-la-tienda.md)). Con una plataforma así, el backend y el cobro serían los de ella. |

## Costo en el recurso escaso — campo obligatorio

**App Hosting (2026-12-11, Blaze), según la
[página de costos](https://firebase.google.com/docs/app-hosting/costs):**

| Recurso | Sin cargo por mes | Después |
|---|---|---|
| Tráfico saliente | 10 GiB | USD 0,15 por GiB con caché; 0,20 sin caché |
| Compilación (Cloud Build) | 2500 minutos | USD 0,006 por minuto |
| Servidor (Cloud Run) | 180.000 vCPU-s, 360.000 GiB-s, 2 millones de pedidos | USD 0,000024 por vCPU-s; 0,0000025 por GiB-s; 0,40 por millón de pedidos |
| Imagen guardada (Artifact Registry) | 0,5 GB | USD 0,10 por GB por mes |
| Fuente subida (Cloud Storage, deploy desde la copia local) | 5 GB-mes | sin leer |

- La cuota sin cargo es **por cuenta de facturación**, no por proyecto: la
  comparten los otros proyectos de esa cuenta.
- El ejemplo de la página: unos USD 0,01 por mes con 10.000 visitas; unos
  USD 70 con un millón. No hay mínimo mensual.
- Lo medido acá: el primer deploy subió **9,5 MiB** de fuente. Cada deploy es
  una compilación; sus minutos no se midieron (TODO: mirarlos en Cloud Build).
- **Sin tope todavía:** ni alerta de presupuesto ni máximo de instancias
  (`maxInstances` en `apphosting.yaml`). Pendiente en el
  [índice](../../_index.md).

**Cuota de Firestore: sin medir — TODO(dato).** La cuenta que hay que hacer
cuando la tienda lea productos:

```
lecturas de Firestore por render × renders por día = N/día
contra la cuota diaria de lecturas sin cargo
```

- Factor conocido: unos 15 productos al lanzar (contexto de negocio).
- Factor desconocido: visitas por día — TODO(dato).
- La cuota sin cargo de lecturas se lee en la documentación de Firebase al
  crear el proyecto, con el enlace, y se escribe acá. No se pone de memoria.
- La trampa: una lectura **por visitante** escala con el tráfico; una **por
  cambio del catálogo**, no. Cómo cachea la tienda se decide con este número.

**RAM:** nada de esto corre en la máquina, salvo los emuladores. Sin medir:
se miden antes de dejarlos corriendo al lado de `next dev`.

**Minutos de CI:** no escasean en un repo público (a verificar,
[ADR 007](007-repo-publico.md)).

## Cómo se verifica

- **El proyecto existe:** `firebase projects:list` lo muestra con el ID elegido
  (positivo); un ID inventado no aparece (negativo).
- **Blaze:** en la consola de Firebase, la sección de uso y facturación.
- **La rama:** con App Hosting conectado, un commit canario a la rama viva
  dispara un rollout que muestra ese commit (positivo); un push a otra rama no
  dispara nada (negativo).
- **Lo publicado:** con `verificar_release.sh` y el agente `auditor-produccion`,
  que entran con el primer deploy a una URL pública.

## ⚠️ EXTRAPOLADO

- **Región:** en bouquet (septiembre de 2026), App Hosting no tenía región en
  Sudamérica, y la ubicación de Firestore no se podía cambiar después. Se
  revisa al crear el proyecto.
- **El polizón:** en PadelPunilla, un deploy de UI publicó un botón "Borrar mi
  cuenta" mergeado días antes, que llamaba a una función que no existía.
