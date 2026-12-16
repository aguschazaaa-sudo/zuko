## Why

La tienda muestra productos y tiene carrito, pero no puede vender: no hay catálogo real, ni
stock, ni pedidos, ni nadie del lado del servidor que calcule cuánto se cobra. El diseño está
aceptado desde el 2026-12-09 ([ADR 011](../../../docs/vault/architecture/decisions/011-productos-stock-y-pedidos.md))
y el 2026-12-15 Agus cerró las reglas de venta que faltaban (arrepentimiento, plazos de lo que
se imprime y cajas sorpresa). Este cambio convierte las dos cosas en un plan que se puede
implementar y verificar en CI.

## What Changes

- **Contratos compartidos** (`packages/contratos`): los tipos y la validación de lo que viaja
  entre la tienda, la gestión y las functions.
- **Emulador de Firebase en CI**, para probar reglas y functions sin tocar la máquina de Agus.
- **Reglas de Firestore reales**: el catálogo se lee en público; nada lo escribe un cliente;
  pedidos, cupones y configuración sólo los lee un admin.
- **Catálogo y stock**: productos con variantes; cajas sorpresa con sus versiones y chances;
  el stock sólo lo tocan las functions (`guardarProducto`, `ajustarStock`).
- **Pedidos**: `crearPedido` calcula el total en el servidor, aparta el stock, y no duplica un
  pedido si la persona reintenta.
- **La vida del pedido**: una tabla de estados única (`cambiarEstado`), vencimientos automáticos
  (`vencerPedidos`), pedidos frenados para revisar, y el estado `devuelto` del
  [ADR 021](../../../docs/vault/architecture/decisions/021-cotizador-de-envio.md).
- **Seguimiento sin cuenta y arrepentimiento**: un link secreto por pedido, sin datos
  personales; el botón pide la cancelación, no cancela.
- **Cambios respecto del ADR 011, por las reglas del 2026-12-15:**
  - Lo que hay que imprimir **no tiene plazo prometido**: se saca `plazoImpresionDias`.
  - **Preventa con fecha**, prendida a mano por un admin cuando la cola se llena.
  - **El arrepentimiento se puede pedir hasta el plazo de la ley después de la entrega**, no
    "hasta antes del envío". El botón va sólo en el seguimiento.
  - **Las cajas se venden de lotes armados**; sin lote, se imprime uno entero, salvo las
    tiradas limitadas. Las chances son públicas; el nombre de la figura secreta, no.

## Capabilities

### New Capabilities
- `acceso-y-reglas`: quién lee y escribe qué en Firestore, cómo se habilita un admin, y App Check.
- `catalogo-y-stock`: productos, variantes, cajas con versiones y chances, y cómo se carga y se mueve el stock.
- `pedidos`: crear un pedido, calcular el total, apartar el stock y la preventa.
- `vida-del-pedido`: estados, transiciones, vencimientos y pedidos frenados para revisar.
- `seguimiento-y-arrepentimiento`: la página de seguimiento sin cuenta y el pedido de arrepentimiento.

### Modified Capabilities
<!-- No hay specs previas en openspec/specs/. -->

## Impact

- **Código nuevo:** `packages/contratos/`, `functions/src/` (dominio y siete functions),
  `firestore.rules`, `firestore.indexes.json`, jobs nuevos en `.github/workflows/ci.yml`.
- **Nada visible en la tienda ni en la gestión todavía**: el checkout, la página de seguimiento
  y las pantallas de la gestión son cambios aparte, que arrancan después de que esto esté
  verificado ([ADR 004](../../../docs/vault/architecture/decisions/004-contrato-de-cobros.md)).
- **Fuera de este cambio:** Mercado Pago (cobro y aviso), la subida del comprobante, el cálculo
  real del envío (ADR 021), las fotos de producto y la carga inicial del catálogo.
- **Bloqueos antes de desplegar** (no antes de escribir): elegir la ubicación de Firestore, y
  separar los datos de la tienda de prueba de los de producción.
- **Costo en Firebase:** el del ADR 011 (≈ 5 a 15 escrituras por pedido en su vida, 96
  lecturas por día fijas de `vencerPedidos`, cada 30 minutos; eran ≈ 580 cada 5), sin medir contra la cuota.
- **Carril D** ([workflows](../../../docs/vault/workflows.md)): toca precios, stock y datos de quien compra.
