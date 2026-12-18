# ADR 022 — La tienda lee el catálogo de Firestore

- **Fecha:** 2026-12-17
- **Estado:** **escrito, sin publicar.** Agus pidió el orden el 2026-12-17 ("hacelo") y
  después acotó: "lo único que quiero es leer los datos del back desde la tienda". Se
  implementó con las tres propuestas de "Abierto", que **Agus todavía no confirmó una por
  una**: si cambia alguna, es un cambio chico.
- **Carril:** D (la tienda muestra precios y stock; [workflows](../../workflows.md)).
  Nada cobra: el checkout es otro ADR.
- **Decide:** Agus las tres de "Abierto". El diseño técnico lo propone Claude.

## Contexto

`/tienda` y el carrito leen `apps/tienda/lib/catalogo-simulado.ts` y
`lib/deposito-simulado.ts`, inventados. El backend ya está publicado y las reglas dejan
leer `productos` a cualquiera, de a 100 como mucho
([ADR 011](011-productos-stock-y-pedidos.md)). Los productos de prueba se cargan con el
script de la enmienda del 2026-12-17 del mismo ADR. **La tienda no tiene Firebase
instalado.**

Lo que el documento de Firestore **no** tiene y la tienda hoy muestra: el material, el
plazo "se imprime en N días", la fecha de un drop, el color de fondo de cada card, los
"Elegidos por Zúko", "nuevo", y el nombre, la bajada y el color de cada colección
(`coleccion` es sólo un texto).

## Decisión propuesta

### 1. Se lee en el servidor, con `firebase-admin`

La página `/tienda` es un componente de servidor. `leerCatalogo()`, en
`apps/tienda/lib/server/catalogo.ts`, lee `productos` con `firebase-admin` (la regla de
guardia `solo-servidor` no deja usarlo fuera de `lib/server/`), y la página le pasa el
catálogo a la llegada y a los estantes; el carrito, que corre en el navegador, recibe por
props lo que se vende (`vendibles`) en vez de importar el depósito simulado.

| Pieza | Qué hace |
|---|---|
| `lib/catalogo/tipos.ts` | Lo que dibuja la tienda (`Producto`, `Caja`, `Vendible`, `Catalogo`) |
| `lib/catalogo/decir.ts` | Precio, disponibilidad y color dichos en pantalla (lo usa también el carrito) |
| `lib/catalogo/presentacion.ts` | Lo que Firestore no guarda (sección 3) |
| `lib/catalogo/traducir.ts` | Del documento de Firestore al `Catalogo`, puro, con `traducir.test.ts` al lado |
| `lib/server/catalogo.ts` | Lee Firestore, guarda en caché y resuelve las fotos de `@/marca` |

De cada producto se vende **la primera variante prendida** (por id). Las demás variantes
todavía no se muestran: los productos de prueba tienen una sola. Se vuelve a mirar con la
primera figura de varios colores o tamaños.
- En App Hosting, `firebase-admin` entra con la cuenta del servicio: **sin claves**. En
  `next dev`, con las credenciales de `gcloud auth application-default login`.
- Al navegador no llega ningún SDK de Firebase: cero peso de más.
- `firebase-admin` se saltea las reglas, así que la función lee **sólo** los documentos
  de `productos` (nunca `privado/`), descarta los apagados (`activo: false`, y las
  variantes con `activa: false`) y valida cada documento contra el contrato. Uno que no
  cumple se saltea y se loguea: una tienda con un producto de menos es mejor que una
  tienda caída.

### 2. El contrato, copiado como en `functions/`

App Hosting sube sólo `apps/tienda` (`rootDir` en `firebase.json`), así que un import a
`packages/contratos` se rompería al publicar: el mismo problema que ya resolvió
`functions/`. `scripts/sincronizar_contratos.sh` copia también a `apps/tienda/lib/contratos/`,
y `--verificar` (en el CI) mira las dos copias. La tienda suma `zod` y `firebase-admin`
como dependencias.

### 3. Lo que no está en Firestore, en la tienda, como presentación

`lib/catalogo/presentacion.ts` guarda el nombre, la bajada y el color de cada
colección, el color de fondo de cada card y la lista de elegidos y nuevos por slug
(`TODO(dato): inventado`, como hoy). Las fotos `marca:vistas/{pose}/{vista}` se
traducen a los renders de `@/marca`; un link de Commons pasa como está. El material no
se muestra, y sin el tamaño de la tirada una limitada dice "Quedan 7 · no se reimprime"
en vez de "Quedan 7 de 30" (y no dibuja la barra de la tirada). `TicketDrop`, la fila
"Es de" y la barra quedan en el código, sin datos que las prendan, hasta que el backend
guarde la fecha de la preventa, el material y la tirada.

### 4. Caché

