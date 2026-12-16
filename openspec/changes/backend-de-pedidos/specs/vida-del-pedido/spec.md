## ADDED Requirements

### Requirement: Una sola tabla de transiciones
Toda transición de estado SHALL pasar por `cambiarEstado` o por las functions del sistema, contra una única tabla en el dominio de `functions/`. Una transición que no está en la tabla SHALL rechazarse. Cada transición SHALL quedar en el historial del pedido con origen, destino, quién, cuándo y motivo.

Las transiciones válidas son las de la sección 4 del ADR 011, más las de `devuelto` de la sección 7 del ADR 021: `enviado → devuelto`, `devuelto → enviado` y `devuelto → cancelado`.

#### Scenario: Una transición inventada
- **WHEN** un admin pide pasar un pedido de `esperando_pago` a `enviado`
- **THEN** `cambiarEstado` lo rechaza y el pedido no cambia

#### Scenario: Una transición válida queda registrada
- **WHEN** un admin pasa un pedido de `pagado` a `en_produccion`
- **THEN** el pedido cambia y el historial tiene una entrada con el admin, la fecha y el motivo

### Requirement: Liberar y volver a apartar tiene un solo efecto
Liberar el stock y el cupón de un pedido SHALL ocurrir sólo si `reservaActiva` es `true`, y SHALL dejarla en `false`, en la misma transacción que el stock. Volver a apartar SHALL ocurrir sólo si es `false`, y SHALL dejarla en `true`.

#### Scenario: Dos liberaciones a la vez
- **WHEN** dos corridas de `vencerPedidos` liberan a la vez el mismo pedido
- **THEN** el stock sube una sola vez

#### Scenario: Cancelar un pedido pagado
- **WHEN** un admin cancela un pedido pagado que tenía 2 unidades apartadas
- **THEN** el stock sube 2 una sola vez, y lo que ya se imprimió para ese pedido no vuelve solo

### Requirement: Los vencimientos corren solos
`vencerPedidos` SHALL correr cada 30 minutos (cada 5 hasta el 2026-12-16; se revisa cuando entre Mercado Pago) y, en una transacción por pedido, SHALL soltar las reservas vencidas sin cambiar el estado y SHALL pasar a `vencido` los pedidos en `esperando_pago` cuyo `venceEn` pasó. Adentro de cada transacción SHALL volver a leer el pedido antes de escribir. Nunca SHALL tocar un pedido en `comprobante_recibido`. Sus consultas SHALL tener índices compuestos en `firestore.indexes.json`.

#### Scenario: Vence la pre-reserva de Mercado Pago
- **WHEN** pasa `reservaVenceEn` de un pedido de Mercado Pago sin pagar
- **THEN** el stock vuelve, `reservaActiva` queda en `false` y el pedido sigue en `esperando_pago`

#### Scenario: Un pedido con comprobante no vence
- **WHEN** pasan más de 72 horas de un pedido en `comprobante_recibido`
- **THEN** el pedido sigue en `comprobante_recibido` con su stock apartado

#### Scenario: Pagan mientras se suelta la reserva
- **WHEN** un admin confirma el pago en el mismo momento en que `vencerPedidos` suelta la reserva
- **THEN** el stock final es correcto y nunca negativo

#### Scenario: Liberar hacia una variante apagada
- **WHEN** vence un pedido cuya variante se apagó
- **THEN** la liberación se registra, la variante se saltea y el pedido igual pasa a `vencido`

### Requirement: Entrar a pagado sin reserva vuelve a apartar
Al pasar a `pagado` con `reservaActiva` en `false` (Mercado Pago, o un pago tardío), el sistema SHALL volver a tomar del stock lo que haya; lo que falta SHALL pasar a `aImprimir`.

#### Scenario: Pago tardío de algo que se repone
- **WHEN** entra el pago de un pedido vencido y la variante no limitada ya no tiene stock
- **THEN** el pedido pasa a `pagado` con esas unidades en `aImprimir`

### Requirement: Confirmar una transferencia compara el monto
Al confirmar una transferencia, el admin SHALL cargar el monto recibido. Confirmar dos veces SHALL tener un solo efecto.

#### Scenario: Monto distinto del total
- **WHEN** un admin confirma una transferencia con un monto menor al total
- **THEN** el pedido pasa a `pagado` y queda frenado para revisar

#### Scenario: Dos confirmaciones a la vez
- **WHEN** los dos admins confirman a la vez el mismo pedido
- **THEN** hay un solo cambio de estado y una sola reserva

### Requirement: Un pedido frenado no avanza
`requiereRevision` SHALL impedir pasar a `en_produccion` o a `listo` hasta que un admin lo limpie con motivo. SHALL marcarse cuando el pago no coincide con el total; cuando al volver a apartar falta stock de una limitada; cuando un pago tardío viene de `cancelado`; cuando al volver a apartar el cupón ya no tiene usos; cuando Mercado Pago informa una devolución o un contracargo; y cuando quien compró pide el arrepentimiento.

#### Scenario: Pasar a producción un pedido frenado
- **WHEN** un admin intenta pasar a `en_produccion` un pedido con `requiereRevision`
- **THEN** `cambiarEstado` lo rechaza

#### Scenario: Pago tardío de una limitada agotada
- **WHEN** entra el pago de un pedido vencido de una limitada que ya no tiene stock
- **THEN** el pedido pasa a `pagado` con `requiereRevision`

### Requirement: La entrega queda fechada
Al pasar a `entregado`, el pedido SHALL guardar `entregadoEn`, porque de ahí corre el plazo de arrepentimiento.

#### Scenario: Marcar un pedido entregado
- **WHEN** un admin pasa un pedido de `enviado` a `entregado`
- **THEN** el pedido tiene `entregadoEn` con esa fecha

### Requirement: Un paquete devuelto no suma stock solo
Pasar de `devuelto` a `cancelado` SHALL cerrar la reserva sin sumar stock, porque la figura pudo volver rota. Si volvió sana, un admin la carga con `ajustarStock`.

#### Scenario: Cancelar un paquete que volvió
- **WHEN** un admin pasa un pedido de `devuelto` a `cancelado`
- **THEN** el stock no cambia y `reservaActiva` queda en `false`

### Requirement: La devolución de la plata la registra un admin
La plata se devuelve a mano, fuera del sistema. El admin SHALL registrar en el pedido el monto, el medio y la fecha de la devolución.

#### Scenario: Registrar una devolución
- **WHEN** un admin registra una devolución de 1500000 centavos por transferencia
- **THEN** el pedido guarda la devolución y la transición queda en el historial
