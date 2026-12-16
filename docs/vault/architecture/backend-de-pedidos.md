# Cómo funciona el backend de pedidos

> Dibujado desde el código de `functions/src` (2026-12-16, `main` en `ccb497d`). Si el
> código cambia, manda el código. Decisiones y porqués: [ADR 011](decisions/011-productos-stock-y-pedidos.md)
> y el cambio `openspec/changes/backend-de-pedidos`. **Escrito y testeado en CI, sin
> desplegar todavía.**

Siete diagramas:

1. [El mapa](#1-el-mapa): quién llama a qué, y qué toca cada uno
2. [Las capas de una function](#2-las-capas-de-una-function)
3. [Crear un pedido](#3-crear-un-pedido)
4. [La vida de un pedido](#4-la-vida-de-un-pedido): estados
5. [La reserva de stock](#5-la-reserva-de-stock): la guarda del doble efecto
6. [Vencimientos](#6-vencimientos)
7. [Seguimiento y arrepentimiento](#7-seguimiento-y-arrepentimiento)
8. [Los datos y quién los lee](#8-los-datos-y-quién-los-lee)

---

## 1. El mapa

Toda escritura pasa por una function. Los navegadores sólo leen el catálogo, directo de
Firestore y con las reglas; todo lo demás lo leen las functions con el Admin SDK, que se
saltea las reglas.

```mermaid
flowchart LR
    subgraph Clientes
        T["Tienda<br/>(navegador de quien compra)"]
        G["Gestión<br/>(admin con cuenta)"]
        R["Cloud Scheduler<br/>cada 30 minutos"]
    end

    subgraph Functions["Cloud Functions · us-east4"]
        direction TB
        subgraph Publicas["Públicas · App Check obligatorio"]
            CP[crearPedido]
            VS[verSeguimiento]
            SA[solicitarArrepentimiento]
        end
        subgraph Admin["Sólo admin · existe admins/uid"]
            GP[guardarProducto]
            AS[ajustarStock]
            CE[cambiarEstado]
        end
        VP[vencerPedidos]
        D[["dominio/<br/>código puro, sin Firebase"]]
        C[["contratos/<br/>esquemas zod"]]
    end

    subgraph FS["Firestore"]
        P[(productos)]
        PR[(productos/id/privado)]
        PE[(pedidos)]
        CU[(cupones)]
        CF[(config/tienda)]
        CO[(contadores)]
        ID[(idempotencia)]
        AD[(admins)]
    end

    T -->|llama| Publicas
    G -->|llama| Admin
    R -->|dispara| VP
    Publicas & Admin & VP --> D
    Publicas & Admin --> C
    Publicas & Admin & VP ==>|"leen y escriben con el Admin SDK<br/>(se saltean las reglas)"| FS
    T -.->|"lee el catálogo directo, con reglas"| P
    G -.->|"lee pedidos, cupones y config directo, con reglas"| PE
```

| Function | Lee | Escribe |
|---|---|---|
| `crearPedido` | `config/tienda`, productos, cupón, contador, `idempotencia` | pedido y su historial, stock, uso del cupón, contador, `idempotencia` |
| `verSeguimiento` | `pedidos` (por el hash del token) | nada |
| `solicitarArrepentimiento` | `pedidos`, `config/tienda` | la marca de arrepentimiento y el historial |
| `guardarProducto` | `admins`, el producto | `productos` (nunca el stock) y `privado` |
| `ajustarStock` | `admins`, el producto | el stock de una variante |
| `cambiarEstado` | `admins`, el pedido, productos, cupón, `config/tienda` | estado, stock, uso del cupón, historial |
| `vencerPedidos` | `pedidos` (dos consultas con índice) | estado, stock, uso del cupón, historial |

**Lo que todavía no existe** (otros cambios): el checkout de la tienda que llama a
`crearPedido`, la página de seguimiento, las pantallas de la gestión, el cobro de Mercado
Pago y la subida del comprobante.

---

## 2. Las capas de una function

Cada function tiene una **envoltura** finita (lo que recibe la llamada de internet) y un
**núcleo** con la lógica, que es lo que prueban los tests contra el emulador. Las reglas
del negocio viven en el **dominio**, sin Firebase adentro.

```mermaid
flowchart TB
    L["Llamada de internet<br/>(onCall / onSchedule)"] --> E

    subgraph E["Envoltura · funciones/nombre.ts"]
        E1["App Check<br/>(enforceAppCheck, en las públicas)"]
        E2["Valida la entrada con el contrato<br/>safeParse → invalid-argument"]
        E3["Arma el contexto<br/>uid, appCheck"]
        E1 --> E2 --> E3
    end

    E --> N

    subgraph N["Núcleo · nombreNucleo(db, ctx, datos)"]
        N1["exigirAdmin / exigirAppCheck"]
        N2["Transacción de Firestore<br/>1. todas las lecturas<br/>2. decide con el dominio<br/>3. todas las escrituras"]
        N1 --> N2
    end

    N2 <--> DOM[["dominio/<br/>total · líneas · cajas · relojes<br/>transiciones · arrepentimiento"]]
    N --> ERR{"¿Error?"}
    ERR -->|ErrorDeDominio| H1["HttpsError con details.codigo<br/>(la UI pregunta por el código)"]
    ERR -->|otro| H2["HttpsError internal<br/>(no filtra nada)"]

    TEST["Tests contra el emulador"] -.->|llaman directo| N
```

---

## 3. Crear un pedido

Lo más delicado: el total lo calcula el servidor, el stock se aparta en la misma
transacción, y un reintento no crea un segundo pedido.

```mermaid
sequenceDiagram
    autonumber
    actor Q as Quien compra
    participant T as Tienda
    participant F as crearPedido
    participant K as Cotizador
    participant DB as Firestore

    Q->>T: "Comprar"
    T->>F: solicitud (líneas, medio de pago, envío, datos,<br/>claveIdempotencia) + App Check
    Note over T,F: Sin precios ni totales: si vienen, se rechaza

    F->>F: App Check, contrato (zod estricto),<br/>huella = SHA-256 de la solicitud
    F->>K: cotizar el envío (UNA vez, fuera de la transacción)
    Note over K: Hoy provisorio: "a convenir" = 0,<br/>sucursal y domicilio se rechazan
    K-->>F: costo

    rect rgb(240, 248, 255)
    Note over F,DB: Transacción (se reintenta si otro pedido la toca)
    F->>DB: lee idempotencia/clave
    alt la clave ya existe con la MISMA huella
        DB-->>F: respuesta guardada
        F-->>T: el mismo pedido y el mismo link (no baja stock)
    else la clave existe con OTRA huella
        F-->>T: rechazo clave_reutilizada (sin datos del otro pedido)
    else clave nueva
        F->>DB: lee config/tienda, contadores/pedidos,<br/>productos de las líneas, cupón
        F->>F: dominio: partir líneas (deStock / aImprimir),<br/>total en centavos, relojes, fecha prometida
        alt stock, producto, cupón o plazos no dan
            F-->>T: rechazo, nada escrito
        else todo da
            F->>F: token al azar (en el pedido va sólo su hash)
            F->>DB: escribe pedido (esperando_pago, reservaActiva = true)
            F->>DB: escribe pedidos/id/transiciones (null → esperando_pago)
            F->>DB: baja stock de las líneas deStock
            F->>DB: suma 1 a cupones/codigo.usosReservados
            F->>DB: contador + 1 (número Z-0001…)
            F->>DB: idempotencia/clave (huella + respuesta con el token, vence en 24 h)
        end
    end
    end

    F-->>T: número, total, vencimiento y token
    T-->>Q: link de seguimiento con el token
```

**Si el peso o las medidas cambian mientras se cotiza**, la transacción lo nota, se
cotiza otra vez y se reintenta (hasta 3 cotizaciones).

---

## 4. La vida de un pedido

La tabla única de `dominio/transiciones.ts`. **Admin** = `cambiarEstado` desde la gestión;
**sistema** = una function sola. En línea punteada, lo que dispara un cambio que todavía
no existe (Mercado Pago y la subida del comprobante).

```mermaid
stateDiagram-v2
    direction TB
    [*] --> esperando_pago: crearPedido (aparta stock)

    esperando_pago --> comprobante_recibido: subir_comprobante · sistema (pendiente)
    comprobante_recibido --> esperando_pago: rechazar_comprobante · admin
    esperando_pago --> pagado: confirmar_transferencia · admin
    comprobante_recibido --> pagado: confirmar_transferencia · admin
    esperando_pago --> pagado: confirmar_mercadopago · sistema (pendiente)

    esperando_pago --> esperando_pago: soltar_reserva · vencerPedidos (pre-reserva de MP)
    esperando_pago --> vencido: vencer · vencerPedidos (libera)

    vencido --> pagado: pago_tardio · admin (vuelve a apartar)
    cancelado --> pagado: pago_tardio · admin (vuelve a apartar, queda en revisión)

    pagado --> en_produccion: iniciar_produccion · admin
    pagado --> listo: marcar_listo · admin
    en_produccion --> listo: marcar_listo · admin
    listo --> enviado: marcar_enviado · admin
    enviado --> entregado: marcar_entregado · admin (guarda entregadoEn)
    enviado --> devuelto: marcar_devuelto · admin
    devuelto --> enviado: marcar_enviado · admin (se reenvía)

    esperando_pago --> cancelado: cancelar · admin (libera)
    comprobante_recibido --> cancelado: cancelar · admin (libera)
    pagado --> cancelado: cancelar · admin (libera)
    en_produccion --> cancelado: cancelar · admin (libera)
    listo --> cancelado: cancelar · admin (libera)
    devuelto --> cancelado: cancelar · admin (no devuelve stock)

    entregado --> [*]
    cancelado --> [*]

    note right of comprobante_recibido
        Nunca vence solo:
        espera a que un admin mire el comprobante
    end note
    note left of pagado
        requiereRevision frena
        iniciar_produccion y marcar_listo
        hasta limpiar_revision
    end note
```

**En cualquier estado, sin cambiarlo:** `limpiar_revision` (admin) baja la marca de
revisión; `registrar_devolucion_dinero` (admin) anota la plata devuelta, en los estados
con plata cobrada; `solicitarArrepentimiento` (quien compra) marca `requiereRevision` y
deja historial, **no cancela**.

**Qué marca `requiereRevision`:** el monto confirmado distinto del total; una limitada que
se agotó al volver a apartar; un pago desde `cancelado`; un cupón sin usos al volver a
apartar; el pedido de arrepentimiento; un pedido que `vencerPedidos` no pudo leer.

---

## 5. La reserva de stock

Un pedido toma y suelta la misma reserva varias veces en su vida (vence, paga tarde, se
cancela). Lo que impide liberar o apartar dos veces es **`reservaActiva`**, leída y
escrita en la **misma transacción** que el stock (`resolverEfectoDeReserva`).

```mermaid
flowchart TD
    A["Una transición pide un efecto sobre la reserva"] --> B{"¿Qué efecto?"}

    B -->|liberar| L{"¿reservaActiva?"}
    L -->|true| L1["Devuelve stock de las líneas deStock<br/>(lo ya impreso no vuelve solo)<br/>cupón: usosReservados − 1<br/>reservaActiva = false"]
    L -->|false| L2["Nada: ya estaba suelta<br/>(otra corrida o un admin ganó)"]

    B -->|apartar| P{"¿reservaActiva?"}
    P -->|false| P1["Vuelve a partir las líneas con el stock de hoy<br/>baja stock · cupón + 1<br/>reservaActiva = true"]
    P1 --> P2{"¿Una limitada ya no alcanza,<br/>o el cupón no tiene usos?"}
    P2 -->|sí| P3["requiereRevision = true"]
    P2 -->|no| P4["Listo"]
    P -->|true| P5["Nada: ya estaba apartada"]

    B -->|cerrar_sin_stock| X["reservaActiva = false, sin tocar stock<br/>(devuelto → cancelado: el paquete no volvió al estante)"]
    B -->|nada| N["Nada"]

    L1 --> V{"¿La variante está apagada o se borró?"}
    V -->|sí| V1["Esas unidades no vuelven a ningún stock:<br/>queda anotado en el historial"]
    V -->|no| V2["Vuelven a su variante"]
```

**Dos ejemplos de por qué importa:** si dos corridas de `vencerPedidos` sueltan el mismo
pedido a la vez, la segunda lee `reservaActiva = false` y no suma; si dos admins confirman
el mismo pago a la vez, el segundo encuentra el estado ya cambiado y su transición no vale.

---

## 6. Vencimientos

```mermaid
sequenceDiagram
    autonumber
    participant S as Cloud Scheduler
    participant V as vencerPedidos
    participant DB as Firestore
    participant L as Logs

    S->>V: cada 30 minutos (America/Argentina/Buenos_Aires)
    V->>DB: consulta 1 · índice (reservaActiva, reservaVenceEn)<br/>reservaActiva == true y reservaVenceEn ≤ ahora,<br/>del más viejo al más nuevo, hasta 200, sólo ids
    V->>DB: consulta 2 · índice (estado, venceEn)<br/>estado == esperando_pago y venceEn ≤ ahora,<br/>del más viejo al más nuevo, hasta 200, sólo ids
    DB-->>V: candidatos: un pedido en las dos se procesa una vez,<br/>y si una consulta falla, se loguea y sigue la otra

    loop por cada candidato, una transacción
        V->>DB: vuelve a leer el pedido (otro pudo ganar)
        alt no se puede leer contra el contrato
            V->>DB: requiereRevision, relojes en null<br/>(sale de las consultas para siempre)
            V->>L: "vencerPedidos: fallo" + id + tipo de error
        else ya no corresponde (pagó, lo tocó un admin, comprobante_recibido)
            V->>V: nada
        else venció el pedido
            V->>DB: estado vencido + libera la reserva + historial
        else venció sólo la pre-reserva (Mercado Pago)
            V->>DB: libera la reserva, el estado sigue esperando_pago
        end
    end

    opt hubo errores en la corrida
        V->>L: la corrida termina con error (para que salte la alerta)
    end
```

**Pendiente:** la alerta de Cloud Monitoring sobre el log `vencerPedidos: fallo` se crea
después del primer deploy.

---

## 7. Seguimiento y arrepentimiento

Sin cuenta: el link lleva un token secreto. El pedido guarda sólo su hash, así quien
lea la base no puede armar links.

```mermaid
sequenceDiagram
    autonumber
    actor Q as Quien compra
    participant T as Tienda (página de seguimiento)
    participant VS as verSeguimiento
    participant SA as solicitarArrepentimiento
    participant DB as Firestore

    Q->>T: abre el link con su token
    T->>VS: token + App Check
    VS->>VS: hash = SHA-256(token)
    VS->>DB: pedidos donde seguimientoHash == hash (hasta 2)
    alt ninguno
        VS-->>T: encontrado: false
        Note over VS,T: Igual para un token inventado<br/>y uno con un carácter cambiado
    else más de uno
        VS-->>T: error interno (no devuelve ninguno)
    else uno
        VS->>VS: arma la respuesta campo por campo<br/>y la valida con el esquema estricto
        VS-->>T: número, estado, líneas, fechas,<br/>fecha prometida, código del correo
        Note over VS,T: Nunca: mail, teléfono, nombre,<br/>DNI, dirección ni el hash
    end

    Q->>T: "Quiero arrepentirme"
    T->>SA: token + App Check
    SA->>DB: busca por hash
    rect rgb(255, 248, 240)
    Note over SA,DB: Transacción
    SA->>DB: vuelve a leer el pedido y config/tienda
    SA->>SA: dominio: ¿ya lo pidió? ¿pasaron más de<br/>arrepentimientoDias desde entregadoEn?
    alt ya lo había pedido
        SA-->>T: ya_solicitado (no escribe)
    else fuera de plazo
        SA-->>T: plazo_vencido (no escribe)
    else dentro del plazo
        SA->>DB: arrepentimiento.solicitadoEn, requiereRevision,<br/>historial (el estado y el stock NO cambian)
        SA-->>T: solicitado
    end
    end
    Note over Q,DB: Después, un admin decide en la gestión:<br/>cancelar, devolver la plata a mano, etc.
```

---

## 8. Los datos y quién los lee

```mermaid
erDiagram
    productos ||--o| privado : "productos/id/privado/versiones"
    productos {
        string tipo "figura o caja"
        string nombre
        bool activo
        bool limitada
        map variantes "precio (centavos), stock, activa"
        list versiones "cajas: chances públicas, secreta sin nombre ni foto"
    }
    privado {
        map versiones "nombre y foto de la secreta"
    }
    pedidos ||--o{ transiciones : "pedidos/id/transiciones"
    pedidos {
        string numero "Z-0001"
        string estado
        list lineas "precio congelado, deStock, aImprimir"
        int total "centavos"
        bool reservaActiva
        timestamp reservaVenceEn
        timestamp venceEn
        bool requiereRevision
        string seguimientoHash "SHA-256 del token"
        map comprador "DNI sólo si va por Andreani"
        map envio
        timestamp entregadoEn
        map arrepentimiento
    }
    transiciones {
        string de
        string a
        string quien
        timestamp cuando
    }
    pedidos }o--o| cupones : "descuentos[].codigo"
    cupones {
        int usosReservados
        int usosMaximos
    }
    config {
        map plazos "por medio de pago, en minutos"
        int arrepentimientoDias
        map preventa "activa, fechaEntrega"
        map descuentoMedioPago
    }
    contadores {
        int ultimo "pedidos"
    }
    idempotencia {
        string huella
        map respuesta "incluye el token: nadie la lee desde afuera"
        timestamp expiraEn "TTL 24 h"
    }
    admins {
        string uid "creado a mano en la consola"
    }
```

| Colección | Lee desde un navegador | Escribe |
|---|---|---|
| `productos` | Cualquiera (un producto real; listas de hasta 100) | `guardarProducto`, `ajustarStock`, y el stock lo mueven las functions de pedidos |
| `productos/id/privado` | Sólo un admin | `guardarProducto` |
| `pedidos`, `cupones`, `config` | Sólo un admin | Las functions (`config` y `cupones` se cargan a mano por ahora) |
| `pedidos/id/transiciones` | Nadie todavía (falta su regla para la gestión) | Las functions |
| `contadores`, `idempotencia`, `admins` | Nadie, ni un admin | Las functions; `admins` a mano |
| Cualquier otra | Nadie | Nadie |
