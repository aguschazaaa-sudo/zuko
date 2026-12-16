## ADDED Requirements

### Requirement: Lo que se vende es una variante
Cada producto SHALL tener una o más variantes, guardadas adentro del documento del producto. El precio y el stock SHALL ser de la variante. El precio SHALL ser un entero en centavos de peso. Un producto sin opciones tiene una sola variante.

#### Scenario: Un producto con dos colores
- **WHEN** un admin guarda un producto con una variante roja a 1500000 centavos y una azul a 1600000
- **THEN** el documento del producto tiene las dos variantes, cada una con su precio y su stock

#### Scenario: Un precio con coma
- **WHEN** `guardarProducto` recibe un precio que no es un entero
- **THEN** la llamada se rechaza

### Requirement: Productos y variantes se apagan, no se borran
Ningún producto ni variante SHALL borrarse: se apagan con `activo` o `activa` en `false`. Un producto o una variante apagados SHALL rechazarse al crear un pedido.

#### Scenario: Apagar una variante con pedidos vivos
- **WHEN** un admin apaga una variante que figura en un pedido sin entregar
- **THEN** la variante sigue existiendo y el pedido sigue mostrando su nombre y su precio

### Requirement: El stock son las unidades ya impresas y sin dueño
`stock` SHALL contar sólo unidades impresas que ningún pedido apartó. Sólo las functions SHALL modificarlo. `guardarProducto` SHALL cambiar nombre, precios, atributos, fotos y si está activo, y nunca SHALL escribir `stock`. `ajustarStock` SHALL sumar o restar unidades con una transacción.

#### Scenario: Editar un producto mientras alguien compra
- **WHEN** un admin guarda un cambio de precio mientras `crearPedido` aparta la última unidad de esa variante
- **THEN** el stock final refleja la reserva: el guardado del admin no la pisa

#### Scenario: Cargar unidades recién impresas
- **WHEN** un admin llama a `ajustarStock` con +3 sobre una variante con stock 1
- **THEN** el stock queda en 4

#### Scenario: Restar más de lo que hay
- **WHEN** un admin llama a `ajustarStock` con −5 sobre una variante con stock 2
- **THEN** la llamada se rechaza y el stock sigue en 2

### Requirement: Una tirada limitada se agota
Un producto con `limitada` en `true` SHALL venderse sólo mientras haya stock. Sin stock, no SHALL aceptar unidades para imprimir.

#### Scenario: La última unidad de una limitada
- **WHEN** queda 1 unidad de una limitada y alguien pide 2
- **THEN** la línea se rechaza

### Requirement: Las cajas sorpresa se venden de lotes armados
Un producto de tipo `caja` SHALL tener su lista de versiones, cada una con su chance en porcentaje, cargadas por un admin; las chances SHALL sumar 100. El stock de una caja SHALL contar cajas ya selladas. Sin cajas selladas, una caja que no es limitada SHALL aceptarse para imprimir, entendiendo que se imprime un lote nuevo entero; una caja limitada SHALL agotarse.

#### Scenario: Chances que no suman 100
- **WHEN** un admin guarda una caja con versiones de 50, 30 y 10 por ciento
- **THEN** `guardarProducto` rechaza el guardado

#### Scenario: Una caja sin lote armado
- **WHEN** alguien compra una caja no limitada que tiene stock 0
- **THEN** el pedido se crea con esa línea entera en `aImprimir`

#### Scenario: Una caja limitada sin lote armado
- **WHEN** alguien compra una caja limitada que tiene stock 0
- **THEN** la línea se rechaza

### Requirement: La figura secreta no se publica
Las chances de cada versión SHALL leerse en público. De una versión marcada `secreta`, el documento público SHALL guardar sólo la chance, nunca su nombre ni su foto.

#### Scenario: Leer una caja con secreta
- **WHEN** un visitante lee el producto de una caja que tiene una versión secreta al 5 por ciento
- **THEN** ve que hay una secreta con 5 por ciento, y en el documento no hay ningún dato que diga cuál es
