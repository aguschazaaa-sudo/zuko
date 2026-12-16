## Context

- **Hoy:** `functions/` no exporta ninguna function, `firestore.rules` está cerrada del todo,
  no existe `packages/` ni la base de Firestore. La tienda está publicada con un catálogo
  simulado (`apps/tienda/lib/catalogo-simulado.ts`, `deposito-simulado.ts`) y un carrito que
  no vende ([ADR 017](../../../docs/vault/architecture/decisions/017-carrito.md)).
- **El diseño de fondo es el [ADR 011](../../../docs/vault/architecture/decisions/011-productos-stock-y-pedidos.md)**,
  aceptado el 2026-12-09, con el contrato de cobros del
  [ADR 004](../../../docs/vault/architecture/decisions/004-contrato-de-cobros.md). Este
  documento no los repite: dice qué toma de ellos y qué cambia.
- **Reglas nuevas del 2026-12-15** (Agus): arrepentimiento con el plazo de la ley y el botón sólo
  en el seguimiento; sin plazo prometido para lo que se imprime; preventa con fecha cuando la
  cola se llena; cajas de lotes armados, con chances públicas; la plata se devuelve a mano.
- **Restricciones de la máquina:** acá no se compila, no se testea ni se lintea. Todo se verifica
  en CI, leyendo el log. Concurrencia esperada: baja (una impresora, dos admins).
- **Quiénes deciden:** las reglas del negocio, Agus. Este diseño técnico, lo propone Claude y lo
  aprueba Agus.

## Goals / Non-Goals

**Goals:**
- Un backend que cree pedidos, aparte y libere stock sin errores dobles, y lleve cada pedido por
  sus estados, verificado contra el emulador en CI antes de que ninguna pantalla lo use.
- Que la plata y el stock nunca dependan de lo que diga el navegador.
- Que la tienda y la gestión puedan construirse encima sin cambiar el modelo.

**Non-Goals:**
- Mercado Pago (el cobro y su aviso): otro cambio, carril C y después D. Acá sólo se fija que
  entra a `pagado` por una consulta, con la condición de monto.
- La subida del comprobante y `storage.rules`.
- El cálculo real del envío (ADR 021): acá se usa la interfaz `Cotizador` con una implementación
  falsa en los tests.
- Fotos de producto, carga inicial del catálogo, pantallas de la tienda y de la gestión.
- Avisar automáticamente un atraso: se avisa a mano por WhatsApp.
- Pasar a preventa solo cuando la cola se llena: falta saber cuánto imprime la impresora.

## Decisions

### 1. Todo lo que escribe es una function; el dominio es código puro
Las siete functions (`crearPedido`, `guardarProducto`, `ajustarStock`, `cambiarEstado`,
`vencerPedidos`, `verSeguimiento`, `solicitarArrepentimiento`) son las únicas que escriben.
El cálculo del total, partir líneas, la tabla de transiciones y los relojes viven en
`functions/src/dominio/`, sin Firebase adentro, con tests unitarios.
- *Alternativa descartada:* que la tienda escriba y las reglas validen. Las reglas no calculan
  precios. *Otra:* server actions de Next. El dominio quedaría en dos lugares, y la gestión
  también lo necesita.

### 2. `packages/contratos`, empaquetado adentro de `functions/`
Los tipos y la validación viven en `packages/contratos`. Como el deploy sube sólo `functions/`,
el build de functions SHALL incluir el contrato (empaquetado o copiado al construir), y un job de
CI construye desde una copia que tiene sólo `functions/`. El esquema JSON para la gestión
(Flutter) se genera recién cuando arranque la gestión.
- *Alternativa:* dependencia de workspace. Rompe el deploy de Firebase, que no sube la raíz.

### 3. La guarda del doble efecto es `reservaActiva`, en la misma transacción
Igual que el ADR 011, sección 4: liberar sólo si es `true`, volver a apartar sólo si es `false`.
Un marcador fijo por pedido no sirve, porque la misma reserva se toma y se suelta varias veces.

### 4. Cambios al modelo del ADR 011

