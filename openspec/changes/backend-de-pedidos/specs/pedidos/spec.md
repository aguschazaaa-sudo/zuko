## ADDED Requirements

### Requirement: El pedido lo crea el servidor
El pedido SHALL crearlo sólo `crearPedido`. El navegador SHALL mandar qué compra (variantes, cantidades, cupón, medio de pago, envío y datos de quien compra), nunca cuánto. Todo monto que mande el navegador SHALL ignorarse para cobrar.

#### Scenario: El navegador manda un total falso
- **WHEN** el navegador llama a `crearPedido` con un total de 100 centavos para un producto de 1500000
- **THEN** el pedido se crea con el total que calcula el servidor

### Requirement: Mail y WhatsApp son obligatorios
`crearPedido` SHALL exigir nombre, mail y WhatsApp de quien compra. La compra SHALL hacerse como invitado, sin cuenta.

#### Scenario: Falta el WhatsApp
- **WHEN** se llama a `crearPedido` sin WhatsApp
- **THEN** la llamada se rechaza sin apartar stock

### Requirement: Cada línea se parte en lo que hay y lo que se imprime
Al apartar, cada línea SHALL partirse en `deStock` (lo que había impreso, que se descuenta del stock) y `aImprimir` (lo que falta, que no toca el stock). Las líneas SHALL guardar el nombre y el precio del momento.

#### Scenario: Piden 3 y hay 1
- **WHEN** alguien pide 3 unidades de una variante no limitada con stock 1
- **THEN** la línea queda con `deStock` 1 y `aImprimir` 2, y el stock queda en 0

#### Scenario: Cambia el precio después de comprar
- **WHEN** un admin sube el precio de una variante que está en un pedido de ayer
- **THEN** el pedido de ayer sigue con el precio original

### Requirement: Lo que se imprime no tiene plazo prometido
Un pedido con unidades `aImprimir` no SHALL llevar una fecha de entrega calculada, salvo que esté prendida la preventa. Quien compra recibe el aviso de que se imprime y de que le van avisando.

#### Scenario: Comprar algo sin stock, sin preventa
- **WHEN** se crea un pedido con unidades `aImprimir` y la preventa está apagada
- **THEN** el pedido no tiene `fechaPrometida`

### Requirement: Preventa con fecha, prendida a mano
`config/tienda` SHALL tener una preventa que un admin prende con una fecha de entrega, cuando la cola de impresión se llena. Con la preventa prendida, todo pedido con unidades `aImprimir` SHALL guardar esa fecha como `fechaPrometida`. Lo que ya estaba impreso no cambia.

#### Scenario: Comprar durante la preventa
- **WHEN** la preventa está prendida con fecha 2027-02-10 y alguien compra una unidad sin stock
- **THEN** el pedido guarda `fechaPrometida` 2027-02-10

#### Scenario: Comprar algo impreso durante la preventa
- **WHEN** la preventa está prendida y alguien compra sólo unidades en stock
- **THEN** el pedido no tiene `fechaPrometida`

### Requirement: El total se calcula en un orden fijo y en centavos
El total SHALL calcularse así: subtotal, menos cupón, menos descuento por medio de pago, más envío, redondeando al centavo en cada paso. Los parámetros de descuento SHALL leerse de `config/tienda`. El costo del envío SHALL salir de un `Cotizador` en el servidor; lo que diga el navegador sobre el envío se ignora.

#### Scenario: Un total conocido
- **WHEN** el subtotal es 3000000, el cupón resta 300000, el medio de pago descuenta 10 por ciento y el envío cuesta 800000
- **THEN** el total es 3230000

### Requirement: Los plazos de pago salen de la configuración, y si faltan, se niega
Los plazos de cada medio de pago SHALL leerse de `config/tienda`. Si un medio no tiene sus plazos cargados, `crearPedido` SHALL rechazar ese medio.

#### Scenario: Mercado Pago sin plazos cargados
- **WHEN** alguien pide pagar con Mercado Pago y `config/tienda` no tiene sus minutos de pre-reserva
- **THEN** `crearPedido` rechaza el pedido sin apartar stock

### Requirement: El stock se aparta según el medio de pago
Con transferencia, el stock SHALL apartarse al crear el pedido, por 72 horas. Con Mercado Pago, SHALL apartarse sólo por los minutos de pre-reserva de `config/tienda`; al vencer, el stock vuelve y el pedido sigue esperando el pago. El pedido SHALL guardar dos relojes: `reservaVenceEn` (cuándo suelta el stock) y `venceEn` (cuándo se cae el pedido).

#### Scenario: Un pedido por transferencia
- **WHEN** se crea un pedido por transferencia
- **THEN** `reservaVenceEn` y `venceEn` quedan los dos 72 horas después, y el stock bajó

#### Scenario: Un pedido por Mercado Pago
- **WHEN** se crea un pedido por Mercado Pago con 15 minutos de pre-reserva
- **THEN** `reservaVenceEn` queda 15 minutos después y `venceEn` más tarde

### Requirement: Dos personas por la última unidad
Con dos pedidos simultáneos por la última unidad de una limitada, SHALL crearse uno solo.

#### Scenario: Dos compras a la vez
- **WHEN** dos `crearPedido` por transferencia piden a la vez la única unidad de una limitada
- **THEN** uno se crea, el otro se rechaza, y el stock queda en 0, nunca negativo

### Requirement: Reintentar no duplica
`crearPedido` SHALL recibir una `claveIdempotencia` por intento de compra. Una segunda llamada con la misma clave SHALL devolver el mismo pedido y el mismo link, sin apartar stock otra vez. La clave SHALL mirarse antes de comparar el costo de envío.

#### Scenario: La respuesta se pierde y el navegador reintenta
- **WHEN** llegan dos llamadas con la misma `claveIdempotencia`
- **THEN** existe un solo pedido, el stock bajó una vez, y las dos respuestas traen el mismo link

### Requirement: Un cupón se aparta como el stock
Un uso de cupón SHALL apartarse al crear el pedido y liberarse cuando se libera la reserva, para que los pedidos abandonados no gasten un cupón de usos limitados.

#### Scenario: Un cupón de un solo uso en un pedido que vence
- **WHEN** un pedido con un cupón de un uso vence sin pagarse
- **THEN** el cupón vuelve a tener un uso disponible

### Requirement: El pedido guarda lo necesario para despachar
El pedido SHALL guardar el modo de envío, el correo, la dirección o el punto de retiro copiado entero, el costo y con qué se cotizó (fuente y versión), según la sección 6 del ADR 021. El DNI SHALL pedirse sólo si el envío va por un correo que lo exige.

#### Scenario: Un pedido a sucursal
- **WHEN** alguien compra con envío a sucursal
- **THEN** el pedido tiene el nombre, la dirección y el horario de la sucursal elegida, aunque la sucursal cierre después
