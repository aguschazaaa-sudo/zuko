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
([ADR 004](../architecture/decisions/004-contrato-de-cobros.md)). Los estados del
pedido y sus nombres se escriben en el ADR de la primera tarea de checkout.

- Envío: TODO(dato).

### Cobro

Hay dos medios: **Mercado Pago** o **transferencia con comprobante**. Es el eje
de riesgo de Zuco ([workflows](../workflows.md)).

### Comprobante — `comprobante`

El archivo que sube quien pagó por transferencia. Va a Storage y **sólo lo lee
un admin**. Subirlo no confirma el pago
([ADR 004](../architecture/decisions/004-contrato-de-cobros.md), reglas 6 y 7).

### Admin

Quien puede leer los comprobantes y confirmar transferencias.

- Quién es: TODO(dato).

## Palabras que todavía no son términos

| Palabra | Por qué no |
|---|---|
| drop | No figura en lo que se sabe del negocio. Entra si Agus lo confirma. |
| stock | No se sabe si hay stock armado o se imprime a pedido — TODO(dato). Hasta saberlo, ningún documento da por hecho uno ni otro. |
