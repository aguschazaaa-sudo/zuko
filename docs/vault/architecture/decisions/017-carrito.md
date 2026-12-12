# ADR 017 — El carrito: un panel al costado, en `/tienda`

- **Fecha:** 2026-12-12
- **Estado:** **aceptada.** Agus probó tres formas en un laboratorio y eligió el mismo día:
  "me quedo con el panel, hacelo oficial, descartás los otros". Está en `/tienda`; el
  laboratorio y las otras dos se borraron.
- **Carril:** D (toca el total y el stock; [workflows](../../workflows.md)), en su
  primera parte: nada cobra y nada reserva. `revisor-de-riesgo` todavía no existe (entra
  con el checkout): lo revisó en frío un subagente de sólo lectura.
- **Decide:** la forma, Agus. El diseño técnico lo propone Claude.

## Contexto

Agus, 2026-12-12: "vamos a maquetar el tema del carrito, visualmente y ya un poquito de
código […] que sea lindo y dinámico, no una ceremonia; medios de pago y tal después
vemos; capaz hacelo tipo laboratorio, y vemos diferentes formas de acomodarlo". Ofreció
pasar el stock simulado a Firebase **si hacía falta**.

## Decisión

### 1. Una lógica, y la forma encima

| Pieza | Qué es |
|---|---|
| `apps/tienda/lib/carrito/cuentas.ts` | Las cuentas, puras y con tests al lado: agregar, restar, deshacer, repartir contra el stock, subtotal, leer lo guardado |
| `apps/tienda/lib/carrito/almacen.ts` | Dónde vive: memoria y `localStorage` (sobrevive a recargar; dos pestañas ven lo mismo) |
| `apps/tienda/lib/carrito/decir.ts` | Las frases de cada línea |
| `apps/tienda/lib/deposito-simulado.ts` | Qué se puede comprar y cuánto hay. Se borra cuando el catálogo venga de Firestore |
| `apps/tienda/components/carrito/` | El provider, el botón de agregar, la cantidad y el vuelo; el panel, en `panel/` |

- **Se guarda sólo qué y cuánto**, nunca el precio ni el stock. Es también lo que el
  navegador le va a mandar a `crearPedido` ([ADR 011](011-productos-stock-y-pedidos.md),
  sección 3).
- **El subtotal del navegador es para mostrar.** El que se cobra lo calcula el servidor
  ([ADR 004](004-contrato-de-cobros.md), regla 4).