| Qué | Antes (ADR 011) | Ahora |
|---|---|---|
| Plazo de impresión | `plazoImpresionDias` por producto | Se saca. Sin preventa no hay fecha |
| Preventa | No existía | `config/tienda.preventa: { activa, fechaEntrega }`, la prende un admin. El pedido guarda `fechaPrometida` si tiene `aImprimir` |
| Arrepentimiento | Hasta antes de `enviado` | Hasta `arrepentimientoDias` después de `entregadoEn`, que se guarda al entregar |
| Cajas | `tipo: 'caja'`, el reparto en la gestión | Además: `versiones: [{ nombre?, foto?, chance, secreta }]`, chances que suman 100; la secreta sin nombre ni foto en el documento público |
| Envío del pedido | `destino` sin definir | La forma de la sección 6 del ADR 021 |
| Estados | Sin `devuelto` | `devuelto`, de la sección 7 del ADR 021 |

- **Dónde vive el nombre de la secreta:** en un documento aparte que sólo lee un admin
  (`productos/{id}/privado/versiones`), para que la gestión la muestre al armar los lotes.
- **`arrepentimientoDias` arranca en 10**, que es lo que Claude recuerda de la ley (sin
  verificar). Lo carga Agus en `config/tienda`.

### 5. Separar prueba de producción antes del primer deploy
La tienda de prueba y la de producción comparten el proyecto `zuko-3d`. Con backend, un pedido
de prueba bajaría stock real. Propuesta: **un proyecto de Firebase aparte para prueba**, con
sus reglas, functions y base, y `tienda-prueba` apuntando ahí.
- *Alternativa:* una segunda base con nombre en el mismo proyecto. Más barata, pero las reglas de
  Storage que leen Firestore sólo funcionan con la base `(default)` (ADR 011, sección 11), y las
  functions tendrían que elegir la base según el canal.

### 6. La ubicación de Firestore va con App Hosting
`us-east4`, la región de la tienda, para que cada lectura no cruce de región. Las functions van
en la misma región. Se confirma en la documentación que Firestore la ofrezca antes de crear la base.

## Risks / Trade-offs

- **Un índice que falta hace que nada venza, en silencio** (el emulador no los exige) → los dos
  índices compuestos son parte de la tarea, y en producción se corren las consultas reales.
- **Liberar dos veces infla el stock** → test concurrente dedicado; es el que más importa.
- **Un pago de una limitada que ya no existe** → `requiereRevision`; con la concurrencia que
  hay debería ser raro.
- **Una limitada apartada 72 horas por transferencia sin pagar** le quita la unidad a quien sí
  iba a pagar → abierto (abajo); hoy se acepta.
- **El botón sólo en el seguimiento y la caja abierta sin arrepentimiento pueden chocar con la
  ley** → decisión de Agus del 2026-12-15, sin consultar; queda registrado.
- **Un cliente que pierde el link** (no hay mail automático) → más consultas por WhatsApp.
  Abierto.

## Migration Plan

1. **Antes de escribir:** aprobar el ADR 021 al menos en su parte que toca al pedido
   (secciones 6 y 7), o el contrato se escribe dos veces.
2. **Escribir y verificar en CI**, tarea por tarea (tasks.md), con el emulador.
3. **Antes de desplegar:** crear el proyecto de prueba, elegir la ubicación de Firestore.
4. **Orden de deploy:** reglas e índices → functions → nada de UI. El CD suma reglas y functions
   con `needs:` antes de la tienda ([ADR 019](../../../docs/vault/architecture/decisions/019-cd-de-la-tienda.md)).
5. **Verificación en producción:** un pedido real mínimo; el stock baja una vez y vuelve una vez
   al vencer; las consultas de `vencerPedidos` corren; el link de seguimiento no muestra datos
   personales (control negativo: un token inventado).
6. **Vuelta atrás:** sin UI que llame a las functions, apagar es volver a desplegar las reglas
   cerradas y borrar las functions. No hay datos de clientes que migrar.

## Open Questions

- **Una limitada por transferencia:** ¿se aparta 72 horas como el resto, o menos?
- **Desde cuántos días de cola se prende la preventa**, y quién pone la fecha (falta la impresora
  para medir).
- **Mail automático con el link de seguimiento**, o sólo en pantalla y por WhatsApp.
- **Mercado Pago:** minutos de pre-reserva y plazo del pedido (hasta entonces, rechazado).
- **Descuento por medio de pago y cupones:** qué medio, cuánto, porcentaje o monto fijo, si se
  suman y si alcanzan al envío.
- **Envío "a convenir":** si cobra cero o frena el pedido.
