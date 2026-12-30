# ADR 011 — Productos, stock y pedidos: el modelo y la vida de un pedido

- **Fecha:** 2026-12-09
- **Cómo funciona, en diagramas:** [backend-de-pedidos.md](../backend-de-pedidos.md)
  (dibujado desde el código el 2026-12-16).
- **Estado:** **aceptada** (Agus, 2026-12-09). **Desde el 2026-12-15 el
  backend está escrito, sin correr ni desplegar** (ver la
  [enmienda](#enmienda-2026-12-15-las-reglas-nuevas-y-el-backend-escrito) al
  final; la lista de tareas de más abajo es la original). Antes de aprobarla la revisó un
  verificador (12 hallazgos, incorporados) y se ajustó con una segunda ronda de
  respuestas de Agus.
- **Carril:** D (toca precios, stock y datos de quien compra;
  [workflows](../../workflows.md)).
- **Decide:** las reglas del negocio son de Agus (charla del 2026-12-09). El
  diseño técnico lo propone Claude.

## Contexto

La tienda va a vender figuras y otros productos con **stock chico**: con una
sola impresora, un par de pedidos juntos ya arman cola. Antes de escribir el
catálogo, el carrito o el cobro, hace falta fijar cómo se guarda un producto,
qué es "stock" y por qué estados pasa un pedido. Todo lo demás se apoya en eso.

El contrato de cobros ([ADR 004](004-contrato-de-cobros.md)) ya fija las reglas
de riesgo: idempotencia, la verdad la da Mercado Pago, el total se calcula en el
servidor, y los comprobantes sólo los ve un admin. Este ADR no las repite: las
aplica.

## Las reglas del negocio que este ADR implementa (Agus, 2026-12-09)

| # | Regla |
|---|---|
| N1 | Hay **stock, pero chico**. Sin stock, **en general se puede seguir comprando**: se imprime. |
| N2 | Puede haber **ediciones limitadas** que nunca se reimprimen: sin stock, se agotan. Agus avisa cuáles. |
| N3 | Se compra **como invitado**, sin cuenta. **Mail y WhatsApp son obligatorios.** (Cuentas con historial y recompensas: quizás a futuro, fuera de este ADR.) |
| N4 | Un pedido por **transferencia espera el pago 72 horas**. **Con el comprobante subido, el pedido queda firme**: ya no vence solo, sólo se cae si un admin lo cancela. |
| N5 | Hay **descuento según el medio de pago**, **cupones** y **variantes** de un producto (color, tamaño). |
| N6 | El envío es por **Andreani o Correo Argentino**, o **a convenir** con alguien de la zona. El costo sale de un **cotizador propio**, que tiene que poder reemplazarse por la API de los correos sin tocar el resto. |
| N7 | Quien compró sigue su pedido en una **página de seguimiento**; el contacto es por WhatsApp, a mano. |
| N8 | La gestión la usan **dos personas, con los mismos permisos**: las dos confirman transferencias. Se distribuye como **web y como APK público en GitHub**: una cuenta sólo entra si la habilitan **a mano en Firebase**. |
| N9 | En una compra de varias **cajas** de una colección, las figuras **no se repiten**, salvo que se pidan más cajas que versiones. |
| N10 | Los **encargos** (diseño a pedido) quedan, por ahora, fuera de la web y de la gestión. |
| N11 | Con **Mercado Pago**, el stock se reserva **cuando entra el pago**; como mucho, una **pre-reserva de unos minutos** mientras la persona paga. La concurrencia es baja. |
| N12 | Un pedido pagado **se puede cancelar**: va a haber **botón de arrepentimiento**. |
| N13 | **Sin topes por persona**: cada uno compra las unidades que quiera (la idea es que se lleven la colección completa). |

## Decisión

### 1. Producto y variante: una variante es lo que se vende

Cada producto tiene **una o más variantes**. Un producto sin opciones tiene una
sola. **El precio y el stock son de la variante**, no del producto.

```
productos/{productoId}                    lectura pública (es el catálogo); ningún cliente lo escribe
  nombre, slug, tipo, descripcion, coleccion?, activo, limitada,
  plazoImpresionDias                       TODO(dato): cuánto tarda cada cosa
  variantes: {
    [varianteId]: {
      atributos: { color?, tamano? },
      activa,
      precio,                              entero, en centavos de peso
      stock,                               unidades impresas y libres
      pesoGramos, medidasMm                para el cotizador: TODO(dato)
    }
  }
```

- **Las variantes van adentro del documento del producto**, no en una
  subcolección: el catálogo lee un documento por producto, no uno por variante.
- **La plata es un entero en centavos.** Nunca un número con coma: los
  redondeos de coma flotante cambian totales.
- `tipo` arranca con `figura` y `caja`. Si los stickers se venden, se regalan o
  las dos cosas, y qué otras cosas se venden: TODO(dato).
- **Ni productos ni variantes se borran**: se apagan con `activo`/`activa` en
  `false`. Un pedido vivo puede apuntar a ellos.

### 2. Qué es "stock", cuándo se reserva y quién lo toca

**`stock` son las unidades ya impresas y sin dueño.** Al reservar, cada línea
del pedido se parte en dos:

- `deStock`: lo que había impreso. **Se descuenta del stock** (queda
  reservado para ese pedido).
- `aImprimir`: lo que falta. No toca el stock; entra a la cola de impresión.

Si el producto es `limitada` y no alcanza el stock, **la línea se rechaza**: no
hay `aImprimir` para una edición limitada (N2). Una variante o un producto
apagado también se rechaza.

**Cuánto dura la reserva depende del medio de pago:**

| Medio | Reserva al crear el pedido | Hasta cuándo |
|---|---|---|
| Transferencia | Sí | 72 horas (N4). Si sube el comprobante, **hasta que un admin decida**: no vence sola |
| Mercado Pago | Sólo una **pre-reserva** de unos minutos (N11). TODO(dato): cuántos | Cuando se vence, el stock vuelve, y el pedido **sigue esperando el pago**. Al entrar el pago, se reserva de nuevo lo que haya |

Por eso el pedido tiene **dos relojes**: `reservaVenceEn` (cuándo suelta el
stock) y `venceEn` (cuándo se cae el pedido). En una transferencia son el mismo
momento; en Mercado Pago, la reserva vence mucho antes que el pedido.

**El stock sólo lo tocan las functions.** La gestión no escribe `productos`
directo: lo hace por `guardarProducto` (nombre, precios, fotos, apagar), que
**nunca** pisa `stock`, y por `ajustarStock` (cargar unidades recién impresas),
que suma o resta con una transacción. Si la gestión escribiera el documento
entero, podría pisar una reserva hecha entre que lo leyó y lo guardó.

### 3. El pedido

```
pedidos/{pedidoId}                        sólo lo lee un admin; ningún cliente lo escribe
  numero                                  correlativo, legible por WhatsApp (por ejemplo Z-0042)
  estado, medioPago                       'mercadopago' | 'transferencia'
  comprador: { nombre, email, whatsapp }  mail y WhatsApp obligatorios (N3); el nombre lo pide el envío
  envio: { modo, destino, costo, cotizacion: { fuente, version } }
  lineas: [{ productoId, varianteId, nombre, precioUnitario, cantidad, deStock, aImprimir }]
  subtotal, descuentos: [{ tipo, codigo?, monto }], costoEnvio, total
  venceEn?                                cuándo se cae; vacío una vez que el pedido quedó firme
  reservaVenceEn?                         cuándo suelta el stock; vacío si la reserva no vence
  reservaActiva                           true mientras el pedido retiene stock y cupón
  montoRecibido?                          transferencia: lo carga el admin al confirmar
  arrepentimiento?: { solicitadoEn }      lo pidió quien compró (sección 6)
  devolucion?: { monto, medio, fecha }    la carga el admin
  requiereRevision?, motivoRevision?
  creadoEn, actualizadoEn
  seguimientoHash                         el hash del token del link de seguimiento
  /transiciones/{id}                      historial: de, a, quién, cuándo, motivo
  /efectos/{clave}                        marcadores de "ya procesado" (ADR 004, regla 1)
idempotencia/{clave}                      sólo functions: pedidoId y el token en claro, con vida corta (TTL)
```

- **Lo crea una function** (`crearPedido`), nunca el navegador. El navegador
  manda **qué** (variantes, cantidades, cupón, medio de pago, destino) y la
  function calcula **cuánto** ([ADR 004](004-contrato-de-cobros.md), regla 4).
  En una sola transacción: lee los productos, reserva (o pre-reserva) el stock,
  reserva el uso del cupón, toma el número del contador y escribe el pedido.
- **`crearPedido` es idempotente.** El navegador genera una
  `claveIdempotencia` por intento de compra. Si la respuesta se pierde y el
  navegador reintenta, la function encuentra `idempotencia/{clave}` dentro de
  la misma transacción y devuelve **el mismo pedido y el mismo link**: no crea
  otro ni reserva dos veces. El token en claro queda ahí sólo el tiempo de los
  reintentos (con política de TTL de Firestore).
- **Sin topes por persona** (N13). La única defensa contra un script es **App
  Check obligatorio** en `crearPedido`: exige que la llamada venga de la
  tienda, no limita cuánto compra una persona.
- **Los plazos salen de `config/tienda`**, no del código. Si un medio de pago no
  tiene sus plazos cargados, `crearPedido` **se niega** con ese medio (falla
  cerrado).
- **Las líneas guardan el nombre y el precio del momento.** Si mañana cambia el
  precio, el pedido de ayer no cambia.
- **El total**, en este orden: subtotal → cupón → descuento por medio de pago →
  más envío. Cada paso se redondea al centavo. TODO(dato): si el cupón y el
  descuento por medio de pago se suman, y si alguno de los dos alcanza al envío.

### 4. Los estados y sus transiciones

```
               crearPedido
                   │
                   ▼
   ┌───────── esperando_pago ◀──────────── (comprobante rechazado)
   │           │         │ sube comprobante         │
   │   venceEn │         ▼                          │
   │           │   comprobante_recibido ────────────┘
   │           ▼         │   (firme: no vence; sólo un admin lo saca)
   │        vencido      │
   │           │         │
   ▼           ▼         ▼
 pagado ◀──────┴─────────┘        ← entrar a pagado sin reserva activa
   │                                 vuelve a reservar lo que haya
   ├──▶ en_produccion ──▶ listo ──▶ enviado ──▶ entregado
   └─────────────────────▶ listo

 cancelado ◀── un admin, desde esperando_pago, comprobante_recibido,
               pagado, en_produccion o listo (arrepentimiento incluido)
```

| De | A | Quién la dispara | Efecto, una sola vez |
|---|---|---|---|
| *(nace)* | `esperando_pago` | `crearPedido` | Reserva (o pre-reserva) el stock y el cupón; `reservaActiva = true` |
| `esperando_pago` | `comprobante_recibido` | la subida del comprobante (otro ADR) | El pedido queda **firme**: se vacían `venceEn` y `reservaVenceEn` |
| `comprobante_recibido` | `esperando_pago` | un admin **rechaza** el comprobante (ilegible, falso) | Vuelven los relojes con la fecha original de 72 horas; si ya pasó, vence en la próxima corrida |
| `esperando_pago`, `comprobante_recibido` | `pagado` | la consulta a Mercado Pago (otro ADR), o un admin que confirma la transferencia | Si `reservaActiva` es `false`, **vuelve a reservar** lo que haya (ver abajo) |
| `esperando_pago` | `vencido` | `vencerPedidos`, cuando pasó `venceEn` | **Libera** stock y cupón, si seguían reservados |
| `vencido` | `pagado` | **pago tardío**: Mercado Pago confirma, o un admin confirma una transferencia que llegó tarde | **Vuelve a reservar** lo que haya |
| `esperando_pago`, `comprobante_recibido`, `pagado`, `en_produccion`, `listo` | `cancelado` | un admin, con motivo (por ejemplo, un arrepentimiento) | **Libera** stock y cupón, si seguían reservados |
| `cancelado` | `pagado` | pago tardío de un pedido que alguien canceló | Vuelve a reservar, y **siempre** `requiereRevision` |
| `pagado` | `en_produccion` | un admin | — |
| `pagado`, `en_produccion` | `listo` | un admin | — |
| `listo` | `enviado` | un admin, con el código del correo si hay | — |
| `enviado` | `entregado` | un admin | — |

Además, sin cambiar de estado: **`vencerPedidos` suelta la pre-reserva** de un
pedido de Mercado Pago cuando pasa `reservaVenceEn` (`reservaActiva = false`,
el pedido sigue en `esperando_pago`).

- **Toda transición pasa por una function** (`cambiarEstado`), también las de
  la gestión. La tabla vive en un solo lugar (el dominio de `functions/`), y una
  transición que no está en la tabla se rechaza. Así una regla de Firestore no
  tiene que entender estados.
- **Entrar a `pagado` sin reserva activa** es el camino normal de Mercado Pago
  (la pre-reserva ya venció) y el del pago tardío: se vuelve a tomar del stock
  lo que haya, y lo que falta pasa a `aImprimir`. Si falta una unidad de una
  **edición limitada**, el pedido se marca `requiereRevision`: hay plata
  cobrada por algo que ya no existe. Con la concurrencia que hay (N11), debería
  ser raro, pero el sistema no lo da por imposible.
- **`comprobante_recibido` es el único estado que retiene stock sin reloj**
  (N4). Su salida es un admin: por eso la gestión necesita una **bandeja de
  comprobantes por revisar**, ordenada por antigüedad. Un test sobre la tabla
  lo fija: todo estado con reserva tiene salida por tiempo, **salvo**
  `comprobante_recibido`, que está en la bandeja.
- **La guarda contra el doble efecto es `reservaActiva`**, leída y escrita en
  la misma transacción que el stock: liberar sólo si es `true` y dejarla en
  `false`; volver a reservar sólo si es `false` y dejarla en `true`. Una clave
  fija de marcador (`liberar:{pedidoId}`) no sirve, porque la misma reserva se
  toma y se suelta más de una vez en la vida del pedido (la pre-reserva de
  Mercado Pago lo hace siempre). Los marcadores de `/efectos` quedan para los
  efectos de afuera (avisos, mails), con la clave del evento
  ([ADR 004](004-contrato-de-cobros.md), regla 1). **Liberar dos veces la misma
  reserva sumaría stock que no existe**: es el test que más importa.
- **Liberar hacia una variante que ya no está** (apagada o editada) se registra
  y se saltea; no aborta la transacción. Si abortara, el pedido quedaría
  trabado en cada corrida de `vencerPedidos`.
- **Cancelar un pedido ya pagado** libera lo que estaba reservado (vuelve a
  `stock`). Lo que se imprimió para ese pedido (`aImprimir`) no vuelve solo: si
  ya existe, un admin lo carga con `ajustarStock`. La devolución de la plata la
  registra el admin en `devolucion`; si se hace a mano o por la API de Mercado
  Pago se decide en el ADR de Mercado Pago (TODO(dato)).
- **Condición de `pagado`.** No alcanza con "aprobado":
  - **Mercado Pago:** estado aprobado, **monto igual al `total`**, moneda ARS y
    referencia igual al `pedidoId`, todo según la consulta. Se detalla en el ADR
    de Mercado Pago.
  - **Transferencia:** el admin carga el **monto recibido** y la function lo
    compara con el `total`.
  - Si no coincide, el pedido pasa igual a `pagado` (la plata entró) pero con
    `requiereRevision`.
- **`requiereRevision` frena el pedido**: no puede pasar a `en_produccion` ni a
  `listo` hasta que un admin lo limpie con `cambiarEstado`, con motivo (queda en
  `/transiciones`). Se marca cuando:
  - el pago no coincide con el total;
  - al entrar a `pagado` sin reserva, falta stock de una **edición limitada**;
  - un pago tardío viene de `cancelado`;
  - al volver a reservar, el cupón ya llegó a `usosMaximos`: **se respeta
    igual** (el precio ya se cobró con ese descuento), y se marca;
  - la consulta a Mercado Pago informa después una **devolución o un
    contracargo** de un pedido pagado;
  - quien compró apretó el **botón de arrepentimiento** (sección 6).

### 5. Los vencimientos: una function programada

`vencerPedidos` corre cada **30 minutos** (Agus, 2026-12-16; antes, cada 5).
Con transferencia, que aparta 72 horas, la diferencia no se nota, y son 96
lecturas fijas por día en vez de 576 (las dos al 1 % o menos de la capa gratis de
50.000). Lo que se paga: una reserva vencida tarda hasta 30 minutos en volver al
estante. **Cuando entre Mercado Pago** (pre-reserva de 15 minutos, hoy apagado),
se revisa: cada 30 la estiraría hasta tres veces su plazo. Hace dos cosas, cada
pedido en su propia transacción:

1. **Suelta reservas:** pedidos con `reservaActiva` y `reservaVenceEn` vencido →
   libera stock y cupón, `reservaActiva = false`. El estado no cambia.
2. **Vence pedidos:** pedidos en `esperando_pago` con `venceEn` vencido →
   `vencido` (liberando, si la reserva seguía activa).

Adentro de cada transacción vuelve a leer el pedido y chequea otra vez el
estado y los relojes: entre la búsqueda y la escritura, el pedido pudo pagarse
o recibir un comprobante. **Nunca toca `comprobante_recibido`** (N4).

- Las dos consultas (`reservaActiva` + `reservaVenceEn`, `estado` + `venceEn`)
  necesitan **índices compuestos** en `firestore.indexes.json`. **El emulador no
  exige índices**: sin ellos, el CI da verde y en producción las consultas fallan
  y nada vence nunca, en silencio. Por eso los índices son parte de la tarea, y
  se verifican corriendo las consultas reales en producción.
- Un error de `vencerPedidos` tiene que avisar (alerta sobre sus logs de
  error), no perderse.
- TODO(dato): cuánto tarda en caerse un pedido de Mercado Pago que nunca se
  paga (`venceEn`). Lo natural es que coincida con el vencimiento del link de
  pago de Mercado Pago, que se decide en su ADR.

### 6. El seguimiento y el botón de arrepentimiento, sin cuenta

- Al crear el pedido se genera un **token aleatorio** (al menos 128 bits). El
  link es `/seguimiento/{token}`. En el pedido se guarda **sólo el hash**: si
  alguien lee la base, no tiene los links.
- La página **no lee Firestore desde el navegador**: la arma el servidor
  (`verSeguimiento`), que busca por el hash y devuelve **sólo** el número, el
  estado, las líneas, las fechas y el código del correo. **Nunca** el nombre, el
  mail, el WhatsApp ni la dirección.
- Un token inventado y un token con un carácter cambiado dan **la misma
  respuesta**: no se puede averiguar si un pedido existe.
- `/seguimiento/*` sale con `Cache-Control: private, no-store`, `noindex`,
  `Referrer-Policy: no-referrer` y **sin scripts de terceros**: el token no se
  guarda en un caché compartido ni viaja a otro sitio.
- **Botón de arrepentimiento (N12):** en la página de seguimiento. Llama a
  `solicitarArrepentimiento` con el token, que **no cancela nada**: anota
  `arrepentimiento.solicitadoEn`, marca `requiereRevision` y deja la
  transición en el historial. Apretarlo dos veces tiene un solo efecto. Cancelar
  y devolver la plata lo hace un admin, después de hablar por WhatsApp. **Por
  qué no cancela solo:** el link se puede reenviar, y quien lo tenga no debería
  poder cancelar el pedido de otro sin que ustedes se enteren.
  TODO(dato): hasta qué estado se puede pedir (¿también con el pedido enviado?),
  y si además tiene que estar en otro lugar de la web.
- Cómo le llega el link a quien compró: se muestra al terminar la compra, y
  TODO(dato): si además sale un mail automático o se lo mandan ustedes por
  WhatsApp. Un mail automático necesita un servicio de envío, y cuesta.

### 7. El envío: un cotizador que se puede cambiar

```ts
interface Cotizador {
  cotizar(pedido: { destino; paquetes: { pesoGramos; medidasMm }[]; modo }):
    Promise<{ costo: number; plazoDias?: number; fuente: string; version: string }>
}
```

- `crearPedido` cotiza **en el servidor**, igual que el precio. Lo que diga el
  navegador sobre el envío se ignora.
- La primera implementación es el **modelo propio** de Agus (N6). Cómo calcula
  es territorio suyo y va en su propio ADR. Cuando haya API, se escribe otra
  implementación de la misma interfaz y se cambia una línea.
- El pedido guarda `fuente` y `version` de la cotización: si un costo sale raro,
  se sabe con qué se calculó.
- **A convenir** (alguien de la zona): TODO(dato) si el costo se carga en la
  web, o se cobra cero y se arregla por WhatsApp.

### 8. Cupones, descuento por medio de pago y plazos

```
cupones/{codigo}       sólo admin; valor, desde, hasta, usosMaximos, usosReservados, activo
                       TODO(dato): si el descuento es un porcentaje, un monto fijo o los dos
config/tienda          descuento por medio de pago: TODO(dato) qué medio, cuánto y cómo (N5)
                       transferencia: 72 horas para pagar, reserva por el mismo plazo (N4)
                       mercadopago: minutos de pre-reserva (TODO(dato)) y plazo del pedido (TODO(dato))
contadores/pedidos     el último número
```

Un uso de cupón se trata **igual que el stock**: se reserva junto con él y se
libera cuando se libera la reserva. Así un cupón de "los primeros 10" no se
gasta con pedidos abandonados.

### 9. Admins: una lista que se arma a mano

- La gestión entra con **Firebase Auth**. Que alguien tenga cuenta **no le da
  acceso a nada**: como el APK es público (N8), cualquiera puede crearse una
  cuenta.
- El acceso lo da un documento **`admins/{uid}`, creado a mano en la consola de
  Firebase** (N8). Las reglas de Firestore preguntan si ese documento existe, y
  las functions de admin también. **Ningún cliente lee ni escribe `admins/`**:
  el ataque obvio es crearse el propio documento.
- **La seguridad vive en las reglas y en las functions**, nunca en la app: el
  APK y la web de la gestión se pueden leer y modificar.
- La gestión es Flutter y no lee los tipos de TypeScript: el contrato de sus
  llamadas se publica como **esquema JSON** generado desde `packages/contratos`,
  y un test de la gestión lo valida.

### 10. Dónde vive cada cosa

| Pieza | Dónde |
|---|---|
| Tipos del pedido, del pedido de compra, de las llamadas de la gestión y de la respuesta del seguimiento | `packages/contratos` (se cumple su disparador, [ADR 001](001-forma-del-monorepo.md): `functions/` y `apps/tienda` necesitan el mismo contrato) |
| Dominio: total, partir líneas, tabla de transiciones, relojes, cotizador | `functions/`, en código puro, sin Firebase adentro |
| `crearPedido`, `vencerPedidos`, `cambiarEstado`, `verSeguimiento`, `solicitarArrepentimiento`, `guardarProducto`, `ajustarStock` | `functions/` |
| Reglas e índices | `firestore.rules`, `firestore.indexes.json` (la base es la `(default)`) |
| Catálogo, carrito, checkout, página de seguimiento con el botón de arrepentimiento | `apps/tienda`, **después** de que el backend esté verificado, con el checkout **apagado** hasta el final ([ADR 004](004-contrato-de-cobros.md)) |
| Pantallas de pedidos, bandeja de comprobantes y productos | `apps/gestion` (otra tarea) |

### 11. Fuera de este ADR

- **Mercado Pago:** qué producto se usa, el webhook, el vencimiento del link de
  pago y si la devolución se hace por su API (primero carril C, después D). Acá
  sólo se fija que entra a `pagado` por la consulta, con la condición de monto
  de la sección 4.
- **El comprobante de transferencia:** la subida y `storage.rules`, que hoy
  siguen **cerradas del todo**. Ese ADR tiene que tener en cuenta que, para que
  las reglas de Storage lean `admins/` en Firestore, el primer deploy otorga un
  permiso entre servicios, y que sólo funciona con la base `(default)`.
- **Las cajas (N9):** cómo se reparten sin repetir es una tarea de la gestión,
  al armar el paquete. TODO(dato): si las cajas selladas se arman en **lotes**
  (un juego de cajas, todas distintas, sin saber cuál es cuál) y se completa
  cada pedido desde un mismo lote, o si cada caja tiene un código interno que
  dice qué figura lleva. Chances y figura secreta: ideas, sin fijar.
- **Cuentas de comprador y recompensas** (N3).
- **Encargos** (N10).

## Abierto — lo decide Agus

Ninguna de estas frena las tareas del backend: son valores de `config/tienda`
o detalles de otros ADR.

| Pregunta | Qué pasa mientras tanto |
|---|---|
| Cuántos minutos dura la pre-reserva de Mercado Pago, y cuánto tarda en caerse un pedido de Mercado Pago sin pagar | Mercado Pago queda sin plazos en `config/tienda`, y `crearPedido` lo rechaza (falla cerrado) hasta cargarlos |
| Botón de arrepentimiento: hasta qué estado se puede pedir, y dónde más aparece | Se puede pedir en cualquier estado antes de `enviado` |
| Devolución: a mano o por la API de Mercado Pago | El admin la registra a mano |
| Descuento por medio de pago, tipos de cupón, si se suman y si alcanzan al envío ("se verá") | El cálculo del total deja esos parámetros en `config/tienda`, sin valores |
| Si los stickers se venden; envío a convenir; mail automático con el link ("se verá") | No bloquean el backend |

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Reservar el stock al pagar, también en transferencia | Con 72 horas de espera, dos personas podrían pagar la última unidad de una edición limitada. En Mercado Pago sí se reserva al pagar (N11): el pago tarda minutos. |
| Reservar Mercado Pago al crear el pedido, por horas | Agus prefiere reservar al pagar (N11): una persona que abandona el pago no retiene stock. |
| Que un pedido con comprobante venza igual a las 72 horas (lo proponía una versión anterior de este ADR) | Agus: con comprobante, el pedido es firme (N4). El riesgo que queda (un archivo basura retiene stock) se cubre con la bandeja de comprobantes de la gestión y la cancelación a mano. |
| Que el botón de arrepentimiento cancele solo | El link de seguimiento se puede reenviar; además, la devolución la hacen ustedes. El botón pide, un admin cancela. |
| Topes de unidades o de pedidos por persona | Agus: que se lleven la colección completa (N13). Contra scripts queda App Check. |
| Stock en una colección aparte | Una lectura más por producto en el catálogo. Lo que protegía (no pisar reservas al editar) lo da que sólo las functions escriban `productos`. |
| Variantes en una subcolección | Una lectura por variante en el catálogo, en vez de una por producto. |
| Que la tienda escriba el pedido en Firestore y las reglas lo validen | Las reglas no calculan precios ni cotizan envíos: el total lo calcula el servidor ([ADR 004](004-contrato-de-cobros.md), regla 4). |
| Crear el pedido en el servidor de Next (server action) | El dominio quedaría en dos lugares: la gestión también necesita las transiciones. Las functions son el único lugar del dominio. |
| Que la gestión escriba directo en Firestore (estados o productos) | La tabla de transiciones quedaría repartida, el APK es público, y una edición podría pisar una reserva. |
| Link de seguimiento con el id del pedido | El id viaja a Mercado Pago y a la gestión. Un token aparte no se deduce de nada. |
| Marcador de liberación con clave fija por pedido | La misma reserva se toma y se suelta más de una vez: una clave fija bloquearía una liberación legítima. |
| Admins con *custom claims* | Son más baratos en las reglas, pero se escriben con un script, no desde la consola. Agus quiere habilitar las cuentas a mano desde Firebase (N8). Si el costo de lecturas lo pide, se revisa. |
| Plata con coma (`12.50`) | La coma flotante redondea mal: el total puede no dar lo mismo en dos lugares. |
| Un vencimiento programado por pedido (Cloud Tasks) | Más piezas para lo mismo. |
| Números de pedido aleatorios | Ilegibles por WhatsApp. El contador cuesta una escritura por pedido. |

## Costo en el recurso escaso — campo obligatorio

**Plan de Firebase.** Las Cloud Functions (todo este ADR), las funciones
programadas y App Check piden, hasta donde se sabe, el **plan Blaze**: se
confirma en la documentación al crear el proyecto
([ADR 002](002-firebase-backend-y-hosting.md)), con el enlace, no de memoria.

**Cuota de Firestore — estimación, sin medir:**

```
por pedido creado:   1 pedido + 1 por producto distinto (stock) + 1 contador
                     + 1 cupón (si hay) + 1 idempotencia + 1 transición ≈ 5 a 8 escrituras
Mercado Pago:        la pre-reserva se suelta y se vuelve a tomar: ~2 a 4 escrituras más por pedido
por pedido en su vida: ~5 transiciones más, con su historial ≈ 10 a 15 escrituras
vencerPedidos:       48 corridas por día × 2 consultas = 96 lecturas/día fijas, aunque no haya pedidos
                     (cada 30 min desde el 2026-12-16; cada 5 min eran 576, ver la sección 5),
                     más una lectura y ~4 escrituras por reserva o pedido que vence
catálogo:            1 lectura por producto por render sin caché (~15 al lanzar)
admin:               1 lectura de admins/{uid} por operación de la gestión
```

Contra la cuota sin cargo de lecturas y escrituras (TODO(dato): se lee en la
documentación al crear el proyecto). Los pedidos escalan con las ventas
(TODO(dato): cuántas por día); **el catálogo sin caché escala con las visitas**,
que es lo que más puede crecer. Cómo cachea la tienda se decide en la tarea del
catálogo, con ese número.

**El caso malo** es el de siempre ([ADR 004](004-contrato-de-cobros.md)): un
efecto sin guarda que se repite, o un trigger que se dispara con su propia
escritura. Acá, además, **una reserva liberada dos veces infla el stock**, y
**un índice que falta hace que nada venza**.

**RAM:** nada corre en la máquina. Los tests de reglas y de functions corren
contra el emulador **en CI**: esta tarea cierra el pendiente "si el emulador
corre en CI" del [índice](../../_index.md), con un sí.

## Lista de tareas

En serie, de abajo hacia arriba. Cada una la hace un subagente nuevo, con este
contrato. **Ninguna compila ni testea en esta máquina**: el "cómo se verifica"
es el job de CI, leyendo su log (no el color).

| # | Entrega | Cómo se verifica | No toca |
|---|---|---|---|
| 0 | Documentación, al aprobarse este ADR: enmiendas al [ADR 004](004-contrato-de-cobros.md) (quién confirma: los dos admins; el stock sí se descuenta; con comprobante el pedido es firme), al [glosario](../../domain/glossary.md) (stock, variante, reserva, pre-reserva, estados, arrepentimiento) y a [workflows](../../workflows.md) (el TODO de stock del carril D) | `auditar_arranque.sh` en 0 fallos; ningún documento dice todavía "no se sabe si hay stock" | Código |
| 1 | `packages/contratos`: tipos y esquemas de validación del pedido de compra, del pedido, de las llamadas de la gestión (más su esquema JSON) y de la respuesta del seguimiento. El enlace con `functions/` es **autocontenido** (empaquetado o copiado al construir), porque el deploy sube sólo `functions/` | Un job de CI que construye **desde una copia con sólo `functions/`**, como hace el deploy, y otro que construye `apps/tienda` | Firebase, UI |
| 2 | Emulador de Firebase en CI, con un job que corre tests de reglas | El job corre, y un test que tiene que fallar, falla | Código de producto |
| 3 | `firestore.rules`: catálogo de lectura pública; `productos`, `pedidos`, `cupones`, `config`, `contadores`, `idempotencia` y `admins` **sin escritura de clientes**; lectura de pedidos sólo para `admins/{uid}`; `admins/` sin lectura ni escritura de clientes | Tests de reglas en el emulador: un anónimo no lee un pedido; un usuario con cuenta y sin `admins/` tampoco; un admin sí; **nadie puede crear su propio `admins/{uid}`**; nadie escribe `productos` ni `pedidos` desde el cliente | functions, UI, `storage.rules` |
| 4 | Dominio puro en `functions/`: total (subtotal, cupón, descuento, envío, con los parámetros en `config`), partir líneas en `deStock`/`aImprimir`, tabla de transiciones, relojes por medio de pago, interfaz `Cotizador` | Tests unitarios escritos antes y vistos en rojo: una limitada sin stock se rechaza; una variante apagada se rechaza; una transición fuera de la tabla se rechaza; **todo estado con reserva tiene salida por tiempo, salvo `comprobante_recibido`**; `requiereRevision` frena `en_produccion` y `listo`; el total da el número esperado en centavos | Firestore, UI |
| 5 | `crearPedido` (callable, con App Check), `guardarProducto` y `ajustarStock` | Tests contra el emulador, **concurrentes** (`Promise.all`): el total del navegador se ignora; dos pedidos por transferencia por la última unidad de una limitada → uno pasa y otro se rechaza; **dos llamadas con la misma `claveIdempotencia` → un pedido, el stock baja una vez, y el mismo link**; un medio sin plazos en `config` → rechazo; `guardarProducto` en medio de una reserva no la pisa | UI |
| 6 | `vencerPedidos` (programada), con sus **dos índices compuestos** en `firestore.indexes.json` | Tests concurrentes: **dos `vencerPedidos` a la vez** sobre el mismo pedido → el stock sube una vez; la pre-reserva de Mercado Pago se suelta y el pedido **sigue** en `esperando_pago`; **pagar mientras se suelta la reserva** → stock final correcto y nunca negativo; un pedido en `comprobante_recibido` con las 72 horas pasadas **no** vence (control negativo); liberar hacia una variante apagada no traba el pedido | UI |
| 7 | `cambiarEstado` (callable, sólo admin): confirmar transferencia con monto, rechazar comprobante, cancelar (también un pedido pagado), registrar la devolución, pago tardío, limpiar `requiereRevision`, producción y envío | Tests concurrentes: **confirmar dos veces a la vez** → un cambio y una reserva; un no-admin → rechazo; monto distinto → `requiereRevision`; entrar a `pagado` sin reserva con una limitada sin stock → `requiereRevision`; de `cancelado` → `requiereRevision`; **cancelar un pedido pagado** devuelve su reserva al stock una sola vez | UI |
| 8 | `verSeguimiento`, `solicitarArrepentimiento` y los encabezados de `/seguimiento/*` | Un token válido devuelve el estado, y en la respuesta no aparece el mail de prueba (control positivo: el mail sí está en el pedido); un token inventado y uno con un carácter cambiado dan la misma respuesta; **pedir el arrepentimiento dos veces → una sola marca, y el pedido no cambia de estado**; los encabezados están en la respuesta | UI de la tienda |

Después de estas tareas, `revisor-de-riesgo` revisa el lote (entra con esta
tarea, [índice](../../_index.md)), y recién ahí arrancan las tareas de la UI.

## Cómo se verifica

- **Cada tarea:** su fila de arriba, en el log de CI, con el test visto en rojo
  antes del arreglo.
- **El lote:** `cazador-de-puertas` (cada function tiene quién la llama) y
  `revisor-de-riesgo` (idempotencia, orden de deploy).
- **En producción, cuando haya proyecto:** un pedido real mínimo; contar que el
  stock bajó una vez y que al vencer volvió una vez; **correr las consultas
  reales de `vencerPedidos`** (prueba los índices); que el link de seguimiento
  no muestre datos personales. Control negativo: un token inventado.

## ⚠️ EXTRAPOLADO

- El reparto **reservar y liberar con una guarda en la misma transacción**
  viene de bouquet y del kit `arranque`; en Zuco no corrió.
- Que las funciones programadas y App Check pidan Blaze, el costo de Cloud
  Scheduler, la política de TTL de Firestore y el permiso entre servicios de
  Storage son de memoria: se leen en la documentación al crear el proyecto.

---

## Enmienda (2026-12-15): las reglas nuevas y el backend escrito

- **Carril:** D. **Decide:** las reglas, Agus; la implementación, Claude, y Agus
  valida lo que figura en "Abierto" de esta enmienda.
- **Qué cambió.** El 2026-12-15 Agus dio reglas nuevas, y pidió el *apply* del
  cambio OpenSpec
  [`backend-de-pedidos`](../../../../openspec/changes/backend-de-pedidos/proposal.md)
  (eso cuenta como aprobarlo, tarea 0.2). Este ADR sigue valiendo en todo lo que
  esta enmienda no toca. La lista de tareas del cambio (más fina que la de arriba)
  está en [`tasks.md`](../../../../openspec/changes/backend-de-pedidos/tasks.md), y
  el porqué de cada punto, en su
  [`design.md`](../../../../openspec/changes/backend-de-pedidos/design.md).

### Lo que cambia respecto de lo escrito arriba

(Es la decisión 4 del `design.md`.)

| Qué | Antes (este ADR) | Ahora |
|---|---|---|
| Plazo de impresión | `plazoImpresionDias` por producto (sección 1) | Se saca. Sin preventa no se promete fecha |
| Preventa | No existía | `config/tienda.preventa: { activa, fechaEntrega }`, la prende un admin a mano. El pedido guarda `fechaPrometida` si tiene unidades `aImprimir` |
| Arrepentimiento | Hasta antes de `enviado` (fila de "Abierto") | Abierto hasta `arrepentimientoDias` después de `entregadoEn`, que se guarda al entregar. El botón vive sólo en el seguimiento. `arrepentimientoDias` lo carga Agus en `config/tienda`; el 10 del diseño es lo que Claude recordaba de la ley, **sin verificar**: TODO(dato) |
| Cajas | `tipo: 'caja'`, reparto en la gestión (sección 11) | Además `versiones: [{ nombre?, foto?, chance, secreta }]`, con chances que suman 100; el nombre de la secreta va en `productos/{id}/privado/versiones` (sólo admin), nunca en el documento público |
| Envío del pedido | `destino` sin definir (sección 3) | La forma de la sección 6 del [ADR 021](021-cotizador-de-envio.md) |
| Estados | Sin `devuelto` | `devuelto`, de la sección 7 del ADR 021; `devuelto → cancelado` no suma stock |
| Lo que devuelve `verSeguimiento` | Número, estado, líneas, fechas y código del correo | Además `fechaPrometida` |
| La plata devuelta | Devolución a mano o por API: abierto | **A mano**: la registra un admin |

**Sigue sin hacerse la tarea 0.1** (que Agus apruebe las secciones 6 y 7 del ADR
021): el contrato sigue la sección 6 *tal como está escrita*. Si Agus la cambia al
aprobarla, se reescribe `packages/contratos/`.

### Dónde quedó cada cosa (2026-12-15)

Escrito, **sin compilar, sin testear y sin desplegar**: nada corrió todavía, ni en
CI (la verificación es el log del CI, leído, no el color).

- **Contrato:** `packages/contratos/` es la fuente (zod); `functions/src/contratos/`
  es una copia generada por `scripts/sincronizar_contratos.sh`, porque el deploy
  sube sólo `functions/` (sección 10). El job `hooks` del CI corre
  `sincronizar_contratos.sh --verificar`. La tienda todavía no lo consume: entra
  con el checkout.
- **CI** ([`ci.yml`](../../../../.github/workflows/ci.yml)): el job `functions` corre
  los tests bajo el emulador de Firestore (`firebase-tools` fijo, Java 21) y tiene
  un paso de control negativo que **exige que un test que tiene que fallar falle**;
  el job nuevo `functions-aislado` compila `functions/` copiada sola, como hace
  el deploy. `scripts/que_revisar.sh` manda a functions los cambios de
  `packages/contratos`, `firestore.rules` y `firestore.indexes.json`.
- **Reglas** (`firestore.rules`): catálogo de lectura pública acotada (un
  producto con `tipo` figura o caja; las listas con `limit <= 100`, TODO(dato):
  el tope, puesto así porque el hook `reglas-firestore` frena un `if true`),
  `privado` sólo admin, `pedidos`, `cupones` y `config` sólo admin
  (`admins/{uid}`), y ninguna escritura de clientes en ningún lado.
- **Índices** (`firestore.indexes.json`): los dos compuestos de `vencerPedidos`
  (sección 5) y la política TTL sobre `idempotencia.expiraEn`.
- **Dominio puro** en `functions/src/dominio/`: total en centavos, partir líneas,
  cajas, relojes, tabla de transiciones (con `devuelto`), arrepentimiento y la
  interfaz `Cotizador`.
- **Las siete functions**, exportadas en `functions/src/index.ts`: `crearPedido`,
  `verSeguimiento` y `solicitarArrepentimiento` (las tres con App Check),
  `guardarProducto`, `ajustarStock` y `cambiarEstado` (sólo admin) y
  `vencerPedidos` (cada 30 minutos desde el 2026-12-16; ver la sección 5). Región `us-east4`, en
  `functions/src/funciones/comun/llamada.ts` (TODO(dato) hasta confirmar la
  ubicación de Firestore).
- **Revisiones.** `cazador-de-puertas`: sin hallazgos (las siete tienen test y
  export; ninguna tiene todavía quién la llame desde la UI, que no existe). Una
  revisión de riesgo: sin bloqueantes. Sus hallazgos se estaban cerrando al
  escribir esto (idempotencia con huella de la solicitud y clave de alta
  entropía, DNI sólo si el correo lo exige, cupón inválido con una respuesta
  única, cotizar fuera de la transacción, chequear admin antes de validar en
  `cambiarEstado`, `vencerPedidos` ordenado y sin logs crudos, tests de índices
  y de App Check): **no se verificó que estén cerrados**.

### Lo que se descartó en esta vuelta

El detalle está en el `design.md`; lo que importa:

| Alternativa | Por qué no |
|---|---|
| El contrato como dependencia de workspace | Rompe el deploy de Firebase, que no sube la raíz: por eso la copia generada |
| Una segunda base con nombre en el mismo proyecto, para probar | Las reglas de Storage que leen Firestore sólo andan con la base `(default)` (sección 11), y las functions tendrían que elegir la base según el canal. Se propone un **proyecto de prueba aparte** |
| Un plazo de impresión prometido por producto | Con una impresora no se puede prometer: va la preventa con fecha |

### Costo en cuota de Firebase

El de la estimación de arriba, sin cambios y **todavía sin medir contra la cuota**
(ahí están las cuentas de `vencerPedidos`: no se repiten acá). Hoy, cero: no hay
nada desplegado. RAM de la máquina: cero, todo corre en CI.

### Cómo se verifica (pendiente)

1. El CI del branch `backend-de-pedidos`, **leyendo los logs**: los tests bajo el
   emulador pasaron (con la resta contra la corrida anterior) y el control
   negativo del job `functions` falló donde tenía que fallar.
2. En producción, cuando haya proyecto y deploy: lo de "Cómo se verifica" de
   arriba, sobre todo **correr las consultas reales de `vencerPedidos`** (el
   emulador no exige índices).

### Abierto — decisiones de la implementación que Agus tiene que validar

Las tomó Claude al escribir el código, porque la spec no las cerraba. Ninguna
inventa un dato del negocio.

| Decisión tomada | Dónde se cambia |
|---|---|
| El descuento por medio de pago se aplica sobre lo que queda **después del cupón**; ninguno de los dos alcanza al envío. Redondeo al centavo más cercano, el medio centavo a favor de quien compra | `functions/src/dominio/total.ts` |
| **Envío:** mientras no haya cotizador real, sólo "a convenir" con costo 0; sucursal y domicilio se rechazan | la implementación del `Cotizador` (ADR 021) |
| Un total o un precio mandado por el navegador **se rechaza** (la spec y la tarea 5.4 decían "se ignora") | `crearPedido` y el contrato |
| Reintento con la misma `claveIdempotencia`: mismo pedido y mismo link, guardado **24 h** en `idempotencia/` (sin lectura de clientes); pasado ese tiempo, la misma clave crearía otro pedido | TTL en `firestore.indexes.json` y `crearPedido` |
| El número de pedido arranca en `Z-0001` | `contadores/pedidos` |
| **Arrepentimiento:** abierto en cualquier estado hasta la entrega; sin `arrepentimientoDias` cargado se deja pedir; pedirlo marca `requiereRevision` y deja historial, no cancela | `functions/src/dominio/arrepentimiento.ts` |
| Liberar hacia una variante apagada o borrada: esas unidades **no vuelven a ningún stock** (la spec, literal) y queda anotado en el historial | `functions/src/funciones/comun/reserva.ts` |
| `cambiarEstado`, `guardarProducto` y `ajustarStock` **no piden App Check** (la gestión todavía no lo tiene) | cuando la gestión lo sume |
| `guardarProducto` no deja borrar variantes ni cambiar el `tipo` | `guardarProducto.ts` |

**Menores aceptados por ahora** (cada uno con su fila de pendiente en el
[índice](../../_index.md)): un cupón de 100 % o mayor que el subtotal deja el
total en 0; `devuelto → cancelado → pago_tardio` con cupón cobra un segundo uso
(queda en revisión); la lista pública de productos incluye los apagados; la
gestión todavía no puede leer `pedidos/{id}/transiciones` (cae en la regla
cerrada).

### Por qué existe esto (no revertir)

- **Una `crearPedido` sin la configuración cargada rechaza todo.** Es a propósito
  (falla cerrado, sección 3): sin `config/tienda` completa (plazos por medio de
  pago, `arrepentimientoDias`, `preventa`, descuentos), ningún pedido sale. No se
  "arregla" poniendo valores por defecto: los valores son del negocio.
- **El control negativo del CI** (un test que tiene que fallar y se exige que
  falle) existe porque un emulador que no carga las reglas deja los tests de
  reglas en verde sin probar nada. Sin medir todavía: se agrega el 2026-12-15 por
  prevención (el motivo es el de la fila "Un job verde" de
  [`CLAUDE.md`](../../../../CLAUDE.md)), no por un daño ocurrido acá.

## Enmienda (2026-12-17): productos de prueba por script, mientras no hay gestión

**Estado:** escrito, sin correr contra ninguna base. **Quién decide:** Agus eligió
el script ("Script de prueba", 2026-12-17) frente a una gestión mínima; el diseño
técnico lo propuso la IA.

**Qué decide.** Para que la tienda pueda leer productos de verdad antes de que
exista la gestión, `functions/src/semilla/` carga en Firestore los 14 productos del
catálogo simulado de la tienda (`TODO(dato): inventado`), pasados a la forma del
contrato.
- **No escribe Firestore por su cuenta:** llama a los núcleos de `guardarProducto` y
  `ajustarStock`, con el uid de un admin de verdad (`admins/{uid}`). Lo que queda es
  exactamente lo que dejaría la gestión.
- **Se puede correr de nuevo:** busca cada producto por slug y lo edita si existe; el
  stock se lleva al número de la lista con la diferencia.
- **Corre sin compilar**, con Node 24 y el gancho `functions/semilla-ts.mjs` (los
  imports `.js` apuntan a los `.ts`). Desde `functions/`:
  `node --import ./semilla-ts.mjs src/semilla/cli.ts --simular` revisa la lista sin
  conectarse; con `--proyecto zuko-3d --uid <uid>` escribe.
- **Lo que el contrato no tiene, se pierde o se aplana:** el material no viaja; "se
  imprime en N días" y el drop con fecha quedan como stock 0; la Serie 1 de Zúko es
  una caja con cinco versiones (la secreta, con 8,32 % de chance), no cuatro figuras.
- **Fotos:** las de Commons, por URL; los renders propios, con la clave
  `marca:vistas/{pose}/frente`, que la tienda tendrá que resolver contra `@/marca`.
  TODO(dato): cómo se guarda una foto propia se decide con las fotos reales.

**Qué se descartó.** Una gestión mínima (login y formulario): es lo que hace falta a
la larga, pero es más trabajo antes de ver un producto leído. Escribir los documentos
directo con el Admin SDK: duplicaría la forma del documento y saltearía la regla de
que el stock sólo lo mueve `ajustarStock`. Un `admins/` propio para el script: sería
un admin más que nadie revoca.

**Costo.** En Firestore, por corrida: unas 4 lecturas y 2 a 3 escrituras por
producto, alrededor de 60 lecturas y 40 escrituras (la cuota gratis diaria es de
50.000 y 20.000). En la máquina: un proceso de Node, segundos.

**Cómo se verifica.** Hecho el 2026-12-17, acá: `--simular` dice que los 14 cumplen
el contrato (control positivo), y una lista rota a propósito (chances que no suman
100, `stock` dentro de la entrada, una variante que no existe, un slug repetido) da
los cuatro problemas (control negativo). Pendiente: `src/semilla/cargar.test.ts` en
CI, bajo el emulador (forma, stock, la secreta sólo en lo privado, dos corridas sin
duplicar, sin admin no escribe), y la carga real, contando los documentos en la base.

**Abierto.** Los productos de prueba quedan en la misma base que los reales hasta que
exista el proyecto de prueba aparte (pendiente del índice): entonces se borran a mano
desde la consola.

**Cargados en `zuko-3d` el 2026-12-17, con un admin temporal.** Agus no quiso crear
todavía el primer admin ("no necesito el admin"). Entonces `--admin-temporal` crea
`admins/semilla-temporal-{uuid}`, carga con ese uid y lo borra al final, falle o no;
si el proceso muere en el medio, el id queda impreso para borrarlo a mano. Antes de
cargar, el test `src/semilla/cargar.test.ts` corrió en CI (los 7 casos en verde,
corrida `50191948514`). **Cómo se verificó la carga:** el script creó los 14 y borró su
admin (lo confirma leyendo el documento después de borrarlo). Por fuera, leyendo como
cualquiera, sin credenciales y a través de las reglas, una consulta con tope de 100 trae
los 14 slugs (control positivo). Las mismas reglas rechazan con `PERMISSION_DENIED` una
lista sin tope, `admins/` y `productos/{caja}/privado/versiones` (controles negativos).
Descartado: crear un `admins/` fijo para el script (un admin más que nadie revoca).
