# Glosario de Zuco

> **Regla de lenguaje** ([ADR 005](../architecture/decisions/005-solo-espanol-rioplatense.md)):
> el dominio en español, la infraestructura en inglés. En el código, sin
> tildes ni eñes: `coleccion`, no `colección`.
>
> **De dónde sale cada término:** sólo de lo que se sabe del negocio (la parte 1
> del contexto de negocio en `docs/privado/`, no versionado). Lo que ahí es
> hipótesis o pregunta abierta no entra como término: si hace falta, va como
> `TODO(dato)` o en la tabla del final.

---

## Los nombres de la marca

Son tres nombres distintos, y se confunden fácil: **Zuco** con c, **Zúko** con
k y tilde, **ZUKO** con k y sin tilde.

| Qué es | Se escribe | Nunca |
|---|---|---|
| La marca | **Zuco** o **Zuco 3D** | **"Insat Web"**: no es el nombre de la marca. Si aparece en algún archivo, es un error y se corrige. |
| La mascota, un castor naranja | **Zúko**, con tilde | "Zuko" sin tilde en un texto |
| El logo | **ZUKO**, sin tilde, en la tipografía Modak, con una mordida de castor en la O | ZÚKO, o Modak fuera del logo |

- **Los recursos del castor** tienen un significado fijo: Zúko es la voz, la
  huella es avanzar, la mordida es comprar. La regla completa está en la skill
  `zuco-paginas`.
- **Paleta PetZen** (no la lila), con el naranja como color principal. Los tokens
  están en las skills `zuco-paginas` y `zuco-refinar`.

## Lo que se vende

### Figura — `figura`

Una figura impresa en 3D. La primera serie es Zúko en cuatro **poses**, misma
escala y mismo estilo, en una sola pieza salvo que haga falta dividirla. La
figura de referencia mide unos 48 × 55 × 56 mm (una escala de unos 5 cm), en PLA.

- Color de impresión: todavía no está decidido — TODO(dato).

### Pose — `pose`

Cada versión de Zúko en la primera serie: **contento, sentado, saluda, se ríe**.
También hay un sticker por pose.

- En el código, el tipo `Pose` (`apps/tienda/marca/zuko.ts`) tiene los valores
  `saluda`, `contento`, `se-rie`, `sentado` y `parado`. `parado` existe como
  sticker y animado, pero **no tiene rol asignado ni figura 3D**: se pregunta
  antes de usarlo.
- Cada pose dice una cosa, y se elige por el significado con `poseSegun`:
  `bienvenida` → saluda, `recomienda` → contento, `festeja` → se ríe,
  `espera` → sentado. Detalle en el
  [LEEME de la marca](../../../apps/tienda/marca/LEEME.md).
- **Asomado** ("algo termina": pie, fin de sección) no es una pose de la serie
  y hoy está **roto**: no se usa hasta rehacerlo
  ([ADR 010](../architecture/decisions/010-assets-de-marca.md)).

### Colección — `coleccion`

Figuras que se venden como colección chica, "a caja cerrada" (así lo dice Agus).

- TODO(dato): qué quiere decir "a caja cerrada" en la compra (si se elige la
  figura o no) y cuántas figuras trae.

### Caja sorpresa — `cajaSorpresa`

Va en la primera etapa, "a evaluar".

- TODO(dato): cuántas figuras trae, si hay una secreta y con qué probabilidad.

### Encargo, o diseño a pedido — `encargo`

Un diseño 3D hecho a pedido. Se pide desde la página **"Diseño a pedido"**, con
un formulario (qué querés, referencias, tamaño, presupuesto), que llega por mail
o por WhatsApp. Por lo que se sabe hoy, no pasa por el cobro de la tienda: no es
un **pedido**.

- TODO(dato): cómo se cotiza, si hay seña, plazos.

### Sticker — `sticker`

Stickers de Zúko. Ya hay un PNG por pose.

- TODO(dato): si se venden, se regalan o las dos cosas.

### Catálogo — `catalogo`

Lo que la tienda muestra para comprar: unos 15 productos al lanzar.

- TODO(dato): cuáles son, y qué son las "otras cosas" que se venden además de
  figuras.

## La compra

### Pedido — `pedido`

Una compra en la tienda: qué se lleva, el total —calculado **en el servidor**,
nunca en el navegador— y cómo se cobra
([ADR 004](../architecture/decisions/004-contrato-de-cobros.md)). Se compra
como invitado, con mail y WhatsApp obligatorios. Lo crea siempre una function.
Sus estados y transiciones están en el
[ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md):
`esperando_pago`, `comprobante_recibido`, `pagado`, `en_produccion`, `listo`,
`enviado`, `entregado`, `vencido` y `cancelado`, y desde la enmienda del
2026-12-15 también `devuelto` (ver abajo).

- Envío: Andreani, Correo Argentino o a convenir, con un cotizador propio
  (ADR 011, sección 7).

### Variante — `variante`

Lo que de verdad se vende: un producto en un color o un tamaño. **El precio y
el stock son de la variante.** Un producto sin opciones tiene una sola.

### Stock — `stock`

