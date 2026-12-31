# Zuco — estado actual

> **Este archivo es un dashboard, no un log.** Tope: **5 entradas**. La sexta se
> mueve a [`changelog/_log.md`](changelog/_log.md). Un dashboard que no entra en
> una pantalla dejó de ser un dashboard, y éste se lee en cada sesión.
>
> **Documenta la INTENCIÓN.** Lo que el código hace de verdad se calcula (en
> `_verdad.md`, que entra con CI). Ningún número que se pueda calcular se
> escribe acá.

---

## Dónde está el proyecto

**2026-12-09 · Hay esqueleto, sin compilar y sin desplegar.** Están `apps/tienda`
(Next.js), `apps/gestion` (Flutter web), `functions/` y los archivos de Firebase
de la raíz ([ADR 008](architecture/decisions/008-esqueleto.md)). **Nada se
compila, se testea ni se lintea en esta máquina** (decisión de Agus): todo eso
vive en CI, que el 2026-12-09 compiló y testeó las tres apps con los cuatro
jobs en `success` (corrida `48403584129`, después de migrar la gestión a
`material_ui`; [ADR 008](architecture/decisions/008-esqueleto.md)). **Desde el
2026-12-11 hay proyecto de Firebase (`zuko-3d`, Blaze) y la tienda está
publicada** en `https://tienda--zuko-3d.us-east4.hosted.app` (App Hosting,
[ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md), enmienda);
las reglas, las functions y la gestión todavía no se desplegaron. **`/tienda`
es la tienda de estantes con catálogo simulado, desplegada el 2026-12-11**
([ADR 016](architecture/decisions/016-tienda-estantes.md)). Desde el 2026-12-09, la
tienda también tiene los assets de marca (logo, Zúko, patrones, favicons), con el
build en verde en CI (corrida `48440344919`) y sin mirar renderizada la página de
Next ([ADR 010](architecture/decisions/010-assets-de-marca.md)).

Zuco (o Zuco 3D) es una tienda propia de figuras impresas en 3D, con diseño a
pedido. Las decisiones que tomó Agus están en los ADR de
[`architecture/decisions/`](architecture/decisions/001-forma-del-monorepo.md)
(del 001 en adelante); el lenguaje del negocio, en
el [glosario](domain/glossary.md); los carriles de trabajo, en
[workflows](workflows.md). El contexto de negocio está en `docs/privado/` (no
versionado): **sólo su parte 1 es un hecho**, y lo que falta se escribe
`TODO(dato)`.

## Pendientes con disparador

### Del proyecto

