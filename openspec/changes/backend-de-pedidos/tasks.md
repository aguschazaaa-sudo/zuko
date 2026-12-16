Reglas para todas las tareas: en serie, de abajo hacia arriba, un subagente por grupo con su
contrato (qué entrega, cómo se verifica, qué no toca). **Nada se compila ni se testea en esta
máquina**: se verifica leyendo el log del job de CI, con cada test visto en rojo antes de pasar.
Carril D.

## 0. Antes de escribir código (Agus)

- [ ] 0.1 Aprobar el ADR 021 al menos en sus secciones 6 (lo que el pedido guarda para despachar) y 7 (`devuelto`)
- [x] 0.2 Aprobar este cambio (proposal, specs y design) — Agus pidió el apply, 2026-12-15
- [x] 0.3 Enmendar el ADR 011 con las reglas del 2026-12-15 y un enlace a este cambio (skill `post-task-doc`)

## 1. Contratos compartidos

- [ ] 1.1 Crear `packages/contratos` con los tipos y la validación del pedido de compra, del pedido, de las llamadas de la gestión y de la respuesta del seguimiento, con la forma de envío del ADR 021
- [ ] 1.2 Incluir el contrato en el build de `functions/` sin depender de la raíz del repo
- [ ] 1.3 Job de CI que construye `functions/` desde una copia que tiene sólo esa carpeta, y otro que construye `apps/tienda` con el contrato

## 2. Emulador en CI

- [ ] 2.1 Job de CI que levanta el emulador de Firestore y corre tests de reglas
- [ ] 2.2 Un test que tiene que fallar, falla (control negativo del job)

## 3. Reglas de Firestore

- [ ] 3.1 `firestore.rules`: `productos` de lectura pública; `productos/{id}/privado` sólo admin; ninguna escritura de clientes en `productos`, `pedidos`, `cupones`, `config`, `contadores`, `idempotencia` ni `admins`
- [ ] 3.2 Lectura de `pedidos`, `cupones` y `config` sólo con `admins/{uid}`; `admins/` sin lectura ni escritura de clientes
- [ ] 3.3 Tests de reglas: anónimo no lee un pedido; cuenta sin habilitar tampoco; admin sí; nadie crea su propio `admins/{uid}`; nadie escribe `productos` ni `pedidos`; un visitante no lee `privado`

## 4. Dominio puro

- [ ] 4.1 Cálculo del total en centavos (subtotal, cupón, descuento por medio de pago, envío) con los parámetros de `config/tienda`
- [ ] 4.2 Partir líneas en `deStock` y `aImprimir`; rechazar limitada sin stock, producto o variante apagados; cajas sin lote armado a `aImprimir` salvo limitadas
- [ ] 4.3 Validar cajas: chances que suman 100 y secreta sin nombre ni foto en lo público
- [ ] 4.4 Relojes por medio de pago, con rechazo si faltan plazos; `fechaPrometida` sólo con preventa prendida y unidades `aImprimir`
- [ ] 4.5 Tabla de transiciones con `devuelto`; `requiereRevision` frena `en_produccion` y `listo`; test de que todo estado con reserva tiene salida por tiempo, salvo `comprobante_recibido`
- [ ] 4.6 Plazo de arrepentimiento: abierto hasta `arrepentimientoDias` después de `entregadoEn`
- [ ] 4.7 Interfaz `Cotizador` y una implementación falsa para los tests

## 5. Crear pedidos y mover el stock

- [ ] 5.1 `crearPedido` (callable, App Check obligatorio): transacción única con productos, stock, cupón, contador, idempotencia y pedido; token de seguimiento guardado como hash
- [ ] 5.2 `guardarProducto` (sólo admin), que nunca escribe `stock` y guarda la secreta en `privado`
- [ ] 5.3 `ajustarStock` (sólo admin), en transacción y sin dejar stock negativo
- [ ] 5.4 Tests concurrentes contra el emulador: total del navegador ignorado; dos pedidos por la última limitada (uno pasa); misma `claveIdempotencia` dos veces (un pedido, stock baja una vez, mismo link); medio sin plazos rechazado; `guardarProducto` en medio de una reserva no la pisa; sin App Check, rechazo

## 6. Vencimientos

- [ ] 6.1 `vencerPedidos`, programada cada 30 minutos (eran 5; Agus, 2026-12-16), con una transacción por pedido que vuelve a leer antes de escribir
- [ ] 6.2 Los dos índices compuestos en `firestore.indexes.json`
- [ ] 6.3 Tests concurrentes: dos corridas a la vez (stock sube una vez); pre-reserva de Mercado Pago suelta sin cambiar el estado; pago mientras se suelta (stock correcto, nunca negativo); `comprobante_recibido` vencido no se toca (control negativo); variante apagada no traba
- [ ] 6.4 Alerta sobre los logs de error de `vencerPedidos`

## 7. Cambiar estados

- [ ] 7.1 `cambiarEstado` (callable, sólo admin): confirmar transferencia con monto, rechazar comprobante, cancelar, pago tardío, limpiar `requiereRevision`, producción, envío, entrega con `entregadoEn`, `devuelto`, registrar la devolución de la plata
- [ ] 7.2 Tests concurrentes: confirmar dos veces a la vez (un cambio, una reserva); no admin rechazado; monto distinto marca revisión; limitada agotada al volver a apartar marca revisión; pago desde `cancelado` marca revisión; cancelar un pagado devuelve el stock una vez; `devuelto → cancelado` no suma stock

## 8. Seguimiento y arrepentimiento

- [ ] 8.1 `verSeguimiento`: busca por hash y devuelve sólo número, estado, líneas, fechas, `fechaPrometida` y código del correo
- [ ] 8.2 `solicitarArrepentimiento`: marca sin cancelar, una sola vez, dentro del plazo
- [ ] 8.3 Tests: token válido sin el mail en la respuesta (control positivo: el mail está en el pedido); token inventado y token con un carácter cambiado dan lo mismo; arrepentimiento dos veces, una marca; fuera de plazo, rechazo; caja sorpresa se marca igual

## 9. Revisión del lote

- [ ] 9.1 `cazador-de-puertas` sobre los archivos tocados: cada function tiene quién la llama (aunque sea sólo un test hasta que haya UI)
- [ ] 9.2 `revisor-de-riesgo` sobre el lote: idempotencia, reservas y orden de deploy; cada hallazgo se cierra con un test que falla antes del arreglo

## 10. Despliegue (Agus decide cada paso)

- [ ] 10.1 Crear el proyecto de Firebase de prueba y apuntar `tienda-prueba` ahí
- [ ] 10.2 Elegir la ubicación de Firestore (propuesta `us-east4`, confirmada en la documentación) y crear las bases
- [ ] 10.3 Sumar reglas, índices y functions al CD, antes de la tienda
- [ ] 10.4 Verificar en producción: un pedido real mínimo, el stock baja una vez y vuelve una vez al vencer, las consultas de `vencerPedidos` corren, el seguimiento no muestra datos personales (control negativo: token inventado)
- [ ] 10.5 `python scripts/revisar_sonar.py --nuevo` después de la corrida de Sonar