- **El stock sigue las reglas del ADR 011:** lo que se repone no tiene tope ("1 ya está,
  2 las imprimimos"); una tirada limitada frena en lo que queda.
- **Si otro se lleva lo tuyo, no se borra nada en silencio:** la línea se ajusta a lo que
  queda y lo dice ("Querías 2 y queda 1"). Se calcula al mostrar, no se guarda.
- **Sin ceremonia:** ningún "¿estás seguro?". Sacar es inmediato y deja un "Deshacer"
  unos segundos, que devuelve la pieza a su lugar.

### 2. El panel

- **Cerrado** es un botón redondo con Zúko y un globito con la cantidad. Lo que se agrega
  vuela hasta ahí. Nunca se abre solo.
- **Abierto**, en la compu está al costado, sin velo: la tienda se sigue usando y lo que
  agregás cae en la lista. Hasta 600 px ocupa toda la pantalla, y la tienda tapada queda
  `inert` (ni el teclado ni un lector de pantalla llegan ahí).
- Cada línea es la receta "Ítem de carrito" de `zuco-paginas`, con la cantidad y el total
  debajo del texto: en 420 px, al costado aplastaban el nombre. Se saca con la cruz, con
  el menos o arrastrándola.
- **Al llegar a `/tienda`** el botón no tapa los carteles: vacío espera a que la persona
  baje; con piezas, se apoya más arriba.

**No hay botón para seguir, y el panel lo dice:** "Todavía no se puede comprar". Un botón
que no lleva a nada, en un carrito que funciona, parecería una compra.

**NO REVERTIR: al irse de `/tienda` el panel se cierra solo, y lo ya animado se recuerda.**
Con `cacheComponents`, Next no desmonta la página que se deja: la esconde y la devuelve
igual. Sin eso, al volver reaparecía abierto y repetía la animación de la última pieza.

### 3. El botón de agregar

`BotonMordida` es sólo la forma; lo que pasa al tocarlo está en
`components/carrito/BotonAgregar`, que necesita el `CarritoProvider` de la página.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| **La repisa:** un estante siempre a la vista abajo, donde las piezas quedan paradas | Agus eligió el panel. Claude la había recomendado; su costo era una franja fija en el celular |
| **El ticket:** se imprime solo al agregar y se vuelve a guardar | Agus eligió el panel |
| Pasar el stock simulado a Firestore ahora | No hacía falta para probar el carrito, y arrastra decisiones que no son de esta tarea: la ubicación de la base no se cambia después y sigue abierta, las reglas están cerradas, y falta elegir cómo se cachea el catálogo. Un depósito simulado con palancas ("otro se lleva 6") prueba mejor el caso difícil que una base quieta |
| Una página `/carrito` | Saca a la persona de la tienda: es la ceremonia que Agus no quiere |
| Un carrito que sube desde abajo tapando todo, o ítems con mordida | Lista negra de `zuco-paginas` |
| Guardar el precio en el navegador | Queda viejo, y se puede tocar |
| Una librería de estado (Zustand) | React ya trae `useSyncExternalStore`; el almacén es un archivo |
| Instalar un corredor de tests | Node 24 (el del CI) corre TypeScript solo: `node --test` |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase: cero.** No lee ni escribe.
- **Cuando el depósito sea Firestore:** el carrito no tiene que sumar lecturas propias;
  usa el catálogo que la página ya leyó, y el servidor confirma al crear el pedido. Un
  stock en vivo (una escucha por visita) se cuantifica antes de proponerlo.
- **RAM de esta máquina:** nada nuevo, ninguna dependencia. Los tests corren en CI.

## Lista de tareas

| # | Entrega | Cómo se verifica | Estado |
|---|---|---|---|
| 1 | La lógica, sus tests y el laboratorio con tres formas | Abajo | Hecha |
| 2 | Agus elige | "me quedo con el panel" | Hecha |
| 3 | El panel en `/tienda`; se borran las otras y el laboratorio | Abajo | Hecha |
| 4 | El depósito lee el catálogo real, y la card y el carrito leen el mismo stock | Tareas del [ADR 011](011-productos-stock-y-pedidos.md) | Espera al backend |
| 5 | Seguir: datos, envío y pago | Su propio ADR, con `revisor-de-riesgo` | Espera a la 4 |

## Cómo se verificó (2026-12-12, `next dev` y el navegador integrado)

**El panel, ya en `/tienda`**, a 375 × 812: agregar una pieza y la caja da 2 piezas y el
subtotal de las dos; abierto, la tienda queda `inert`, y con Escape deja de estarlo y el
foco vuelve al botón; ir a `/a-pedido` y volver lo encuentra cerrado y con las mismas
piezas; el botón no pisa "Series"; consola sin errores.

**Antes, en el laboratorio** (las tres formas y, después, sólo el panel):

- **Las cuentas, a la vista:** con cinco piezas distintas cargadas, el subtotal de las
  tres formas coincide con la suma hecha a mano. Al recargar, el carrito sigue.
- **Otro compra:** con 2 Escribas y 1 disponible, dice "Querías 2 y queda 1" y el
  subtotal cuenta 1; con 0, "Se fue" y no suma. Al reponer, vuelve.
- **Control negativo del tope:** trece toques rápidos sobre una tirada de 12 dejan 12.
- **Sacar y deshacer** en las tres: vuelve a su lugar y con su cantidad. En el panel,
  también arrastrando la fila.
- **Renderizado** a 375 × 812 y 1440 × 900 (el panel y el ticket vacío, también a 360),
  consola sin errores.
- **Puertas** (`cazador-de-puertas`): nada sin consumidor. Encontró que un segundo toque
  sobre la última unidad decía "¡Adentro!" sin agregar, y que el vacío salía junto con
  "Deshacer": arreglados.
- **Revisión en frío** (un subagente de sólo lectura): quince hallazgos y ningún total
  mal, cantidad negativa ni tirada pasada. Arreglados los que se notan al comparar o
  cuidan el carrito: el carrito de otra pestaña que se pisaba, "Deshacer" que se perdía al
  agregar otra cosa, y el foco del teclado.
- **El vuelo** sale del botón y cae en el carrito (posición medida cuadro a cuadro).
- **CI** (corrida `49003467810` sobre `8c041b6`): los cinco jobs en `success`, y en el log,
  los tests del carrito sin fallos. `revisar_sonar.py --nuevo`: nada de este cambio.
- **En producción** (`firebase deploy --only apphosting` desde `8c041b6`, única novedad de
  la tienda): "Tu carrito" aparece en el HTML (antes del deploy, 0); "Sin carrito todavía"
  y un texto inventado dan 0; `/exploracion/carrito` y una ruta inventada, 404. Usado en la
  URL pública a 375 × 812: agregar, sumar, sacar, deshacer, recargar, e ir a `/a-pedido` y
  volver; ninguna imagen rota, sin desborde, consola limpia.
- **No se verificó:** un dedo
  de verdad, Safari, "reducir movimiento" en vivo ni dos pestañas a la vez.

## Abierto — lo decide Agus

- La pose de Zúko en el botón con piezas: hoy es "contento", que en la marca significa
  "recomienda".
- TODO(dato): inventado — todas las frases, y cuántas cajas de la Serie 1 hay impresas.
- Si se dice el plazo de lo que se imprime: no hay dato.