| Desde | Qué falta | Se destraba cuando |
|---|---|---|
| 2026-12-09 | **Lo aplica Agus** (el sistema no deja que una sesión edite `.claude/`): la skill `post-task-doc` todavía dice "lo pesado se mide antes de correrlo acá", y desde el [ADR 008](architecture/decisions/008-esqueleto.md) no se corre. (Los `deny`, "Esta máquina" de `CLAUDE.md` y `apps/tienda/CLAUDE.md` con `@AGENTS.md` los aplicó Agus el 2026-12-09. En vivo, `npm run build` y `cd … && timeout 5 npx tsc` quedaron rechazados, y `npm --version` anduvo. Sin verificar que una sesión que trabaje en `apps/tienda` cargue el `@AGENTS.md`) | Agus edita la skill |
| 2026-12-09 | **Propuesta: freno al hilo que escribe solo** ([ADR 009](architecture/decisions/009-freno-al-hilo-que-escribe-solo.md)): hook `orquestador` (bloquea el tercer archivo de código del hilo principal), skill `contrato` (el molde del prompt de subagente, con "una sola espera" y "no compilar") y una línea en `CLAUDE.md`. Sale de la sesión del esqueleto, donde el hilo escribió 8 archivos solo | Agus aprueba; lo implementa una sesión que pueda editar `.claude/` |
| 2026-12-09 | Actualizar el Flutter local (3.41.4) a 3.47 o más: hasta entonces el editor marca errores en `apps/gestion`, porque no puede resolver `material_ui`. No afecta a nada que corra acá | Agus decide bajar el SDK nuevo (es una descarga grande) |
| 2026-12-12 | **Lo que el CD todavía no publica** ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md), "Lo que no entra"): la gestión. Reglas, índices y functions entraron al CD el 2026-12-16, en el job de producción, antes que la tienda (enmienda del ADR 019) | la gestión tiene su primera función y su login |
| 2026-12-12 | **Separar los datos de prueba de los reales.** `tienda-prueba` y `tienda` viven en el mismo proyecto de Firebase: hoy no importa, la tienda no lee ni escribe datos ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md)). Con el backend escrito, el disparador se adelanta (fila "Antes del primer deploy del backend") | **antes** de la primera lectura o escritura de Firestore de la tienda, o del primer deploy del backend |
| 2026-12-09 | `apps/tienda/next.config.ts` trae `cacheComponents: true` y `partialPrefetching: true`: los activa `create-next-app` 16.5.1 con `--yes`. Nadie los eligió, y cómo cachea la tienda se decide con el número de cuota ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | la tienda escribe su primera lectura de Firestore |
| 2026-12-09 | **Las tareas 1 a 8 del [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md)** (contratos, emulador en CI, reglas, dominio y las siete functions): **escritas el 2026-12-15, sin que nada haya corrido** ni en CI (enmienda del ADR). Falta verlas en verde, y después el deploy (filas de abajo) | el CI del branch `backend-de-pedidos` en verde (fila de abajo) |
| 2026-12-09 | Lo que el [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md) dejó abierto: minutos de pre-reserva y plazo de un pedido de Mercado Pago (hasta entonces Mercado Pago queda rechazado), descuentos y cupones (qué medio, cuánto, porcentaje o monto) — TODO(dato). La devolución quedó **a mano** y el arrepentimiento, con el plazo de la ley (reglas del 2026-12-15; el número de días, sin verificar) | Agus lo decide; ninguno frena el backend |
| 2026-12-15 | **Ver el CI del branch `backend-de-pedidos`** (nada del backend corrió todavía): los tests bajo el emulador en verde leyendo el log (con la resta contra la corrida anterior), el control negativo del job `functions` en rojo donde tiene que estar, el job `functions-aislado` y `sincronizar_contratos.sh --verificar`. Y que los hallazgos de la revisión de riesgo estén de verdad cerrados | Agus autoriza el push |
| 2026-12-15 | ⚠️ **Antes del primer deploy del backend:** (a) **cargar `config/tienda` completa** (plazos por medio de pago, `arrepentimientoDias`, `preventa`, descuentos): sin ella `crearPedido` rechaza todo, a propósito; (b) **crear el primer `admins/{uid}` a mano**; (c) el **proyecto de Firebase de prueba aparte** (si no, un pedido de prueba baja stock real): Agus decidió el 2026-12-16 desplegar por ahora en `zuko-3d` solo y separarlo **antes del checkout**; (d) la ubicación de Firestore: **`us-east4`** (Agus, 2026-12-16). (a) y (b) no frenan el deploy: sin UI nadie llama a las functions | (a) y (b) antes del primer pedido; (c) antes del checkout |
| 2026-12-17 | **Confirmar las tres de "Abierto" del [ADR 022](architecture/decisions/022-la-tienda-lee-el-catalogo.md)**, ya implementadas con la propuesta: se refresca cada 4 minutos, una figura sin stock que no es limitada dice "Se imprime a pedido", y los drops son cards comunes hasta que haya preventa con fecha | Agus lo mira en el canal de prueba |
| 2026-12-15 | **Alerta de Cloud Monitoring sobre `vencerPedidos`** (tarea 6.4, parcial): hoy sólo escribe el log `vencerPedidos: fallo`. Filtro propuesto: `resource.type="cloud_run_revision" AND resource.labels.service_name="vencerpedidos" AND (jsonPayload.message="vencerPedidos: fallo" OR severity>=ERROR)`. **El nombre del servicio, `vencerpedidos`, se verificó el 2026-12-17** (`gcloud run services list`, después del primer deploy) | Agus aprueba crear la alerta |
| 2026-12-15 | La gestión no puede leer `pedidos/{id}/transiciones` (cae en la regla cerrada): hace falta una regla de lectura para admins | arranca la gestión de pedidos |
| 2026-12-15 | **Menores aceptados del backend** (enmienda del ADR 011, "Abierto"): un cupón de 100 % o mayor que el subtotal deja el total en 0; `devuelto → cancelado → pago_tardio` con cupón cobra un segundo uso (queda en `requiereRevision`); la lista pública de productos incluye los apagados | alguien compra con cupón, o se arma el catálogo real |
| 2026-12-15 | **Agus valida las decisiones de la implementación** de `backend-de-pedidos` (tabla "Abierto" de la enmienda del ADR 011): orden de descuentos, envío sólo "a convenir", total del navegador rechazado, idempotencia de 24 h, `Z-0001`, arrepentimiento, variante apagada, App Check de la gestión | Agus lee la tabla |
| 2026-12-11 | **Un tope de gasto**, ahora que el proyecto está en Blaze: una alerta de presupuesto en la cuenta de facturación (la crea Agus; se propuso USD 5) y, para la tienda, `maxInstances` en un `apphosting.yaml` (hoy no hay: vale el máximo por defecto). Costos de App Hosting en el [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md) | Agus crea la alerta y decide el máximo de instancias |
| 2026-12-11 | **Versión.** La skill `commit` pide semver desde el primer deploy a una URL pública (ya pasó), y que dónde vive el número (el `package.json` de cada app, un tag o los dos) se decida con su ADR. Hasta entonces no se toca ningún `version` | Agus decide dónde vive el número |
| 2026-12-17 | **El verificador del backend en el CD estaba roto** (buscaba la región en un nombre que `gcloud` da sin región): arreglado en `cd.yml` y probado acá contra lo publicado, con dos controles negativos. Falta verlo pasar en GitHub; hasta entonces, cada corrida de producción con backend frena ahí y **no republica la tienda** | Agus autoriza el push y aprueba la próxima corrida de producción |
| 2026-12-11 | Al entrar directo a `/tienda` en producción (la base vieja), la pantalla queda naranja sola unos 2 s antes de mostrar el contenido (visto una vez, en el navegador integrado). Puede ser la entrada animada o el arranque en frío del servidor. La `/tienda` nueva no se miró en producción | Agus lo mira en su teléfono, ya con la `/tienda` nueva desplegada; si molesta, se mide |
| 2026-12-11 | **SonarQube Cloud** ([ADR 014](architecture/decisions/014-sonarqube-cloud-en-ci.md), "Abierto"): que la regla de calidad frene el CI (hoy avisa; para frenar tiene que volver a `ci.yml`, [ADR 020](architecture/decisions/020-lo-barato-primero-en-el-ci.md)), la cobertura (líneas comentadas en `sonar-project.properties`) y la fecha en que vence `SONAR_TOKEN` — TODO(dato): cuando vence, el job `sonar` falla (ya no frena el CI ni los deploys) | Agus ve el primer resultado (la gate); el primer test con cobertura; Agus dice la fecha |
| 2026-12-09 | Que los minutos de CI no escasean en un repo público — a verificar ([ADR 007](architecture/decisions/007-repo-publico.md)). El repo ya existe | la primera corrida del CI: se mira su uso de minutos |
| 2026-12-09 | Del kit de marca (llegó, [ADR 010](architecture/decisions/010-assets-de-marca.md)) siguen faltando dos decisiones: elegir entre las versiones artísticas del logo, y el color de impresión de la figura | Agus las decide |
| 2026-12-09 | **Zúko asomado está roto** (a una patita le falta el color): se exporta como `asomadoRoto` y la regla de guardia `asomado-roto` frena usarlo en `app/` y `components/`. Rehacerlo a partir de la imagen original (la padre), no retocando el PNG | Agus pasa el asomado rehecho: se reemplaza el PNG, se renombra a `asomado` y se borra la regla de `scripts/hooks/guardia.reglas.sh` |
| 2026-12-09 | Fotos reales de producto en lugar de las 16 vistas y la captura 3D provisorias (fondo `#FFF7EE`, fuera de la paleta). TODO(dato): no hay fotos | Llega la impresora (al 2026-12-15 todavía no la tienen), se imprimen y se fotografían las figuras, y Agus pasa las fotos |
| 2026-12-14 | **En la caja de la serie de `/tienda` conviven dos castores**: "saluda" es el nuevo; "contento", "se ríe" y "sentado", los viejos ([ADR 010](architecture/decisions/010-assets-de-marca.md), enmienda) | Agus decide modelar esas poses, o hay catálogo real |
| 2026-12-10 | **Dónde va el juguete** (ex F4, en `components/juguete/`, visible sólo en `next dev` en `/exploracion/juguete`): base de un futuro footer. Propuestas: al pie de `/tienda` (cierra llevando a comprar), al final de la home cuando tenga más secciones, o en la página 404. Al ubicarlo se borra `app/exploracion/juguete` y, con él, `app/exploracion/` entera: desde el 2026-12-11 el laboratorio de la tienda ya no existe ([ADR 016](architecture/decisions/016-tienda-estantes.md)) y ahí quedan el juguete y el taller experimental (abajo) | Agus elige el lugar |
| 2026-12-10 | **Refinar el contenido inventado del recorrido** de `/a-pedido` ([ADR 012](architecture/decisions/012-recorrido-del-taller.md), "Abierto"): ejemplos de impresos, sitios y licencias de archivos, boceto, precio y aprobación antes de imprimir, materiales, tamaño, colores, plazos, canal de respuesta y envío de encargos. Todo marcado `TODO(dato): inventado`; `grep -rn "TODO(dato): inventado" apps/tienda/components` lo lista | Agus lo revisa en la página |
| 2026-12-10 | Decisiones de marca del recorrido (ADR 012, "Abierto"): cuántos recursos del castor van en la llegada y en el cierre, si la huella va en los botones de navegar, la pose de Zúko escondido bajo la hoja, y si en el celular se muestran la hoja vieja y las migas (hoy no: esos dos juegos no existen ahí) | Agus lo decide mirándolo |
| 2026-12-11 | Lo abierto del [ADR 013](architecture/decisions/013-recorrido-adaptativo.md): la llegada del celular y la tablet parada sin "La tienda" (sólo queda en el cierre), y el largo del recorrido vertical (10,65 pantallas; se acorta en `components/recorrido/tomas.ts`) | Agus lo recorre en su teléfono |
| 2026-12-11 | **El gesto en dos ejes y los imanes de `/a-pedido`, sin probar con un dedo** ([ADR 012](architecture/decisions/012-recorrido-del-taller.md), enmienda): falta sentir en un teléfono real la inercia, la fuerza de los imanes (`iman` en `components/recorrido/tomas.ts`: radio 25 %, 0,6 s) y si se fue lo trabado; en iPhone, si el gesto de volver desde el borde molesta. TODO(dato): en qué celulares se trababa | se publica y Agus lo recorre en su teléfono |
| 2026-12-11 | Celular girado (844 × 390): entra todo salvo el final de la lista de materiales de "Aclaraciones", que se corta. Arreglarlo del todo pide composiciones propias para pantallas acostadas y bajas | Agus decide si vale la pena (pocos visitantes giran el teléfono) |
| 2026-12-10 | **Lo aplica Agus** (una sesión no edita `.claude/`): escribir en `.claude/skills/zuco-excepciones.md` las cuatro excepciones del [ADR 012](architecture/decisions/012-recorrido-del-taller.md): ScrollTrigger con pin + scrub; los rastros de uso (migas, filamento, soporte) aunque la lista negra diga "virutas"; los cortes, el grafito y la cuadrícula detrás de las figuras; las sombras teal oscuro sobre la mesa | Agus edita las excepciones |
| 2026-12-10 | **El formulario de pedido.** En `/a-pedido`, "Pedir un diseño" (en la hoja de la llegada y en el cierre del recorrido) no navega (`TODO(ruta)` en `components/taller/HojaBoceto.tsx` y `components/recorrido/estaciones/PediTuDiseno.tsx`). Es carril A: alguien va a poder mandar un encargo | arranca la tarea del formulario |
| 2026-12-11 | **Las fotos de Wikimedia Commons están publicadas** en `/tienda` (desplegada a pedido de Agus el 2026-12-11; [ADR 016](architecture/decisions/016-tienda-estantes.md), "Abierto"). Son de terceros, con licencias sin revisar (Commons pide atribución en muchas), y Agus las había pedido para pruebas internas. O se quedan hasta las fotos reales, o se revisan sus licencias, o mientras tanto se usan sólo los renders de Zúko | Agus decide |
| 2026-12-12 | **La `Content-Security-Policy` de la tienda** (carril B). Las cabeceras simples ya están en `apps/tienda/next.config.ts` ([ADR 018](architecture/decisions/018-dependabot-y-zap.md), enmienda). Ésta va aparte: mal puesta, bloquea los scripts de Next y las fotos de Commons | hay fotos reales propias (las de Commons salen de otro sitio) o arranca el checkout |
| 2026-12-12 | `apps/gestion/pubspec.lock` no está en el repo: sin él, Dependabot no mira las dependencias de la gestión ([ADR 018](architecture/decisions/018-dependabot-y-zap.md)) | se actualiza el Flutter local (fila de arriba) o el CI lo genera |
| 2026-12-11 | `scripts/revisar_sonar.py` (línea 165): SonarQube marca en ATENDER (`pythonsecurity:S6350`) que la revisión que devuelve la API de Sonar se le pasa a `git` sin validar: si empezara con `--`, git la tomaría como opción. Arreglo chico: aceptar sólo un hash hexadecimal antes de llamar a `git`. Carril E | una sesión de mantenimiento lo toma |
| 2026-12-11 | **Decisiones de marca abiertas de `/tienda`** (ADR 016, "Abierto"): (a) la caja cerrada como panel protagonista contra la "card de caja sorpresa" de la lista negra; (b) texto blanco cálido sobre teal oscuro en la franja de series (la regla dice todo el texto en tinta); (c) **el decantado**: "Ver la tienda" cubre la pantalla de naranja y la llegada de `/tienda` es amarilla | Agus recorre `/tienda` en su teléfono y decide |
| 2026-12-11 | **Lo aplica Agus** (una sesión no edita `.claude/`): escribir en `.claude/skills/zuco-excepciones.md` que la card de la secreta va mordida (la lista negra dice "card con mordida" y "mordida sólo en el botón de agregar") y que las cards se dan vuelta también en la compu ([ADR 016](architecture/decisions/016-tienda-estantes.md), enmienda) | Agus edita las excepciones |
| 2026-12-11 | **Elegir entre las tres propuestas del taller experimental** (la caja de práctica, el calibre, la mezcladora: [ADR 016](architecture/decisions/016-tienda-estantes.md), enmienda). La elegida se muda a `/tienda`; el resto se borra con `app/exploracion/taller-experimental` y `components/experimentos/` | Agus las prueba en `next dev` |
| 2026-12-12 | **El carrito no vende** ([ADR 017](architecture/decisions/017-carrito.md), tareas 4 y 5): falta el stock real y el paso de datos, envío y pago. Hasta entonces el panel dice "Todavía no se puede comprar" (`components/carrito/panel/Pie.tsx`, `TODO(ruta)`) | hay catálogo real en Firestore y arranca la tarea del checkout |
| 2026-12-30 | **Cobrar lo que se mostró** ([ADR 021](architecture/decisions/021-cotizador-de-envio.md), tercera enmienda): el carrito cotiza en vivo y `crearPedido` cobra con la tabla del día; si Andreani aumentó en el medio, no coinciden | antes de prender el checkout |
| 2026-12-30 | **Comprobar que un comercio adherido (HOP) cobre lo mismo que una sucursal** ([ADR 021](architecture/decisions/021-cotizador-de-envio.md), cuarta enmienda): se ofrecen con ese precio, sin confirmar | el primer despacho a uno, antes de prender el checkout |
| 2026-12-30 | **Confirmar con Agus** cuántos puntos de retiro se ofrecen (6) y hasta qué distancia (25 km) | Agus lo mira en el carrito |
| 2026-12-30 | **Peso y medidas reales de cada figura** (salen del slicer). Los cargados son inventados. Siguen abiertos el margen, el tope de distancia a un punto de retiro y quién paga si un paquete vuelve | antes de prender el checkout |
| 2026-12-30 | **Lo que le falta al envío** ([ADR 021](architecture/decisions/021-cotizador-de-envio.md), "Qué falta"): avisar si el costo cambió desde que se mostró, la alerta de `actualizarAndreani: fallo` (ahora en el log de Cloud Build), y sumar `cotizarEnvio` a la lista que verifica `cd.yml` | antes de prender el checkout |
| 2026-12-12 | **Preguntarle a Andreani** si acepta las figuras (su lista de prohibidos incluye "frágiles") y quién paga la vuelta de un paquete no retirado (ADR 021, "Abierto") | Agus les consulta, antes de prender el envío |
| 2026-12-12 | **Credenciales de la API del Correo Argentino** (ADR 021, sección 9). Ya no frena el envío: se arranca por Andreani (Agus, 2026-12-30). Falta también medir las zonas dentro de la provincia de origen | Agus envía el [formulario de contacto](https://www.correoargentino.com.ar/MiCorreo/public/contact) pidiendo la **API MiCorreo** (no la Paq.ar) y le contestan |
| 2026-12-14 | **El dominio `zuko3d.com.ar` está conectado a App Hosting (`tienda`) y responde con certificado válido (2026-12-14).** El DNS se administra en Cloudflare, con los registros que pide Firebase (`A`, `TXT`, `CNAME`) en **DNS only**: con el proxy prendido, Firebase no ve su propia IP, y Cloudflare lo trae prendido por defecto en cada registro `A` nuevo. **`www` entró el mismo día** (`A` y `TXT`): Firebase lo redirige (302) al dominio sin `www`, medido con `curl`; el panel todavía decía "Requiere configuración". **Anda de a ratos, y no es la tienda:** `c.dns.ar`, uno de los cinco servidores de `.com.ar`, tiene la zona vieja (serial `2026121412` contra `2026121417` de los otros cuatro, 20:37 UTC) y contesta que el dominio no existe | `nslookup -type=NS zuko3d.com.ar c.dns.ar` devuelve los servidores de Cloudflare, y `www` figura "Conectado" en Firebase |
| 2026-12-11 | **El catálogo real reemplaza el simulado.** Se borra `apps/tienda/lib/catalogo-simulado.ts` (todo inventado: `TODO(dato)`), con las fotos de Commons que carga por URL (ninguna está en el repo). Si las fotos reales entran al repo, rehacer la cuenta de descarga del ADR 016 | hay catálogo real en Firestore ([ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md)) y fotos reales |
| 2026-12-10 | Las dos polaroids de la vitrina de la home promocionan productos y siguen siendo provisorias (TODO(dato)): que promocionen productos de `/tienda` que existan | hay catálogo real y Agus elige qué promocionar |
| 2026-12-10 | A revisar en el hero: en celulares de menos de ~600 px de alto Zúko roza "Ver la tienda" (ya pasaba antes); el boceto de una perra en la hoja del taller es un ejemplo, no un dato. Lo mismo para el recorrido de `/a-pedido` (también el vertical del ADR 013, 2026-12-11): medido en celular y tablet emulados, falta un teléfono y una tablet de verdad, y Safari | Agus lo mira en su teléfono |
| 2026-12-09 | Mirar la página de Next con la marca renderizada (logo, Zúko sentado animado, favicons). **A medias (2026-12-10):** la portada `/` se miró en `next dev`, en un contenedor de la nube, con Chromium: se ven el logo y Zúko sentado. El mismo día, la home con el hero nuevo se miró en `next dev` en la máquina de Agus (navegador integrado). Faltan los favicons y Safari | se resuelve el pendiente de dónde se mira renderizado (fila de `playwright-cli`, abajo) o Agus la abre en su máquina |

### Piezas del sistema de IA que todavía no entraron

| Desde | Pieza | Entra cuando |
|---|---|---|
| 2026-12-09 | `revisor-de-riesgo` + Workflow D ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de checkout o de confirmación de transferencias |
| 2026-12-09 | `auditor-produccion` ([workflows](workflows.md)). `verificar_release.sh` y el orden de deploy entraron el 2026-12-12 con el CD ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md)): falta decidir si el agente suma algo sobre el script | el script deja pasar algo roto, o el primer cobro sale a producción |
| 2026-12-09 | `presupuesto`. **El disparador se cumplió el 2026-12-11** (Blaze); el número de App Hosting ya está en el [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md), falta el de Firestore | la tienda escribe su primera lectura de Firestore |
| 2026-12-09 | `_verdad.md` generado. (El CI entró el 2026-12-09, sin desplegar: `probar_hooks.sh --estricto` ya está en su job `hooks`) | el primer CI corre con sus cuatro jobs en `success` (ver pendiente arriba), y se decide cómo se genera `_verdad.md` |
| 2026-12-09 | `revisor-acoplamiento` | arranca la segunda feature |
| 2026-12-09 | Regla de guardia `dominio-puro` | existen `packages/` o `lib/dominio` |
| 2026-12-09 | Regla de guardia `colores-de-tokens`. Su disparador (hay `globals.css` con tokens) **ya se cumplió**, pero choca con los hex de la receta "veta" que [`zuco-excepciones.md`](../../.claude/skills/zuco-excepciones.md) permite: es una decisión de diseño de la regla | Agus decide si la regla exime los hex de la veta o si esos colores pasan a tokens |
| 2026-12-09 | El escritor de `apps/gestion`. (Las reglas de guardia de Flutter, `ui-sin-datos-gestion` y `ui-chica`, entraron el 2026-12-09) | arranca la primera funcionalidad de la gestión |
| 2026-12-09 | `.mcp.json` de Firebase, con su plan B en CLI al lado | el MCP conecta (el 2026-12-09 dio timeout) |
| 2026-12-09 | Skills de Firebase (`npx skills add firebase/agent-skills --agent=claude-code`, sólo `firebase-firestore-standard`, `firestore-security-rules-auditor`, `firebase-app-hosting-basics`, `firebase-local-env-setup`, `firebase-hosting-basics`), con lockfile y sin commitearlas. El disparador (existe el esqueleto) **ya se cumplió**; falta instalarlas | Agus aprueba instalarlas: baja paquetes de terceros |
| 2026-12-09 | `playwright-cli` con su skill, para anchos y `prefers-reduced-motion` (el navegador integrado no emula reduced-motion). **Ya no se corre acá** (la máquina no da, [ADR 008](architecture/decisions/008-esqueleto.md)) | Agus decide dónde se mira renderizado: su máquina, o capturas como artifact del CI |
| 2026-12-09 | `next-dev-loop`, `next-performance`, Chrome DevTools MCP (con `--no-usage-statistics --no-performance-crux`). **Ya no se corre acá**: `next build` va en CI | Agus decide levantarlos en su máquina, o el CI produce las mediciones. Si ninguna, se sacan en el barrido mensual |
| 2026-12-09 | **Mercado Pago: sin MCP ni plugin.** El plugin oficial expone el token de producción al contexto. La doc se lee en markdown (URL + `.md`) | — (decisión; se reabre sólo si Agus lo pide) |
| 2026-12-09 | Hooks en PowerShell ([ADR 006](architecture/decisions/006-trabajo-con-claude.md)) | Git Bash deja de andar |
| 2026-12-09 | Agentes escritores por territorio | existe el territorio |