`cacheComponents` ya está prendido en `next.config.ts` (lo trajo `create-next-app`; el
índice tiene el pendiente). La lectura va en una función con `'use cache'` y
`cacheLife({ stale: 60, revalidate: 240, expire: 290 })`: se refresca a los 4 minutos.
**Menos de 5 minutos a propósito:** con 5 o más, Next la ejecuta al compilar (la
documentación de esta versión, `cacheLife`, "Prerendering behavior") y ni el CI ni el
build tienen por qué tener credenciales de Firestore. Con menos, la lectura pasa cuando
entra una visita, y la página la espera dentro de un `<Suspense>` cuyo relleno es el
amarillo de la llegada, del alto de la pantalla. Consecuencia: el HTML que sale de la
compilación no trae el catálogo (ni el título); lo trae la respuesta a la visita. El
stock que se ve puede estar atrasado unos minutos; el que cuenta lo decide `crearPedido`
al comprar, que vuelve a leer todo en una transacción.

## Abierto — lo decide Agus

| | Propuesta | Por qué |
|---|---|---|
| a. Cada cuánto se refresca | **4 minutos** (se propuso 5; con 5 o más, Next lee Firestore al compilar: sección 4) | El stock se ve con unos minutos de atraso; comprar lo revisa igual. Más corto cuesta más lecturas (ver costo) |
| b. Stock 0 en una figura que no es limitada | **"Se imprime a pedido"**, sin días | Las reglas del 2026-12-15 dicen que no se promete plazo de impresión (ADR 011, enmienda). TODO(dato): el texto |
| c. Los drops (los tickets de "De series") | **Se muestran como cards comunes** hasta que exista la preventa con fecha | El documento no tiene fecha de lanzamiento. La sección de tickets vuelve cuando el backend la guarde |

## Lo que se descartó, y por qué

- **El SDK web de Firebase en el navegador:** suma peso a cada visita, pide la config
  pública y App Check, y cada visita lee Firestore sin caché.
- **El SDK web en el servidor:** respeta las reglas, pero pide la config web y no suma
  nada sobre `firebase-admin`, que ya se usa en `functions/`.
- **La API REST de Firestore con `fetch`, sin dependencia:** obliga a escribir un
  traductor del formato de Firestore. CLAUDE.md pide una dependencia conocida antes que
  código propio.
- **Sumar color, elegidos y plazos al contrato:** es cambiar el backend (otro deploy)
  por datos de presentación que todavía son inventados. Vuelve cuando haya gestión.

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firestore:** cada vez que se vence la caché, una lectura por producto (hoy,
  14). Refrescando cada 4 minutos con una instancia, el peor caso (visitas todo el día) son
  360 × 14, unas 5.000 lecturas por día, contra 50.000 gratis. La caché vive en la memoria de cada instancia:
  con más instancias, se multiplica por las instancias. Sin medir: se mide en la consola
  después del deploy.
- **Instalar en esta máquina:** `zod` ya está en la caché de npm; `firebase-admin` también
  (está en `functions/node_modules`). Se toca el lockfile con `npm install
  --package-lock-only`. Para mirarlo en `next dev` hay que instalar de verdad, una sola
  vez y sin cortarlo.
- **La RAM:** `next dev` con la página nueva, lo mismo que hoy.

## Lista de tareas

1. ✅ `sincronizar_contratos.sh`: copia (con imports `.ts`) y verificación también en
   `apps/tienda/lib/contratos/`; `--autoprueba` con dos casos nuevos.
2. ✅ Dependencias de la tienda: `zod` y `firebase-admin`.
3. ✅ `lib/server/catalogo.ts`: lee, guarda en caché, resuelve las fotos.
4. ✅ `lib/catalogo/presentacion.ts`, `decir.ts` y `tipos.ts`.
5. ✅ `lib/catalogo/traducir.ts`, con `traducir.test.ts` (corre en CI).
6. ✅ `/tienda` y el carrito reciben el catálogo por props; se borró `deposito-simulado.ts`.
   **`catalogo-simulado.ts` queda** sólo para el laboratorio (`components/experimentos/Calibre.tsx`):
   se borra con él cuando Agus elija entre las propuestas del taller experimental. Las fotos
   son las mismas, así que la cuenta de descarga del ADR 016 no cambia.
7. Verificar: CI en verde; en `next dev`, `/tienda` con los productos de la base (control
   positivo) y sin ninguno que no esté (control negativo); después, el canal de prueba, donde
   además se ve si la cuenta de App Hosting puede leer Firestore (si no, le falta un rol de
   lectura de Datastore).

## Cómo se verifica

- **Positivo:** los 14 productos cargados se ven en `/tienda` con su precio y su stock; cambiar
  el stock de uno en la consola se ve al vencerse la caché.
- **Negativo:** un producto apagado (`activo: false`) no aparece; un documento roto a propósito
  no tira la página.
- **El carrito:** en una limitada, agregar más unidades que el stock no deja; una figura
  común se repone (se imprime lo que falte), igual que con el simulado.
