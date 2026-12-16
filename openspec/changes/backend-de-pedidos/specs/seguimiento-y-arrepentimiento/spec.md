## ADDED Requirements

### Requirement: El seguimiento es un link secreto
Al crear el pedido SHALL generarse un token aleatorio de al menos 128 bits. El link SHALL ser `/seguimiento/{token}`, y el pedido SHALL guardar sólo el hash del token.

#### Scenario: Alguien lee la base
- **WHEN** alguien con acceso de lectura a `pedidos` busca el link de un pedido
- **THEN** encuentra sólo el hash, con el que no puede armar el link

### Requirement: El seguimiento no muestra datos personales
`verSeguimiento` SHALL devolver sólo el número, el estado, las líneas (con su tipo y qué parte se imprime), las fechas, la `fechaPrometida` si hay y el código del correo. Nunca SHALL devolver nombre, mail, WhatsApp, DNI ni dirección.

#### Scenario: Ver un pedido propio
- **WHEN** se llama a `verSeguimiento` con un token válido
- **THEN** la respuesta trae el estado, y el mail de quien compró no aparece en ella aunque sí está en el pedido

### Requirement: No se puede averiguar si un pedido existe
Un token inventado y un token con un carácter cambiado SHALL dar la misma respuesta.

#### Scenario: Un token con un carácter cambiado
- **WHEN** se llama a `verSeguimiento` con un token válido al que se le cambió un carácter
- **THEN** la respuesta es idéntica a la de un token inventado

### Requirement: El arrepentimiento se pide desde el seguimiento
El botón de arrepentimiento SHALL estar sólo en la página de seguimiento. `solicitarArrepentimiento` SHALL recibir el token, anotar la fecha del pedido, marcar `requiereRevision` y dejarlo en el historial, sin cancelar nada ni cambiar el estado. Pedirlo dos veces SHALL tener un solo efecto. Cancelar y devolver la plata lo hace un admin, después de hablar con quien compró.

#### Scenario: Pedir el arrepentimiento
- **WHEN** quien compró aprieta el botón en un pedido `pagado`
- **THEN** el pedido sigue `pagado`, con `arrepentimiento.solicitadoEn` y `requiereRevision`

#### Scenario: Apretarlo dos veces
- **WHEN** se llama dos veces a `solicitarArrepentimiento` con el mismo token
- **THEN** hay una sola marca y una sola entrada en el historial

### Requirement: El plazo del arrepentimiento es el de la ley
El arrepentimiento SHALL poder pedirse desde que se crea el pedido hasta `arrepentimientoDias` días después de `entregadoEn`, con `arrepentimientoDias` en `config/tienda`. Mientras el pedido no esté entregado, el plazo sigue abierto. Sin `arrepentimientoDias` cargado, la function SHALL aceptar el pedido igual: ante la duda, se deja pedir.

#### Scenario: Dentro del plazo después de la entrega
- **WHEN** `arrepentimientoDias` es 10 y quien compró lo pide 4 días después de `entregadoEn`
- **THEN** el pedido queda marcado

#### Scenario: Fuera del plazo
- **WHEN** `arrepentimientoDias` es 10 y quien compró lo pide 15 días después de `entregadoEn`
- **THEN** la function responde que el plazo venció y el pedido no cambia

#### Scenario: Una caja sorpresa abierta
- **WHEN** quien compró una caja sorpresa pide el arrepentimiento
- **THEN** el pedido se marca igual; que una caja abierta no tenga arrepentimiento lo resuelve un admin al hablar con quien compró