## Últimas entradas (máximo 5)

### El carrito cotiza el envío en zuko3d.com.ar (2026-12-30)

**Qué cambió** (carril D; [ADR 021](architecture/decisions/021-cotizador-de-envio.md), segunda y tercera enmiendas del 2026-12-30).
- **En el carrito se pone el código postal y dice cuánto sale a domicilio** y el total con envío.
  Todavía no se puede comprar.
- **`/tienda` publicada leyendo Firestore** ([ADR 022](architecture/decisions/022-la-tienda-lee-el-catalogo.md)).
- **Cada cotización le pregunta a Andreani en el momento** (unos 10 s), por Cloud Build: Andreani bloquea la
  red de las functions. **Se elige envío a casa o en qué sucursal retirar**, cada una con su precio.
- **Escrito y sin publicar:** también se retira en los comercios adheridos (HOP), del más cercano al más lejano.
- Peso y medidas de los productos de prueba: inventados, iguales para todos.
- Costo en cuota de Firebase: unas 10 lecturas por cotización; Cloud Build, en el ADR.

**Cómo se verificó y qué no:** publicado por el CD desde `906a5d8` (corrida `52859123670`, aprobada por
Agus). Cotizado en `zuko3d.com.ar`, a domicilio y en sucursal: los precios son los del sitio de Andreani
para esa caja, y el 9999 se rechaza. Los códigos postales de la tabla están completos. **Sin probar:** un
teléfono de verdad, el disparo de la actualización (la tabla es de hoy) y `crearPedido` con envío.

