# ADR 021 — El envío: una tabla propia de precios, y los datos para despachar

- **Fecha:** 2026-12-12
- **Estado:** **en marcha con Andreani** (Agus, 2026-12-30: "se hace el módulo vía scrap a
  Andreani"). Reemplaza el orden de la sección 9, que arrancaba por el Correo. Qué está escrito,
  qué cambió y qué falta: [enmienda del 2026-12-30](#enmienda-2026-12-30-se-hace-con-andreani).
  Prendido el 2026-12-30: el carrito cotiza a domicilio, y la tabla se actualiza a pedido, en
  Cloud Build ([segunda enmienda](#segunda-enmienda-2026-12-30-prendido-y-andreani-bloquea-a-las-functions)).
- **Carril:** D (el envío entra en el total que se cobra; [workflows](../../workflows.md)).
- **Decide:** Agus, qué correos se ofrecen, el margen y las cajas. El diseño técnico lo
  propone Claude.
- **Completa a:** [ADR 011](011-productos-stock-y-pedidos.md): la sección 7, que dejó la
  interfaz `Cotizador` y mandó el cálculo a su propio ADR; y el pedido, que no guarda lo
  necesario para despachar (secciones 3 y 4).

## Contexto

La regla N6 del ADR 011 pide ofrecer Andreani o Correo Argentino con un **cotizador
propio**, que después se pueda cambiar por la API de los correos. Hoy no hay API:

| Correo | Qué hay sin convenio (verificado el 2026-12-12) |
|---|---|
| **Andreani** | Su cotizador web es público y responde precios en JSON, sin cuenta, clave ni CAPTCHA |
| **Correo Argentino** | MiCorreo pide cuenta. Su API existe y cotiza, pero las credenciales las dan ellos. El PDF de precios que publican es de febrero de 2023 |

Y el ADR 011 tiene dos huecos:

- Cotiza recién en `crearPedido`. **Quien compra necesita ver el envío antes de pagar.**
- Guarda un `destino` sin definir. **Con eso no se puede despachar:** alguien paga "a sucursal"
  y nadie sabe a cuál.

### Cómo cobra Andreani (medido)

Con varios cientos de consultas al cotizador público:

- **Precio = tarifa de la zona × escalón de peso.** Los escalones son 1, 2, 3, 5, 10, 15,
  20, 25 y 30 kg.
- **El peso que cuenta es el mayor** entre el real y el volumen (cm³ ÷ 2857). Una caja de
  20 × 15 × 10 cm paga como 2 kg aunque pese 200 g; una de 19 × 14 × 10, como 1 kg.
- **Hay cuatro tarifas en todo el país.** El origen no cambia los montos: cambia qué tarifa
  le toca a cada destino. Desde tres orígenes distintos salieron las mismas cuatro.
- **Los destinos alejados pagan 15 % más a domicilio**, sin contar el seguro. A sucursal, no.
  Medido en dos códigos postales y en los nueve escalones.
- **Un código postal puede tener dos tarifas.** El 2354, desde CABA, paga la C a sucursal y la B
  con el 15 % a domicilio (medido a 1 y a 5 kg). Desde otro origen, ese mismo código tiene una
  sola. Por eso sucursal y domicilio se guardan por separado.
- **El precio trae IVA y el seguro** sobre un valor declarado de $30.000: 1,21 % = $363.
- **Tienen un error:** 2001 g devuelve el precio de 50 kg; 2005 g, el correcto.

| Hasta 1 kg | Tarifa A | Tarifa B | Tarifa C | Tarifa D |
|---|---|---|---|---|
| A sucursal | $9.242 | $11.387 | $12.492 | $12.526 |
| A domicilio | $12.833 | $14.702 | $16.028 | $16.804 |

**Lo que no alcanza es la provincia.** Con 46 localidades y cajas al azar que no estaban en
la tabla, asignar la tarifa por provincia acertó 43 al centavo. Falló en dos destinos
alejados (cobraría de menos) y en uno que es de otra zona (cobraría de más). **Por código
postal, los 46 quedan explicados.**

### Qué pide Andreani para despachar (leído en su web el 2026-12-12)

- **De quien recibe:** nombre, apellido, **DNI**, teléfono y mail.
- **A sucursal, cuál.** Puede ser una sucursal propia o un **punto HOP**: un comercio adherido que
  recibe y entrega paquetes. Son dos identificadores distintos.
- **La lista de puntos es pública y no pide clave:** su buscador devuelve los cercanos a una
  coordenada, con dirección, horario, distancia y si entregan. **Siempre devuelve algo**, aunque
  esté a más de mil kilómetros. La otra lista que publican (`/v2/sucursales`) no trae los HOP.
- **Hay precio a sucursal aunque no haya una sucursal cerca.** En La Quiaca, la propia más
  cercana que devuelve está a 174 km; un HOP, a menos de 1 km.

## Decisión

### 1. El precio sale siempre de la tabla

La zona de **todos los códigos postales se averigua una sola vez**, antes de abrir la venta.
Durante una compra, el precio no depende de nadie de afuera.

```
código postal de quien compra
  ├─ está en la tabla ──▶ precio a sucursal y a domicilio, al instante
  └─ no está ──────────▶ "revisá el código postal", y el WhatsApp. No se crea el pedido
```

- **Andreani caído no frena una venta** ni cambia lo que se cobra.
- **Nunca se adivina por provincia.** Ahí es donde se cobraba de menos: con la provincia mal
  puesta, unos $2.400 a sucursal en una caja de 2 kg; en un destino alejado, el 15 %.
- **La provincia no se usa para el precio**, sólo para la dirección.

**Cómo se averigua:** el script, ampliado, cotiza cada código **a 5 kg**. Con esa sola consulta
salen la tarifa a sucursal, la tarifa a domicilio y si es alejado: a ese peso ningún precio se
confunde con otro (el par más parecido está a $524). La comparación es **al centavo**: un precio
que no coincide con ninguna tarifa queda en una lista para mirar, sin zona, y ese código no se
vende hasta resolverlo.

- Son unas 4.000 consultas: de a una, unos 40 minutos. **Se reparte en varios días y se puede
  retomar**, porque no se sabe cuánto aguanta Andreani antes de bloquear.
- **Se pregunta en kilos justos y con caja mínima**, para no caer en el error de los 2001 g.
- **A Andreani viajan sólo dos códigos postales y un peso.** Ningún dato de quien compra.

### 2. Qué se guarda

```
envios/andreani             sólo functions
  vigencia                  cuándo se midieron los precios
  tarifas: { [zona]: { [hastaKg]: { sucursal, domicilio } } }      enteros, en centavos
  recargoAlejado            el 15 % a domicilio, sin contar el seguro
  valorDeclarado            con cuánto se cotizó el seguro
  controles: [cp]           uno por zona, uno alejado y, si hay, uno con dos tarifas
envios/andreani/cps/{cp}    sólo functions: zonaSucursal, zonaDomicilio, alejado, medidoEn
envios/andreani/puntos/{cp_localidad}   sólo functions: la última lista de puntos, pedidoEn
config/envios               sólo functions: cpOrigen, cajas, margen, distancia máxima, correos activos
```

- **Ningún cliente lee ni escribe nada de esto.** El origen y las zonas dicen desde dónde se
  despacha, y el repo es público ([ADR 007](007-repo-publico.md)): `cpOrigen` se carga en la
  base y **no se escribe en ningún archivo versionado**.
- **`zonaSucursal` puede faltar:** si Andreani no da precio a sucursal, se ofrece sólo domicilio.
- **Cambiar el origen obliga a rehacer las zonas**: se miden todos los `cps` de nuevo.
- **Cómo se carga:** una function de admin recibe lo que midió el script y lo valida antes de
  guardar. La consola no se usa para escribir precios a mano.

### 3. De los productos a la caja

El correo cobra la caja, no la figura.

- `config/envios.cajas` lista las cajas que de verdad se usan, con **medidas de afuera** (las
  que mide el correo), medidas de adentro y cuánto pesan vacías con el relleno.
- Se elige la más chica donde **entra cada pieza**, alcanza el volumen sumado y **no se pasa del
  tope de piezas** de esa caja, cargado a mano: dos cubos de 12 cm entran de a uno en una caja de
  20 × 15 × 15, y juntos no. Si no entra en ninguna, el envío va **a convenir**.
- Necesita `pesoGramos` y `medidasMm` de cada variante, que ya están en el ADR 011. **Una
  variante sin esos datos no se cotiza**: falla cerrado, no se inventa un peso.

### 4. Elegir dónde se retira

Si quien compra elige "a sucursal", **elige cuál** antes de pagar: nombre, dirección, horario y a
cuántos kilómetros queda. Entran las sucursales y los HOP que entregan paquetes.

```
código postal y localidad ──▶ coordenadas (Georef, el servicio de mapas del Estado)
                          ──▶ puntos cercanos (Andreani) ──▶ se guardan 7 días (propuesta)
```

- **Es lo único que se pregunta en vivo, y no decide ningún precio.**
- **Hay una distancia máxima** (la define Agus). Sin ningún punto adentro, se ofrece sólo
  domicilio: cobrar "a sucursal" a 174 km es vender algo que no sirve.
- **Si Andreani o Georef no contestan:** se usa la última lista guardada, aunque esté vencida. Si
  no hay ninguna, se ofrece domicilio.

### 5. Tres functions: mostrar, elegir y cobrar

| Function | Qué hace |
|---|---|
| `cotizarEnvio` (nueva, con App Check) | Recibe productos y código postal. Devuelve las opciones con su precio. **No consulta afuera** |
| `puntosDeRetiro` (nueva, con App Check) | Recibe código postal y localidad. Devuelve los puntos. Es la **única** que consulta afuera, con un tope de 2 s por consulta. También guarda "no encontré nada", para que repetir un código no vuelva a salir |
| `crearPedido` ([ADR 011](011-productos-stock-y-pedidos.md)) | Vuelve a calcular **con la tabla**, dentro de su transacción, y comprueba que el punto elegido esté en la lista guardada. Nunca consulta afuera: una transacción que espera a un tercero se reintenta y se traba |

- El navegador manda el costo que **vio**, sólo para comparar. Si ya no es el mismo, el pedido
  no se crea y se le muestra el precio nuevo. **Nunca se cobra lo que dice el navegador**
  ([ADR 004](004-contrato-de-cobros.md), regla 4).
- **Primero se mira la clave de idempotencia, después el costo.** Al revés, quien reintenta un
  pedido que ya se creó podría leer "cambió el precio" y comprar dos veces.

### 6. Lo que el pedido guarda para poder despacharlo

Enmienda a la sección 3 del ADR 011:

```
comprador: { nombre, apellido, email, whatsapp, dni? }      dni: sólo si va por Andreani
envio:
  modo                      'sucursal' | 'domicilio' | 'a_convenir'
  correo?                   'andreani' | 'correo_argentino'
  direccion?                a domicilio: calle, numero, piso?, localidad, provincia, cp, referencia?
  puntoRetiro?              a sucursal: { tipo: 'sucursal' | 'hop', id, nombre, direccion, horario }
  costo
  cotizacion: { fuente, version, zona, alejado, caja, escalonKg, valorDeclarado }
  despacho?                 lo carga el admin: { seguimiento, costoReal, fecha }
```

- **El punto se copia entero**, como el nombre y el precio de cada producto: si mañana cierra, el
  pedido sigue diciendo a dónde iba.
- **El DNI es un dato personal.** Se pide sólo cuando el envío va por Andreani, se explica para qué,
  no aparece en el link de seguimiento ni en los registros, y lo lee sólo un admin.
- **`costoReal`** es lo que cobró el correo al despachar. Es la forma de saber si la tabla cobra
  bien: los dos correos vuelven a medir el paquete y cobran la diferencia.

### 7. Un paquete puede volver

Si nadie lo retira o no encuentran a nadie, vuelve al remitente. Enmienda a la sección 4 del
ADR 011, siempre a mano y por un admin:

| De | A | Efecto |
|---|---|---|
| `enviado` | `devuelto` | Se carga el motivo. No toca el stock |
| `devuelto` | `enviado` | Se despacha de nuevo, con otro código de seguimiento |
| `devuelto` | `cancelado` | Cierra la reserva **sin sumar stock**: la figura pudo volver rota. Si está sana, el admin la carga con `ajustarStock` |

Quién paga el segundo envío: abajo, en lo abierto.

### 8. Los precios se actualizan solos, con freno

`actualizarTarifas`, programada **una vez por día**: las cuatro tarifas en los nueve
escalones, 36 consultas, más los códigos de control: uno por zona, uno alejado y, si hay,
uno con dos tarifas. Así se nota también si cambia el 15 % o si un destino pasa a otra zona.

Reemplaza la tabla **entera o nada**, y sólo si: están los 36 precios, ninguno baja al subir
el peso, las ciudades de control coinciden y ningún precio cambió más de un 30 % (propuesta).
Si algo no cierra, **queda la tabla anterior y se avisa**. Con más de 15 días sin actualizar
(propuesta), avisa todos los días. Un aumento verdadero de más del 30 % también queda frenado: un
admin lo mira y lo acepta a mano.

**Las zonas se vuelven a medir** cuando un control no coincide, y si no, cada tres meses
(propuesta).

El script de `scripts/envios/` queda como instrumento: carga la tabla la primera vez y la
controla desde afuera, sin compartir código con la function.

### 9. Correo Argentino

**Ya hay una cotización real** (2026-12-12, en la cuenta de MiCorreo de Agus, sin guardar ni pagar
ningún envío). Se parece a Andreani y **sale bastante menos**:

| Caja de 20 × 15 × 10 cm, 200 g | Correo, PAQ.AR Clásico | Andreani |
|---|---|---|
| A sucursal | $5.668 a $7.798 | $9.242 a $14.539 |
| A domicilio | $8.713 a $11.020 | $13.062 a $16.901 |

- **También son cuatro tarifas, y la zona sale de la provincia.** Su
  [lista para monotributistas y consumidores finales](https://www.correoargentino.com.ar/MiCorreo/public/files/lista-de-precios-CF-MiCorreo.pdf)
  trae el cuadro de provincia de origen contra provincia de destino. Los precios son de febrero de
  2023 y ya no sirven; **el cuadro sí: coincidió en 12 de los 14 códigos postales probados**.
- **Los 2 que no coinciden están en la propia provincia de origen**, y pagan la tarifa 1, más barata
  que la del cuadro. Ahí hay que medir código por código. En el resto del país alcanza con la
  provincia, con una muestra de control por cada una. **No hacen falta las 4.000 consultas.**
- **Los escalones** de esa lista son 0,5, 1, 2, 3, 5, 10, 15, 20, 25 y 30 kg, y cuadran con lo medido.
- **También cobra el mayor entre peso y volumen, pero el volumen pesa menos.** Lo medido cuadra con
  cm³ ÷ 6000 (deducido, no publicado). Por eso la caja de arriba, que en Andreani paga como 2 kg,
  acá cae en el escalón más bajo, **justo en el límite**: 3.000 ÷ 6000 = 0,5 kg.
- **El valor declarado no cambia el precio**, y la página aclara que no es un seguro.
- **De quien recibe pide nombre, mail y celular.** El formulario no pide DNI.
- **Valida que el código postal sea de la provincia**, y rechaza los inventados.

**Lo que lo frena no es el precio, es cómo actualizarlo:** hay que entrar con la cuenta, así que una
function no puede leerlo sola sin guardar esa clave, y eso no se hace. Hasta tener las credenciales
de su API, la tabla se carga a mano. El diseño es el mismo de la sección 1, con la zona averiguada de
antemano.

**Se arranca por el Correo** (Agus, 2026-12-12), que es más barato; Andreani se suma después. Las
secciones anteriores están escritas con los números de Andreani: al aprobar este ADR, la tarea 0
las pasa al Correo.

**Cómo se cotiza desde Firebase, en dos etapas:**

1. **Sin credenciales:** la function calcula con la tabla guardada. La tabla se arma desde una sesión
   de MiCorreo abierta por Agus, no desde Firebase.
2. **Con la API oficial** ([manual](https://www.correoargentino.com.ar/MiCorreo/public/img/pag/apiMiCorreo.pdf),
   de 2022): `/rates` cotiza y `/agencies` lista sucursales. La integración es gratuita y las
   credenciales se piden en su web, en "Integraciones". Lo publicado no exige monotributo: el manual
   prevé cuentas de consumidor final con DNI. Las otorga un ejecutivo comercial, así que falta
   confirmarlo con ellos. Ahí la tabla se actualiza sola, y sigue
   siendo la tabla la que cobra: si la API se cae, se vende igual.

**Enmienda (2026-12-14): hay un manual más nuevo**, del 2026-05-18:
[API MiCorreo](https://www.correoargentino.com.ar/MiCorreo/public/img/pag/Correo%20Argentino%20-%20API%20MiCorreo.pdf).
Leído, sin probar: todavía no hay credenciales.

- **Se pide la API MiCorreo, no la "API Paq.ar 2.0".** La segunda exige un acuerdo comercial, y el
  índice de su manual no trae ningún servicio para cotizar.
- **Las credenciales son un usuario y una clave por ambiente** (prueba y producción), que da el Correo.
  Con ellas se pide un token. Además, cada consulta lleva el `customerId` de la cuenta de MiCorreo.
- **El `customerId` se obtiene con el mail y la contraseña de MiCorreo** (`/users/validate`). Esa
  contraseña no se guarda: se le pide el número al Correo.
- **`/rates` devuelve sucursal y domicilio en una sola consulta**, con plazo mínimo y máximo.
- **El manual se contradice sobre el origen:** pide `postalCodeOrigin`, y aclara que toma la sucursal de
  la cuenta. Se comprueba con la primera cotización, contra la web.
- Sigue previendo cuentas de consumidor final con DNI.

**Descartado: que Firebase entre a MiCorreo con la cuenta de Agus y lea la página.** Habría que guardar
su contraseña, que también da acceso a su saldo y a sus envíos; el sitio usa CAPTCHA y protección
contra robots, que no se saltean; y cada cotización son varias consultas encadenadas.

Sus sucursales también son públicas: el buscador de su web responde sin clave y se puede filtrar
por las que entregan paquetes. Busca por localidad, no por código postal.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Preguntar el precio en vivo en cada compra | Tarda poco (0,55 s), pero deja las ventas atadas a una página ajena que puede cambiar o bloquear sin aviso |
| Preguntar en vivo sólo los códigos nuevos (la primera versión de este ADR) | Sin respuesta, había que adivinar por provincia, y ahí se cobraba de menos. Además, cualquiera podía hacernos consultar afuera probando códigos |
| Sólo la tabla, por provincia | Cobra de menos a domicilio en los destinos alejados |
| Arreglar la sucursal por WhatsApp después de pagar | Quien compra paga sin saber si tiene un punto cerca, y cada venta suma una charla. Agus pidió que estén las sucursales |
| Guardar de antemano los puntos de todo el país | Los HOP son comercios que entran y salen. Se piden cuando alguien los necesita |
| Tarifa fija única para Andreani | Entre la tarifa más barata y la más cara hay más de $3.200 a sucursal |
| Ajustar los precios por inflación | Los aumentos de los correos no siguen al IPC, y los precios reales se pueden leer |
| Un modelo de IA | Agus lo descartó. La tarifa es una tabla: no hay nada que predecir |
| La API de MiCorreo, ya | Las credenciales dependen de ellos, y hay al menos un caso documentado de cortes que dejaron a una tienda sin vender. Cuando lleguen, es otra implementación de la misma interfaz |
| Un agregador (Envia.com, Zipnova) | No se pudo confirmar si aceptan la cuenta, y obligan a despachar por ahí |
| OCA | N6 no la incluye. Su lista es más cara y está renegociando sus deudas |
| Consultar desde el navegador de quien compra | Expone el origen y deja el precio en manos del navegador |

## Costo en el recurso escaso — campo obligatorio

Precios leídos el 2026-12-12 en la documentación de
[Firestore](https://firebase.google.com/docs/firestore/quotas) (sin cargo: 50.000 lecturas y
20.000 escrituras por día) y de [Firebase](https://firebase.google.com/pricing) (2 millones de
invocaciones por mes).

```
carga inicial:        unas 4.000 escrituras, una sola vez (el 20 % de la cuota de un día)
por cotización:       1 invocación + 3 lecturas (config, tabla, código postal) + 1 por producto distinto
por lista de puntos:  1 invocación + 2 lecturas; + 1 escritura si la lista no estaba o venció
crearPedido:          las mismas 3 lecturas + 1 del punto elegido, sumadas a las del ADR 011
actualizarTarifas:    1 invocación + 2 lecturas + 1 escritura por día
```

Con 100 cotizaciones por día de 3 productos, todas pidiendo puntos: unas 800 lecturas, el
**1,6 %** de la cuota diaria. Cuántas ventas va a haber: TODO(dato).

- **El caso malo** es un script que pide puntos de muchas localidades: cada una nueva cuesta hasta
  dos consultas afuera y una escritura. Lo acotan App Check, que la lista quede guardada (también
  la vacía), que sólo se acepten códigos postales de la tabla y un **tope diario de consultas
  afuera**. `maxInstances` solo no alcanza: cada instancia atiende muchos pedidos a la vez.
- **Cloud Scheduler:** una tarea programada más. Su precio sin cargo, TODO(dato): se lee antes
  de la tarea 7.
- **RAM de esta máquina:** cero. Los tests corren en CI, y el script es sólo red: 24 segundos la tabla,
  unos 40 minutos repartidos el barrido.

## Lista de tareas

En serie. La 1 no depende de nada. **De la 2 a la 5 dependen de las tareas 1 a 4 del
[ADR 011](011-productos-stock-y-pedidos.md)** (contratos, emulador, reglas y dominio) y de elegir la ubicación de Firestore. La 6 modifica
`crearPedido`, así que va después de la 5 de aquél.

| # | Entrega | Cómo se verifica | No toca |
|---|---|---|---|
| 0 | Al aprobarse: enmienda al ADR 011 (el pedido, el estado `devuelto`, la interfaz `Cotizador` de la sección 7, que pasa a devolver **las opciones**, y `crearPedido`) y los términos nuevos en el [glosario](../../domain/glossary.md) (punto de retiro, HOP, alejado) | `auditar_arranque.sh` en 0 fallos | Código |
| 1 | El barrido: `scripts/envios/` cotiza todos los códigos, se puede cortar y retomar | Vuelve a medir códigos al azar a otro peso y coinciden al centavo; el 2354 desde CABA da dos tarifas; uno inventado no entra en la tabla; lo que no coincide queda listado | `functions/` |
| 2 | Contratos en `packages/contratos`: `cotizarEnvio`, `puntosDeRetiro` y el envío del pedido | Los jobs de contratos del CI. A sucursal sin punto → inválido; a domicilio sin calle → inválido; por Andreani sin DNI → inválido | Firebase, UI |
| 3 | Dominio puro en `functions/`: elegir caja, peso que cuenta, escalón, precio con dos zonas, recargo de alejado, validar una tabla nueva, filtrar puntos por distancia, las transiciones de `devuelto` | Tests vistos en rojo antes, con precios reales medidos: 2850 cm³ paga 1 kg y 2860 paga 2; el 2354; una pieza que no entra → a convenir; una variante sin peso → rechazo; la tabla con un precio de 50 kg en el escalón de 3 → rechazada; La Quiaca con sólo la sucursal a 174 km → sin retiro; `devuelto` a `cancelado` no suma stock | Red, Firestore |
| 4 | El cliente de puntos (Georef y Andreani): tope de 2 segundos, un solo intento | **Contra un servidor de mentira; el CI nunca le pega a Andreani.** No contesta, contesta tarde, contesta basura, devuelve un punto a mil kilómetros | Dominio |
| 5 | Reglas para `envios/` y `config/envios`, y la function de admin que carga la tabla | En el emulador: un anónimo y una cuenta sin `admins/` no leen, no escriben ni cargan; una tabla incompleta se rechaza entera | `storage.rules` |
| 6 | `cotizarEnvio`, `puntosDeRetiro`, y `crearPedido` con la tabla | En el emulador: código desconocido → no hay pedido; punto que no está en la lista → no hay pedido; Andreani caído → hay precio igual; la misma localidad dos veces → una sola consulta afuera; costo visto distinto → no se crea; **reintento de un pedido ya creado con la tabla cambiada → devuelve el mismo pedido** | UI |
| 7 | `actualizarTarifas` | Una corrida buena reemplaza; una incompleta, una con un salto y una con un control que no coincide **dejan la anterior** y avisan | UI |
| 8 | `revisor-de-riesgo` sobre el lote | Cada hallazgo, con su test | — |
| 9 | Deploy del backend y primera carga, con la UI apagada | Abajo | UI |

La gestión necesita una pantalla con los datos para copiar al despachar, y donde cargar el
seguimiento y el costo real: es otra tarea, en `apps/gestion`.

La pantalla va en el ADR del checkout ([ADR 017](017-carrito.md), tarea 5).

## Cómo se verifica

**Lo que ya se midió (2026-12-12):**

- **Control positivo:** tres precios leídos a mano en la web de Andreani, iguales al centavo a
  los del script.
- **Control negativo:** un código postal inventado devuelve un error, no un precio.
- **La tabla:** en cada corrida se vuelven a cotizar ciudades que no se usaron para armarla.
  Ninguna dio distinto.
- **El modelo:** los 46 casos al azar de arriba. Cubrieron 11 provincias, no las 24.
- **El tiempo:** 40 consultas desde Google Cloud en `us-east4`, la región de la tienda: 0,55 s
  lo típico, 1,17 s la peor, las 40 bien.
- **Los puntos de retiro:** La Quiaca dio un HOP a menos de 1 km y la sucursal propia a 174 km.
  Control negativo: un punto en el mar devolvió Mar del Plata, a más de 1.300 km. Por eso la distancia
  máxima la ponemos nosotros.
- **El 2354,** cotizado desde dos orígenes, con dos códigos de control que dieron lo esperado.

**Lo que no se midió:** desde una function de verdad ni su arranque en frío; el recargo de 15 %
en más de dos códigos postales (lo mide el barrido); cuánto aguanta Andreani antes de bloquear;
cuántos códigos tienen dos tarifas; si **el precio a sucursal vale también para un HOP**; y **un
envío real**, o sea, si lo que cobran al despachar es lo que cotizan.

**En producción, antes de prender la UI:** cotizar cinco códigos postales y compararlos a mano
con la web de Andreani. Control negativo: uno inventado. Y despachar **dos paquetes de prueba, uno a
sucursal y otro a un HOP**: si el HOP sale otro precio, se ofrecen sólo las sucursales propias.

## Abierto — lo decide Agus

| Pregunta | Qué pasa mientras tanto |
|---|---|
| **Qué margen** se suma al precio. Con actualización diaria puede ser cero o redondear para arriba | Sin margen, al peso |
| **Qué cajas** se van a usar, medidas por afuera | Sin cajas cargadas, se estima (enmienda del 2026-12-30) |
| **Cuántas figuras entran en cada caja.** Sumar volúmenes no alcanza: dos piezas pueden entrar por separado y no juntas | Un tope de piezas por caja, cargado a mano; sin ese dato, la caja no se usa |
| **A cuántos kilómetros** como máximo se ofrece un punto de retiro | Sin el dato, sólo domicilio |
| **Si un paquete vuelve, quién paga** el segundo envío | Se arregla por WhatsApp |
| **Si Andreani acepta las figuras:** su lista de prohibidos incluye "frágiles". Hay que preguntarles | No se prende |
| **El seguro** por encima de $30.000: si se declara el valor real (1,21 %) y quién lo paga. **El robo no lo cubre**, según [sus términos](https://a.storyblok.com/f/63950/x/3d56085349/terminos-y-condiciones-masivo.pdf) | Se declaran $30.000, y un paquete perdido se recupera sólo hasta ahí |
| **Si la tabla queda vieja** y no se puede actualizar, hasta cuándo se sigue vendiendo con ella | Se vende y se avisa todos los días |
| **Cuánto tiempo se guarda el DNI** después de entregar | TODO(dato): se decide antes de prender el checkout |
| **"A convenir":** si cobra cero o frena el pedido. Hoy lo usan la gente de la zona y lo que no entra en ninguna caja | Queda abierto en el ADR 011 (sección 7); hasta decidirlo, no se ofrece |
| Si se ofrecen las dos modalidades (sucursal y domicilio) | Las dos |
| Si los plazos se muestran. El cotizador público no los devuelve | No se muestran |
| Si lo que falta imprimir sale en el mismo paquete que lo que hay en stock | Un solo envío, cuando está todo |

## Qué cambió en la corrección (2026-12-12)

La primera versión calculaba bien el precio y no alcanzaba para despachar. Se corrigió:

1. Se elige la sucursal o el punto HOP antes de pagar.
2. El pedido guarda apellido, DNI, dirección y punto de retiro.
3. No hay más plan B por provincia: cobraba de menos.
4. Un código postal puede tener una tarifa a sucursal y otra a domicilio.
5. Hay una distancia máxima para ofrecer un retiro.
6. Existe el estado `devuelto`.
7. Las zonas se averiguan todas de una vez, no durante la compra.

Y tres arreglos técnicos de la misma revisión: la idempotencia se mira antes que el costo, hay una
forma definida de cargar la tabla, y las tareas están en el orden en que se pueden hacer.

## Enmienda (2026-12-30): se hace con Andreani

**Decidió Agus:** el módulo se hace leyendo el cotizador público de Andreani. El Correo queda para
cuando haya credenciales; sería otra clase con la misma interfaz.

### Qué está escrito

| Pieza | Qué hace |
|---|---|
| `actualizarAndreani` (programada, cada hora) | Una vez por día mide los precios. Mientras falte, averigua la zona de otro lote de códigos postales |
| `cotizarEnvio` (con App Check) | Productos y código postal → precio a domicilio, o el motivo por el que no hay |
| `CotizadorAndreani`, en `crearPedido` | La misma cuenta, para cobrar. Reemplaza al cotizador provisorio |
| `functions/src/dominio/andreani.ts` | Caja, escalón, zona, recargo y el freno de una tabla rara, sin red ni base |
| `packages/contratos/src/tarifas.ts` | La forma de `config/envios`, de la tabla y de la llamada |

**Una compra nunca le pregunta nada a Andreani.** Sigue valiendo la sección 1.

### Qué cambió del diseño

- **No hay function de admin para cargar la tabla, ni barrido con script** (tareas 1, 5 y 7). La
  gestión no tiene login: esa carga no la podía abrir nadie. Una sola programada mide, averigua y
  guarda, y retoma sola si se corta.
- **Un precio no prueba que el código exista.** El 9999 recibe la tarifa B. El control negativo de
  arriba ("un código inventado devuelve un error") **es falso para `/prices`**: lo que lo rechaza es
  el buscador, `/locations`. El barrido pregunta ahí primero.
- **Lo que no entra en una caja no pasa solo a "a convenir"**: se rechaza y se lo ofrece. Si pasara
  solo, quedaría un pedido a domicilio con envío en cero.
- **El origen es también una ciudad de control.** Hay una tarifa más barata para los destinos cercanos,
  y con un origen fuera de la lista ninguna ciudad la mostraba: esos destinos quedaban sin precio.
- **Sin cajas cargadas, el paquete se estima** (Agus, 2026-12-30: todavía no hay cajas ni stock).
  Reemplaza a "sin cajas, no se cotiza" de la sección 3. Cada figura suma 2 cm de relleno de cada
  lado, y el paquete, 200 g: son propuestas, se corrigen en `config/envios.embalajeEstimado`. El
  pedido guarda `caja: "estimada"`, para compararlo con lo que cobre Andreani al despachar. Si la caja
  real es más grande, la diferencia la paga Zuco. En cuanto se carga una caja, se usan sólo las cargadas.
- **Un salto de más del 30 % frena la tabla.** Para aceptarlo se sube `saltoMaximoPorcentaje` en
  `config/envios`, y después se vuelve a bajar.
- **`config/envios` lo puede leer un admin**, como el resto de `config/`. La sección 2 decía que nadie.
- **Si Andreani responde 401, 403 o 429, no se le pregunta nada por un día.** De a una consulta por vez.

### Qué falta

- **A sucursal** (sección 4 y tarea 4): hoy se rechaza. Los precios ya se guardan; falta elegir y
  comprobar el punto.
- **El costo que vio quien compra** (sección 5): `crearPedido` cobra el de la tabla, sin avisar si
  cambió desde que se lo mostraron. Va antes de prender el checkout.
- El estado `devuelto` (sección 7) y la pantalla de la tienda.
- **Los términos de uso del sitio de Andreani, sin leer:** si prohíben consultas automáticas, es
  un riesgo que decide Agus. Pueden cortar o cambiar la página cuando quieran.
- La alerta sobre `actualizarAndreani: fallo`: hoy sólo queda en el log.
- `cd.yml` verifica que estén las siete functions de antes; estas dos no las mira.

### Para prenderlo

Agus carga `config/envios`: `correosActivos: ["andreani"]` y `cpOrigen`; `cajas`, cuando haya. **Sin ese
documento, la programada no consulta nada y el envío a domicilio se rechaza**, como hoy. Con el
documento cargado, el primer día se averiguan los códigos postales; los que faltan no se cotizan.

### Costo

```
actualizarAndreani, corrida quieta:   3 lecturas (72 por día)
precios, una vez por día:             unas 60 consultas a Andreani y 1 escritura
averiguar las zonas:                  8.432 códigos, de a 400 por hora: 1 escritura o borrado cada uno,
                                      hasta 9.600 por día (el 48 % de la cuota sin cargo) y se termina;
                                      se repite cada 90 días
cotizarEnvio:                         3 lecturas + 1 por producto distinto
```

RAM de la máquina de Agus: cero.

### Cómo se verificó y qué no

Contra el sitio real, con un script aparte y origen CABA (un ejemplo, no el origen de Zuco):

- **Control positivo:** la tabla armada con una ciudad por zona explicó al centavo 12 de 12 precios de
  otras ciudades en otros pesos, incluido el 2354 (dos tarifas y recargo) en dos pesos. Las 26
  ciudades de control dieron cuatro zonas.
- **Control negativo:** el 9999 no aparece en el buscador; el 0000 devuelve 409.
- **Rareza:** el 1001 (CABA) paga la tarifa B, y el 1003, la A. Es lo que cotiza Andreani, y es lo
  que se va a cobrar.

**En una máquina de la nube** (2026-12-30; el CI de GitHub estaba trabado en cola y Agus habilitó
probar ahí): compila, y con el emulador de Firestore pasan 390 tests, con 0 fallos y 1 salteado (el control
negativo de las reglas, que corrido aparte falla como tiene que fallar). Con dos errores metidos a
propósito en una copia, 5 tests fallan. Y el módulo de verdad, contra Andreani y con la base del
emulador, dio el mismo precio que su sitio en 8 de 8 códigos.

**No se verificó:** la corrida del CI en GitHub (Node 24; acá fue Node 22), el módulo desde una function
desplegada, ni el barrido entero.

**Desplegado a mano el mismo día** desde `c04e522`, con la CLI 15.10 en la máquina de Agus, que
autorizó saltear el CI y compilar ahí por esa vez. Sólo `crearPedido`, `cotizarEnvio` y
`actualizarAndreani`: las reglas, los índices y la tienda no cambiaban. El primer intento falló al
compilar, sin subir nada: a `functions/node_modules` le faltaban dos paquetes de los tests. La CLI
prendió además la API `firebaseextensions.googleapis.com`, que el proyecto no tenía.
Después: nueve functions `ACTIVE` en `us-east4`, las otras seis con su fecha de antes, y las dos
llamables responden 401 sin App Check (una inventada, 404). Sigue sin verificarse una cotización real.

## Segunda enmienda (2026-12-30): prendido, y Andreani bloquea a las functions

**Qué se hizo.** `config/envios` cargado (origen y Andreani; sin cajas ni margen). El carrito llama a
`cotizarEnvio` con App Check, con reCAPTCHA Enterprise sin cartel (clave por dominio). El SDK de
Firebase se baja con la primera cotización.

**La clave web de Firebase está en el código a propósito**: viaja al navegador de cualquiera. GitHub
la marcó como secreto. Se limitó a App Check y a las direcciones de la tienda (control: contra otro
servicio, o sin venir de la tienda, Google la rechaza) y se cerró la alerta. Si la tienda usa otro
servicio de Firebase desde el navegador, hay que sumarlo a la clave.

**Un error que tenían todas las llamadas.** Con App Check válido, `firebase-functions` inicia una app
propia; `getApps().length === 0` la tomaba por la nuestra y la base no se abría. Los tests no lo veían
porque llaman al núcleo. Vive en un solo lugar: `functions/src/funciones/comun/base.ts`.

### Por qué no se actualiza solo

`actualizarAndreani` recibió HTTP 500 en todas sus corridas. La página dice "The URL you requested has
been blocked": es el cortafuegos de Andreani, y tapa todo su sitio, no sólo el cotizador.

| Desde dónde | Resultado |
|---|---|
| La function, y un trabajo de Cloud Run en `us-east4` | Bloqueado, siempre |
| Cloud Build, también en `us-east4` | Anda |
| La máquina de Agus | Anda (20 de 20) |

No es por el pedido (es idéntico) ni por ser Google: es la red que comparten las functions de todo el
mundo. **El módulo lo tomaba por una caída** (sólo reconoce 401, 403 y 429) y sigue preguntando una vez
por hora. Ahora reconoce la página del cortafuegos: para, y no pregunta más por un día.

### Se actualiza a pedido, en Cloud Build (Agus, 2026-12-30: "liviano y onDemand")

`bash scripts/envios/actualizar_andreani.sh` sube `functions/` y corre `src/envios/cli.ts` con el mismo
núcleo de antes. Mide los precios (49 s, la primera vez) y, si faltan códigos postales, sigue hasta
terminarlos; si se corta, la próxima retoma. La máquina de Agus no trabaja y se puede apagar.

**La function `actualizarAndreani` se saca.** Su reloj quedó en pausa el 2026-12-30; la function se borra
sola en el próximo deploy del backend, que va con `--force`.

| Descartado | Por qué |
|---|---|
| Que cotice el navegador de quien compra | Andreani no deja que otro sitio lea sus respuestas (CORS). Probado en `zuko3d.com.ar`, con un control que sí anduvo |
| Una tarea diaria, en la nube o en la máquina de Agus | Agus la quiere a pedido |
| Sumar un porcentaje por inflación y avisar si la tabla envejece | Agus: es para empezar, y espera tener antes un medio en blanco |

**Reemplazado el mismo día por la tercera enmienda:** "a pedido" era del cliente, no de Agus. El comando
queda para forzarla a mano.

**Si Andreani bloquea también esta red, no se busca otra:** se pide su API.

**Costo:** Cloud Build da 2.500 minutos por mes sin cargo por cuenta de facturación (e2-standard-2; después,
USD 0,006 el minuto; leído el 2026-12-30), y los comparte con lo que compile la tienda. Medir los
precios gasta un par; averiguar todos los códigos, unas horas, una vez cada tres meses. En
Firestore, lo mismo que antes. RAM de la máquina de Agus: cero.

**No se verificó:** `crearPedido` con envío, desde la tienda.

## Tercera enmienda (2026-12-30): se cotiza en vivo, y se elige dónde retirar

**Aprobado por Agus** ("armá las dos"). Reemplaza "una compra nunca le pregunta nada a Andreani" sólo para
mostrar: cobrar sigue saliendo de la tabla.

### Cada cotización le pregunta a Andreani

```
cotiza ──▶ Cloud Build: ¿existe el código? + un precio por destino ──▶ lo ve, en unos 10 s
      ├──▶ si no contesta en 25 s, o nos bloquea: el precio de la tabla
      └──▶ ¿la tabla tiene más de 24 h, y nadie la lanzó hoy? ──▶ se actualiza por detrás
```

- **A Agus no le molestan 15 segundos** ("es lo que vi que suele demorar"), y eso cambió el diseño: la
  primera versión mostraba la tabla. Medido: 7,5 s, y 10 s con tres a la vez, con una imagen que las
  máquinas ya tienen (`funciones/comun/en-vivo.ts`). El carrito avisa que está preguntando.
- **Vale para cualquier código postal**, también los que la tabla no averiguó.
- **La tabla queda para cobrar y de respaldo.** Por eso se sigue actualizando, una vez por día como mucho
  (`envios/disparo`), con el mismo paquete con que se desplegó `cotizarEnvio` (`funciones/comun/disparo.ts`).
- **Si nos bloquean, por un día no se pregunta**, ni en vivo ni para la tabla. Una caída no cuenta como bloqueo.
- ⚠️ **Lo que se cobra puede no ser lo que se vio** si Andreani aumentó ese día. Antes del checkout,
  `crearPedido` tiene que cobrar lo mostrado, o avisar.
- **Costo:** cada cotización gasta unos 10 s de los 2.500 minutos gratis por mes: unas 15.000. Después,
  USD 0,001 cada una. App Check es lo que frena a un programa que cotice sin parar.

### Dónde se retira

Cambia la sección 4: **sin Georef, y la lista de sucursales no se pide en vivo.** Una sola consulta a la lista pública de Andreani
trae todas las sucursales, con los códigos que atiende cada una. Se baja con cada actualización.

- Un código se ubica por la sucursal que lo atiende, y se ofrecen **las 4 más cercanas a menos de 25 km**
  (propuestas; las define Agus). Sin ninguna, sólo a domicilio.
- **Cada sucursal tiene su precio**, el de su propio código postal: dos sucursales que se le ofrecen a la
  misma persona pueden costar distinto (medido en el sitio de Andreani).
- **El pedido guarda la sucursal de la lista.** Del navegador se usa sólo el id; una inventada se rechaza.
- **Sólo sucursales propias.** Los HOP quedan afuera hasta saber si cobran lo mismo. **Reemplazado por la
  cuarta enmienda.**
- Lo elegido en el carrito todavía no viaja: lo va a usar el checkout.

**Costo en Firestore:** cotizar pasa de 4 lecturas a unas 10. La lista es 1 escritura por actualización, y ocupa 1 documento.

## Cuarta enmienda (2026-12-30): entran los comercios adheridos (HOP)

**Pedido por Agus**, que probó con su código postal: le ofrecía ir hasta otra ciudad, con tres comercios
adheridos en su pueblo.

- **Se piden en vivo, en la misma consulta**, junto con las sucursales propias: los 6 más cercanos a menos de
  25 km (propuestas; las define Agus). Medido: 12 s, con cinco consultas a la vez.
- **El cliente se ubica por su localidad**, en Georef. Un código abarca varios parajes: se toma el del medio de
  los que el mapa conoce con ese mismo nombre. En CABA, que Georef llama distinto, vale la sucursal que lo atiende.
- **Si Andreani dice que cerca no hay ninguno, no se ofrece retiro.** Antes se ofrecía la sucursal que
  atiende el código, que en un pueblo puede quedar a unos 200 km. Lo guardado es sólo para cuando no contesta.
- **El precio de un HOP es el "a sucursal" de su código postal**, que sale de su localidad: la lista no lo trae.
  ⚠️ **No está comprobado que sea el que cobran.** Andreani da precio "a sucursal" en códigos donde sólo hay HOP,
  y eso lo sugiere. Se confirma con el primer despacho a uno, antes del checkout.
- **El pedido reconoce un HOP sólo si se le ofreció a alguien en la última semana** (`envios/hop/puntos/{id}`):
  entran y salen, así que no se guarda la lista del país. Del navegador se usa sólo el id.
- El programa que corre en Cloud Build es Python (`funciones/comun/consulta-en-vivo.ts`): es lo que trae una
  imagen que esas máquinas ya tienen. Los datos le llegan aparte, nunca adentro del código.
- **La dirección para el envío a casa se pide al comprar**, y el carrito lo dice: el precio sale del código postal.

**Costo:** hasta 6 escrituras más por cotización, contra 20.000 por día sin cargo. Los minutos de Cloud
Build alcanzan para unas 12.000 cotizaciones por mes.
