## ADDED Requirements

### Requirement: El catálogo se lee en público y ningún cliente lo escribe
Las reglas de Firestore SHALL permitir leer `productos` a cualquiera, con o sin cuenta, y SHALL rechazar toda escritura de un cliente en `productos`, `pedidos`, `cupones`, `config`, `contadores`, `idempotencia` y `admins`. Esas colecciones sólo las escriben las functions.

#### Scenario: Un visitante lee el catálogo
- **WHEN** un navegador sin cuenta lee `productos/{id}`
- **THEN** la lectura se permite

#### Scenario: Un cliente intenta escribir un producto
- **WHEN** un usuario con cuenta, sea admin o no, escribe en `productos/{id}` desde el cliente
- **THEN** la escritura se rechaza

#### Scenario: Un cliente intenta crear un pedido directo en la base
- **WHEN** un navegador escribe un documento en `pedidos/`
- **THEN** la escritura se rechaza

### Requirement: Los pedidos sólo los lee un admin
Las reglas SHALL permitir leer `pedidos`, `cupones` y `config` sólo a un usuario autenticado cuyo `admins/{uid}` exista.

#### Scenario: Un anónimo intenta leer un pedido
- **WHEN** un navegador sin cuenta lee `pedidos/{id}`
- **THEN** la lectura se rechaza

#### Scenario: Una cuenta sin habilitar intenta leer un pedido
- **WHEN** un usuario con cuenta de Firebase Auth y sin documento `admins/{uid}` lee `pedidos/{id}`
- **THEN** la lectura se rechaza

#### Scenario: Un admin lee un pedido
- **WHEN** un usuario cuyo `admins/{uid}` existe lee `pedidos/{id}`
- **THEN** la lectura se permite

### Requirement: Un admin se habilita sólo a mano
El acceso de admin SHALL depender únicamente de que exista `admins/{uid}`, creado a mano en la consola de Firebase. Ningún cliente SHALL poder leer ni escribir `admins/`, tampoco el propio documento.

#### Scenario: Alguien intenta habilitarse solo
- **WHEN** un usuario con cuenta crea `admins/{su propio uid}` desde el cliente
- **THEN** la escritura se rechaza y el usuario sigue sin acceso de admin

#### Scenario: Las functions de admin preguntan lo mismo que las reglas
- **WHEN** un usuario sin `admins/{uid}` llama a `cambiarEstado`, `guardarProducto` o `ajustarStock`
- **THEN** la function rechaza la llamada sin ningún efecto

### Requirement: Las llamadas de la tienda exigen App Check
`crearPedido` SHALL exigir un token de App Check válido. No hay topes de unidades ni de pedidos por persona: App Check sólo exige que la llamada venga de la tienda.

#### Scenario: Una llamada sin App Check
- **WHEN** se llama a `crearPedido` sin token de App Check
- **THEN** la llamada se rechaza sin crear pedido ni apartar stock