**Qué sigue:** ver que la tabla se actualice sola con la primera cotización pasadas las 24 horas.

### `/tienda` lee el catálogo de Firestore, en `next dev` (2026-12-17)

**Qué cambió** (carril D; [ADR 022](architecture/decisions/022-la-tienda-lee-el-catalogo.md)).
- **La tienda y el carrito muestran lo que hay en la base**, leído en el servidor: al navegador
  no le llega nada de Firebase. El catálogo simulado queda sólo para el laboratorio.
- **Lo que la base no guarda se dejó de mostrar o se dice distinto:** sin material, "Se imprime
  a pedido" sin días, las limitadas sin "de 30", y los drops como cards comunes.
- Costo en cuota de Firebase: hasta unas 5.000 lecturas por día por instancia, contra 50.000.

**Cómo se verificó y qué no:** **mirado renderizado en `next dev`** contra `zuko-3d`: están los
14 (stock, "¡Queda 1!", "Se imprime a pedido", la secreta "1 cada 12"), y no aparece nada que
sólo tenía el simulado (control negativo); agregar la caja al carrito anda. **No se compiló ni
corrió el test acá** (va en CI), **no se publicó**, y no se sabe si App Hosting puede leer
Firestore.

**Qué sigue:** el CI del PR y publicarla (pendiente arriba).