Las unidades **ya impresas y sin dueño** de una variante. Es chico: hay una
sola impresora. Sin stock se puede seguir comprando (se imprime), salvo en una
**edición limitada**. Lo tocan sólo las functions.

### Edición limitada — `limitada`

Un producto que nunca se reimprime: sin stock, se agota.

### Reserva y pre-reserva

Las unidades de stock que un pedido tiene apartadas mientras espera el pago. En
una transferencia dura 72 horas, o hasta que un admin decida si se subió el
comprobante. En Mercado Pago es una **pre-reserva** de unos minutos, y la
reserva de verdad se toma cuando entra el pago. Si se vence, vuelve al stock.

### Arrepentimiento — `arrepentimiento`

El botón de la página de seguimiento con el que quien compró **pide** cancelar
el pedido. No cancela solo: marca el pedido para revisión (`requiereRevision`) y
deja el historial; lo cancela un admin, que también registra la devolución, a
mano. Se puede pedir hasta `arrepentimientoDias` después de la entrega
(`entregadoEn`), un valor que carga Agus en `config/tienda`: TODO(dato), cuántos
días manda la ley
([ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md), enmienda
del 2026-12-15).

### Seguimiento y link de seguimiento

La página `/seguimiento/{token}` donde quien compró ve cómo va su pedido, sin
cuenta y sin ningún dato personal a la vista. **El link de seguimiento** es esa
dirección con su token; en el pedido se guarda sólo el hash (`seguimientoHash`).
Un token inventado y uno con un carácter cambiado dan la misma respuesta.

### Reserva activa — `reservaActiva`

Marca del pedido: `true` mientras retiene stock y cupón. Es la guarda contra el
doble efecto: se libera sólo si es `true` y se vuelve a apartar sólo si es
`false`, en la misma transacción que el stock (ADR 011, sección 4).

### Requiere revisión — `requiereRevision`

Marca de un pedido que un admin tiene que mirar antes de seguir: frena el paso a
`en_produccion` y a `listo` hasta que la limpie, con motivo (queda en el
historial). Se prende por un pago que no coincide con el total, una limitada que
ya no existe, un pago tardío desde `cancelado`, un cupón agotado al volver a
apartar, un contracargo o el arrepentimiento.

### De stock y a imprimir — `deStock` / `aImprimir`

Cómo se parte cada línea de un pedido: `deStock` es lo que ya estaba impreso (se
descuenta del stock); `aImprimir`, lo que falta (no toca el stock y entra a la
cola de impresión). Una edición limitada nunca tiene `aImprimir`.

### Preventa — `preventa`

Modo de la tienda que prende un admin cuando la cola de impresión se llena:
`config/tienda.preventa` con `{ activa, fechaEntrega }`. Con la preventa prendida,
un pedido con unidades `aImprimir` guarda una `fechaPrometida`. Sin preventa no
se promete ninguna fecha. TODO(dato): desde cuántos días de cola se prende (falta
la impresora para medirlo).

### Devuelto — `devuelto`

Estado de un pedido cuyo paquete vuelve sin entregarse
([ADR 021](../architecture/decisions/021-cotizador-de-envio.md), sección 7). De
`devuelto` a `cancelado` no se suma stock.

### Cobro

Hay dos medios: **Mercado Pago** o **transferencia con comprobante**. Es el eje
de riesgo de Zuco ([workflows](../workflows.md)).

### Comprobante — `comprobante`

El archivo que sube quien pagó por transferencia. Va a Storage y **sólo lo lee
un admin**. Subirlo no confirma el pago
([ADR 004](../architecture/decisions/004-contrato-de-cobros.md), reglas 6 y 7).

### Admin

Quien puede leer los comprobantes y confirmar transferencias. Son las dos
personas de Zuco, con los mismos permisos: una cuenta de Firebase Auth con su
documento `admins/{uid}` creado a mano en la consola. Tener cuenta sola no da
acceso a nada ([ADR 011](../architecture/decisions/011-productos-stock-y-pedidos.md),
sección 9).

## En la página de la tienda

Términos de cómo se ve `/tienda` ([ADR 016](../architecture/decisions/016-tienda-estantes.md)),
con el catálogo todavía simulado.

### Estante — `Estante`

Una colección mostrada en una franja que se desliza de costado, con su **cola**
(la huella que dice "deslizá") al final. Es de la página, no del negocio: una
colección se vende igual con o sin estante.

### Caja cerrada

Cómo se llama en la página el panel de una colección que se vende "a caja
cerrada" (la expresión es de Agus; ver **Colección**). En `/tienda` es el panel
protagonista, con el botón de agregar.

- TODO(dato): qué significa la compra a caja cerrada (si se elige la figura o
  no) y cuántas figuras trae; lo que hoy muestra `/tienda` es inventado.

### La secreta

La figura que, en la caja cerrada de `/tienda`, se muestra como una silueta
reservada con su chance. Tocarla es un easter egg.

- TODO(dato): si de verdad habrá una secreta y con qué probabilidad (ver **Caja
  sorpresa**). Hoy existe sólo en el catálogo simulado, con una chance
  inventada.

## Palabras que todavía no son términos

| Palabra | Por qué no |
|---|---|
| drop | No figura en lo que se sabe del negocio. Entra si Agus lo confirma. |