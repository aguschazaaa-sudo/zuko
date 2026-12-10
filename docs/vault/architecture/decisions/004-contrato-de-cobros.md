# ADR 004 — Contrato del eje de riesgo: cobros con Mercado Pago o transferencia con comprobante

- **Fecha:** 2026-12-09
- **Estado:** aceptada **como contrato**. La feature todavía no existe: entra
  por el Workflow D, con `revisor-de-riesgo` ([workflows](../../workflows.md)).
- **Decide:** Agus eligió los medios de cobro. Las reglas salen del kit
  `arranque` (⚠️ EXTRAPOLADO, ver al final).

## Contexto

Zuco cobra por **Mercado Pago** o por **transferencia con comprobante**
(contexto de negocio en `docs/privado/`, no versionado). Es lo que, si sale
mal, no se deshace: un cobro que no queda registrado, un pedido marcado como
pagado sin que haya entrado la plata, un comprobante con datos de otra persona
a la vista. Por eso los cobros son **el eje de riesgo**.

El contrato se escribe hoy, aunque la feature venga después: si nace el día del
primer webhook, el webhook estrena toda la maquinaria de golpe, y la estrena con
plata real.

## Decisión: las ocho reglas

### 1. Todo evento llega al menos una vez: idempotencia

Mercado Pago reintenta sus avisos, y los triggers de Cloud Functions son
*at-least-once*. Se asume **entrega múltiple y fuera de orden**, no
"probablemente una vez".

Cada efecto (marcar como pagado, avisar, mandar un mail) lleva un **marcador de
"ya procesado"** con la clave del evento (en Mercado Pago, el id del pago; en
una transferencia, el pedido y la acción), escrito **en la misma transacción
que el efecto**. Un marcador escrito antes o después del efecto deja una
ventana, y en esa ventana ocurre el doble efecto.

### 2. El webhook avisa; la verdad se consulta a Mercado Pago por id

```
recibir el aviso
  → verificar la firma, antes de leer nada más
  → sacar el id del pago
  → CONSULTAR a Mercado Pago ese id, con credencial propia    ← la verdad sale de acá
  → escribir el estado según la respuesta de la consulta
```

Nunca se escribe un estado con un valor que venía en el cuerpo del aviso. Un
endpoint público que marca pedidos como pagados a pedido de cualquiera no es un
bug: es un vector de ataque. Si dos avisos llegan desordenados, gana lo que
confirme la consulta, no el orden de llegada.

### 3. Se reacciona a "entró en estado B", no a "está en B"

Un efecto se dispara en la **transición**: antes no estaba en B y ahora sí.

- No en cada escritura de un pedido que ya estaba en B: el aviso saldría dos
  veces.
- Y tampoco **sólo** en las actualizaciones: un documento que **nace** en B
  también entró en B. El trigger escucha la escritura, creación incluida.

### 4. Precio y total se recalculan en el servidor

El navegador manda **qué** (ids y cantidades), nunca **cuánto**. El servidor lee
los precios, calcula el total y con ese total crea el cobro. Un total que llega
del navegador se ignora.

### 5. El token de Mercado Pago nunca llega al cliente

El access token vive sólo del lado del servidor, como secreto. Nunca en el repo
([ADR 007](007-repo-publico.md)), nunca en una variable `NEXT_PUBLIC_*`, nunca
en el bundle. Lo que necesite el navegador es lo que Mercado Pago define como
público, si el producto elegido lo usa.

### 6. Quién confirma una transferencia: TODO(dato)

Subir el comprobante **no confirma el pago**: deja el pedido esperando
confirmación.

- **TODO(dato): quién confirma, y desde dónde.** La gestión todavía no existe
  ([ADR 001](001-forma-del-monorepo.md)). Se pregunta antes de la primera tarea
  de confirmación de transferencias ([índice](../../_index.md)).

> **Enmienda 2026-12-09 ([ADR 011](011-productos-stock-y-pedidos.md)).**
> - **Quién confirma: cualquiera de los dos admins**, desde la gestión (web o
>   APK), con los mismos permisos. Un admin es una cuenta de Firebase Auth con
>   su documento `admins/{uid}` creado a mano en la consola. El TODO de arriba
>   queda cerrado.
> - **Con el comprobante subido, el pedido queda firme**: no vence solo. Sale
>   de ese estado sólo si un admin lo confirma, lo rechaza o lo cancela.
> - Al confirmar, el admin carga el **monto recibido**; si no coincide con el
>   total, el pedido queda pagado pero marcado para revisar.
- Lo que sí queda decidido: confirmar es una acción **explícita** y separada de
  la subida, sólo la puede hacer un admin (es quien puede leer el comprobante,
  regla 7), y es idempotente (regla 1): confirmar dos veces tiene un solo
  efecto.

### 7. Los comprobantes van a Storage y sólo los lee un admin

- En una ruta propia de Storage, con `storage.rules` que dan lectura **sólo a
  admin**.