### Hay 14 productos de prueba en Firestore (2026-12-17)

**Qué hay** (carril D; [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md),
enmienda del 2026-12-17).
- **Los 14 productos del catálogo simulado (inventados) están en `zuko-3d`**, cargados por un
  script con las mismas funciones que va a usar la gestión. Se puede correr de nuevo sin duplicar.
- **Sin admin de verdad:** el script crea uno temporal y lo borra al terminar.
- Costo en cuota de Firebase: unas 60 lecturas y 40 escrituras por corrida.

**Cómo se verificó:** el test del script en CI; y, leyendo la base como cualquiera, los 14
aparecen y las reglas rechazan lo privado (en el ADR).

**Qué sigue:** que la tienda los lea ([ADR 022](architecture/decisions/022-la-tienda-lee-el-catalogo.md)).

### El backend de pedidos está publicado (2026-12-17)

**Qué hay** (carril D desplegado por el CD; [ADR 019](architecture/decisions/019-cd-de-la-tienda.md),
enmienda). Nada de esto se ve en la tienda todavía.
- **Las reglas y los índices de Firestore** y **las siete functions**, en `us-east4`, desde
  `0822eba` (CD `49842521735`, intento 5, aprobado por Agus).
- **Para llegar hubo que dar permisos y APIs** que la documentación no nombraba; la lista real
  está en el ADR 019.
- Costo en cuota de Firebase: sin uso todavía (nadie llama a las functions); `vencerPedidos`
  corre cada 30 minutos.

**Cómo se verificó:** a mano con `gcloud`: las siete `ACTIVE` en `us-east4`, ninguna en
`us-central1` (control negativo), y el job de Scheduler cada 30 minutos y prendido. El
verificador del CD falló por un error propio (pendiente arriba). **No se llamó a ninguna
function**, y la tienda no se republicó.

**Qué sigue:** el push del verificador arreglado; antes del primer pedido, `config/tienda` y el
primer admin (pendiente arriba).

### El backend de pedidos está escrito, y todavía no corrió nada (2026-12-15)

**Qué hay** (carril D; [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md),
enmienda del 2026-12-15, y el cambio
[`backend-de-pedidos`](../../openspec/changes/backend-de-pedidos/proposal.md)). Nada de esto
se ve en la tienda.
- **Las siete functions de pedidos** (crear, ver el seguimiento, pedir arrepentimiento,
  guardar producto, ajustar stock, cambiar estado y vencer pedidos), con sus reglas de
  Firestore, sus índices y los tests.
- **Las reglas nuevas de Agus entraron:** sin plazo de impresión prometido (hay preventa
  con fecha), arrepentimiento con el plazo de la ley, cajas con chances públicas y la
  devolución de plata a mano.
- **El CI aprendió a probar esto bajo el emulador**, con un test que tiene que fallar y se
  exige que falle.
- **Lo que NO se hizo:** **no se compiló, no se testeó, ni corrió en CI, y no se desplegó.**
  La tarea 0.1 (aprobar las secciones 6 y 7 del ADR 021) sigue sin hacerse: el contrato sigue
  la sección 6 como está escrita.
- Costo en cuota de Firebase: hoy cero (nada desplegado); el estimado, en el ADR 011, sin medir.

**Cómo se verificó y qué no:** `cazador-de-puertas` (cada function tiene su test y su export)
y una revisión de riesgo sin bloqueantes. **No se verificó que sus hallazgos estén cerrados**
ni nada del comportamiento: eso es el CI.

**Qué sigue:** que Agus autorice el push para ver el CI, y valide las decisiones de la
implementación (tabla "Abierto" de la enmienda). Antes del primer deploy, la configuración, el
primer admin y el proyecto de prueba (pendientes arriba).

Más viejas: [`changelog/_log.md`](changelog/_log.md).