- **Nunca una URL de descarga pública.** La URL con token de Storage la abre
  cualquiera que la tenga: no se guarda en un documento ni se manda.
- La subida está acotada al pedido que espera ese comprobante, con tipo y tamaño
  limitados en la regla. Cómo se identifica a quien sube (si el comprador tiene
  cuenta o no) se diseña en la tarea de transferencias: TODO(dato).

### 8. Los cuatro tests del Workflow D, antes del primer cobro

| # | Caso | Tiene que pasar |
|---|---|---|
| 1 | **Duplicado:** el mismo aviso de Mercado Pago dos veces; la misma confirmación de transferencia dos veces | **Un solo efecto**, contado: un cambio de estado, un aviso |
| 2 | **Fuera de orden:** "aprobado" después de "cancelado", o el aviso antes de que exista el pedido | El estado final es el que dice la consulta; nada se revierte por llegar tarde |
| 3 | **Firma o credencial inválida** | Rechazo, y ningún efecto |
| 4 | **Un id de pago que Mercado Pago no reconoce** | Ningún efecto |

Corren contra el sandbox de Mercado Pago (credenciales de prueba). Cada
hallazgo de `revisor-de-riesgo` se cierra con un test que lo nombra y que falla
antes del arreglo.

## Consecuencias para el deploy

- **La UI que dispara el cobro sale después de que su backend esté
  verificado**, apagada por un interruptor que se pueda comprobar desde afuera
  (por ejemplo, un atributo en el HTML de la tienda), y se prende al final.
- **Nada de esto va por el carril B**, por chico que parezca.

## Lo que queda abierto

Se destraba con la primera tarea de checkout o de confirmación de
transferencias:

- ~~Quién confirma una transferencia~~: los dos admins (enmienda de la regla 6).
- Qué producto de Mercado Pago se usa: se decide en esa tarea (carril C, y
  después D).
- ~~Los estados del pedido y su tabla de transiciones~~: fijados en el
  [ADR 011](011-productos-stock-y-pedidos.md).
- ~~Si un pedido descuenta stock~~: **sí**. Hay stock chico; el pedido lo
  reserva (en Mercado Pago, al entrar el pago) y lo libera si se cae
  ([ADR 011](011-productos-stock-y-pedidos.md)). Liberar dos veces la misma
  reserva es un doble efecto en el sentido de la regla 1.
- Cómo se envía: Andreani, Correo Argentino o a convenir, con un cotizador
  propio reemplazable por la API ([ADR 011](011-productos-stock-y-pedidos.md),
  sección 7).

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Escribir el estado con lo que trae el cuerpo del webhook | El cuerpo se puede falsificar. La verdad sale de la consulta (regla 2). |
| Calcular el total en el navegador | Lo puede cambiar cualquiera desde las herramientas del navegador (regla 4). |
| Que subir el comprobante confirme el pago | Cualquier archivo marcaría el pedido como pagado (regla 6). |
| Comprobantes con URL pública | Tienen datos de quien pagó; la URL con token se reenvía y no caduca sola (regla 7). |
| Diferir el contrato hasta la feature | Un componente que nunca ejecutó no tiene evidencia de funcionar: el webhook estrenaría todo de golpe, con plata real. |

## Costo en el recurso escaso — campo obligatorio

**Cuota de Firebase — estimación, sin medir:**

```
escrituras por pedido (el pedido, el marcador, el cambio de estado)
  × pedidos por día (TODO(dato))
  = N escrituras/día, contra la cuota sin cargo de escrituras (TODO(dato), ADR 002)
más una invocación de función por aviso de Mercado Pago, que puede mandar más de uno por pago
```

Lo que rompe la cuota no son las ventas: es un **loop**, un trigger que se
vuelve a disparar con su propia escritura, o un reintento sin marcador. Ése es
el caso malo, y las reglas 1 y 3 son la defensa.

**RAM:** los tests corren contra el emulador. Sin medir: se miden antes de
correrlos en esta máquina (7,9 GB en total, 2 GB libres el 2026-12-09).

## Cómo se verifica

- **Antes de producción:** los cuatro tests de la regla 8, en verde, y cada uno
  visto en rojo antes del arreglo.
- **En producción (D, paso 7):** una operación real mínima, y contar que el
  pedido pasó **una sola vez** a pagado y que el aviso salió **una vez**.
- **Control positivo** antes de afirmar que un aviso no llegó: encontrar uno que
  sí llegó. Sin eso, una lista vacía por un error de lectura confirma cualquier
  cosa.

## ⚠️ EXTRAPOLADO

Nada de este contrato se validó en Zuco. Viene del kit `arranque`, destilado de
dos proyectos: PadelPunilla, que difirió los pagos, y bouquet, que escribió el
mismo contrato antes de cobrar. Lo validado allá es el mecanismo: triggers
*at-least-once*, documentos que nacen en el estado final (en bouquet, un trigger
que sólo escuchaba actualizaciones no corría para las órdenes creadas ya
pagadas) y verificación con control positivo.
