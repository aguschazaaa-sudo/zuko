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
| 2026-12-09 | **El CD.** `firebase.json` publica `apps/gestion/build/web`, que hoy no produce nadie: el CI la compila pero no la guarda ni la despliega, y acá no se compila. Lo mismo para functions y las reglas: no hay workflow que despliegue. (2026-12-11: el proyecto existe; la tienda se despliega a mano desde la copia local, sin CD. El CD necesita una cuenta de servicio con su clave como secreto de GitHub: la crea Agus) | Agus decide armar el CD: un workflow de deploy con el orden de [workflows](workflows.md) impuesto por `needs:` |
| 2026-12-09 | `apps/tienda/next.config.ts` trae `cacheComponents: true` y `partialPrefetching: true`: los activa `create-next-app` 16.5.1 con `--yes`. Nadie los eligió, y cómo cachea la tienda se decide con el número de cuota ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)) | la tienda escribe su primera lectura de Firestore |
| 2026-12-09 | **Las tareas 1 a 8 del [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md)** (contratos en `packages/`, emulador en CI, reglas, dominio y las functions de pedidos), en serie, un subagente por tarea. El emulador corre **en CI** (decidido en el ADR 011; cierra el pendiente de dónde corren los tests de cobros) | arranca la próxima sesión de código: empieza por la tarea 1 |
| 2026-12-09 | Lo que el [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md) dejó abierto: minutos de pre-reserva y plazo de un pedido de Mercado Pago (hasta entonces Mercado Pago queda rechazado), hasta qué estado se pide el arrepentimiento, devolución a mano o por API, descuentos y cupones — TODO(dato) | Agus lo decide; ninguno frena el backend |
| 2026-12-11 | **Un tope de gasto**, ahora que el proyecto está en Blaze: una alerta de presupuesto en la cuenta de facturación (la crea Agus; se propuso USD 5) y, para la tienda, `maxInstances` en un `apphosting.yaml` (hoy no hay: vale el máximo por defecto). Costos de App Hosting en el [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md) | Agus crea la alerta y decide el máximo de instancias |
| 2026-12-11 | **Versión.** La skill `commit` pide semver desde el primer deploy a una URL pública (ya pasó), y que dónde vive el número (el `package.json` de cada app, un tag o los dos) se decida con su ADR. Hasta entonces no se toca ningún `version` | Agus decide dónde vive el número |
| 2026-12-11 | La ubicación de Firestore — TODO(dato), no se cambia después. Conviene `us-east4`, la misma región de App Hosting, o cada lectura cruza de región ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)): verificar en la documentación que Firestore la ofrezca | antes de crear la base, en la tarea de reglas del [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md) |
| 2026-12-11 | Al entrar directo a `/tienda` en producción (la base vieja), la pantalla queda naranja sola unos 2 s antes de mostrar el contenido (visto una vez, en el navegador integrado). Puede ser la entrada animada o el arranque en frío del servidor. La `/tienda` nueva no se miró en producción | Agus lo mira en su teléfono, ya con la `/tienda` nueva desplegada; si molesta, se mide |
| 2026-12-11 | **SonarQube Cloud** ([ADR 014](architecture/decisions/014-sonarqube-cloud-en-ci.md), "Abierto"): que la regla de calidad frene el CI (hoy avisa), la cobertura (líneas comentadas en `sonar-project.properties`) y la fecha en que vence `SONAR_TOKEN` — TODO(dato): cuando vence, el job `sonar` falla | Agus ve el primer resultado (la gate); el primer test con cobertura; Agus dice la fecha |
| 2026-12-09 | Que los minutos de CI no escasean en un repo público — a verificar ([ADR 007](architecture/decisions/007-repo-publico.md)). El repo ya existe | la primera corrida del CI: se mira su uso de minutos |
| 2026-12-09 | Del kit de marca (llegó, [ADR 010](architecture/decisions/010-assets-de-marca.md)) siguen faltando dos decisiones: elegir entre las versiones artísticas del logo, y el color de impresión de la figura | Agus las decide |
| 2026-12-09 | **Zúko asomado está roto** (a una patita le falta el color): se exporta como `asomadoRoto` y la regla de guardia `asomado-roto` frena usarlo en `app/` y `components/`. Rehacerlo a partir de la imagen original (la padre), no retocando el PNG | Agus pasa el asomado rehecho: se reemplaza el PNG, se renombra a `asomado` y se borra la regla de `scripts/hooks/guardia.reglas.sh` |
| 2026-12-09 | Fotos reales de producto en lugar de las 16 vistas y la captura 3D provisorias (fondo `#FFF7EE`, fuera de la paleta). TODO(dato): no hay fotos | Se fotografían las figuras impresas (ya hay figuras para fotografiar) y Agus pasa las fotos |
| 2026-12-09 | La órbita de cámara es provisoria: la versión final se renderiza en Blender y va con **nombre nuevo** (lo de `public/` no lleva huella, y el CDN puede servir el viejo) | Agus renderiza la órbita final |
| 2026-12-10 | **Dónde va el juguete** (ex F4, en `components/juguete/`, visible sólo en `next dev` en `/exploracion/juguete`): base de un futuro footer. Propuestas: al pie de `/tienda` (cierra llevando a comprar), al final de la home cuando tenga más secciones, o en la página 404. Al ubicarlo se borra `app/exploracion/juguete` y, con él, `app/exploracion/` entera: desde el 2026-12-11 el laboratorio de la tienda ya no existe ([ADR 016](architecture/decisions/016-tienda-estantes.md)) y el juguete es lo único que queda ahí | Agus elige el lugar |
| 2026-12-10 | **Refinar el contenido inventado del recorrido** de `/a-pedido` ([ADR 012](architecture/decisions/012-recorrido-del-taller.md), "Abierto"): ejemplos de impresos, sitios y licencias de archivos, boceto, precio y aprobación antes de imprimir, materiales, tamaño, colores, plazos, canal de respuesta y envío de encargos. Todo marcado `TODO(dato): inventado`; `grep -rn "TODO(dato): inventado" apps/tienda/components` lo lista | Agus lo revisa en la página |
| 2026-12-10 | Decisiones de marca del recorrido (ADR 012, "Abierto"): cuántos recursos del castor van en la llegada y en el cierre, si la huella va en los botones de navegar, la pose de Zúko escondido bajo la hoja, y si en el celular se muestran la hoja vieja y las migas (hoy no: esos dos juegos no existen ahí) | Agus lo decide mirándolo |
| 2026-12-11 | Lo abierto del [ADR 013](architecture/decisions/013-recorrido-adaptativo.md): la llegada del celular y la tablet parada sin "La tienda" (sólo queda en el cierre), y el largo del recorrido vertical (10,65 pantallas; se acorta en `components/recorrido/tomas.ts`) | Agus lo recorre en su teléfono |
| 2026-12-11 | Celular girado (844 × 390): entra todo salvo el final de la lista de materiales de "Aclaraciones", que se corta. Arreglarlo del todo pide composiciones propias para pantallas acostadas y bajas | Agus decide si vale la pena (pocos visitantes giran el teléfono) |
| 2026-12-10 | **Lo aplica Agus** (una sesión no edita `.claude/`): escribir en `.claude/skills/zuco-excepciones.md` las cuatro excepciones del [ADR 012](architecture/decisions/012-recorrido-del-taller.md): ScrollTrigger con pin + scrub; los rastros de uso (migas, filamento, soporte) aunque la lista negra diga "virutas"; los cortes, el grafito y la cuadrícula detrás de las figuras; las sombras teal oscuro sobre la mesa | Agus edita las excepciones |
| 2026-12-10 | **El formulario de pedido.** En `/a-pedido`, "Pedir un diseño" (en la hoja de la llegada y en el cierre del recorrido) no navega (`TODO(ruta)` en `components/taller/HojaBoceto.tsx` y `components/recorrido/estaciones/PediTuDiseno.tsx`). Es carril A: alguien va a poder mandar un encargo | arranca la tarea del formulario |
| 2026-12-11 | **Las fotos de Wikimedia Commons están publicadas** en `/tienda` (desplegada a pedido de Agus el 2026-12-11; [ADR 016](architecture/decisions/016-tienda-estantes.md), "Abierto"). Son de terceros, con licencias sin revisar (Commons pide atribución en muchas), y Agus las había pedido para pruebas internas. O se quedan hasta las fotos reales, o se revisan sus licencias, o mientras tanto se usan sólo los renders de Zúko | Agus decide |
| 2026-12-11 | `scripts/revisar_sonar.py` (línea 165): SonarQube marca en ATENDER (`pythonsecurity:S6350`) que la revisión que devuelve la API de Sonar se le pasa a `git` sin validar: si empezara con `--`, git la tomaría como opción. Arreglo chico: aceptar sólo un hash hexadecimal antes de llamar a `git`. Carril E | una sesión de mantenimiento lo toma |
| 2026-12-11 | **Decisiones de marca abiertas de `/tienda`** (ADR 016, "Abierto"), las cuatro que quedan para T2 (las otras de la revisión en frío se fueron con las variantes descartadas): (a) la caja cerrada como panel protagonista contra la "card de caja sorpresa" de la lista negra; (b) texto blanco cálido sobre teal oscuro en la franja de series (la regla dice todo el texto en tinta); (c) Zúko contento "asomando" sobre la card del cierre (no es el asomado roto, conviene mirarlo); (d) en la compu un estante de 2 piezas queda medio vacío. Más **el decantado**: "Ver la tienda" cubre la pantalla de naranja y la llegada de `/tienda` es amarilla (antes la base era naranja y la entrada era un solo movimiento). Lo que se elija puede pedir una excepción en [`zuco-excepciones.md`](../../.claude/skills/zuco-excepciones.md) (la escribe Agus) | Agus recorre `/tienda` en su teléfono (o en `next dev`) y decide |
| 2026-12-11 | **El carrito.** "Agregar" en `/tienda` no agrega: dice "Sin carrito todavía" (`components/tienda/BotonMordida.tsx`). Es otra tarea, y al tocar el total y el stock es carril D | arranca la tarea del carrito o del checkout |
| 2026-12-11 | **El catálogo real reemplaza el simulado.** Se borra `apps/tienda/lib/catalogo-simulado.ts` (todo inventado: `TODO(dato)`), con las fotos de Commons que carga por URL (ninguna está en el repo). Si las fotos reales entran al repo, rehacer la cuenta de descarga del ADR 016 | hay catálogo real en Firestore ([ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md)) y fotos reales |
| 2026-12-10 | Las dos polaroids de la vitrina de la home promocionan productos y siguen siendo provisorias (TODO(dato)): que promocionen productos de `/tienda` que existan | hay catálogo real y Agus elige qué promocionar |
| 2026-12-10 | A revisar en el hero: en celulares de menos de ~600 px de alto Zúko roza "Ver la tienda" (ya pasaba antes); el boceto de una perra en la hoja del taller es un ejemplo, no un dato. Lo mismo para el recorrido de `/a-pedido` (también el vertical del ADR 013, 2026-12-11): medido en celular y tablet emulados, falta un teléfono y una tablet de verdad, y Safari | Agus lo mira en su teléfono |
| 2026-12-09 | Mirar la página de Next con la marca renderizada (logo, Zúko sentado animado, favicons). **A medias (2026-12-10):** la portada `/` se miró en `next dev`, en un contenedor de la nube, con Chromium: se ven el logo y Zúko sentado. El mismo día, la home con el hero nuevo se miró en `next dev` en la máquina de Agus (navegador integrado). Faltan los favicons y Safari | se resuelve el pendiente de dónde se mira renderizado (fila de `playwright-cli`, abajo) o Agus la abre en su máquina |

### Piezas del sistema de IA que todavía no entraron

| Desde | Pieza | Entra cuando |
|---|---|---|
| 2026-12-09 | `revisor-de-riesgo` + Workflow D ([ADR 004](architecture/decisions/004-contrato-de-cobros.md)) | arranca la primera tarea de checkout o de confirmación de transferencias |
| 2026-12-09 | `auditor-produccion` + `verificar_release.sh` + el orden de deploy ([workflows](workflows.md)). **El disparador se cumplió el 2026-12-11** (primer deploy de la tienda) y no entraron: ese deploy se verificó a mano | la próxima tarea que no sea de UI: se escriben antes del segundo deploy |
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

### `/tienda` son estantes por colección, con un catálogo simulado (2026-12-11)

**Qué cambió.** Agus pidió explorar `/tienda` sin catálogo real (todavía no
tiene la impresora): se simuló uno y se armaron tres variantes (T1 vitrina, T2
estantes, T3 feed) en un laboratorio sólo de `next dev`. Agus eligió **la T2,
"casi por descarte": un punto de partida, no la versión final**; las otras dos
se descartaron ([ADR 016](architecture/decisions/016-tienda-estantes.md), carril
A; ahí están lo descartado y el costo).
- **`/tienda` ya no es la base naranja.** Cada colección es un estante que se
  desliza de costado, con la caja cerrada como panel protagonista (y su
  secreta, con un easter egg), tickets de drop para las series y filtros. Las
  piezas viven en `apps/tienda/components/tienda/`; la página, en
  [`app/tienda/page.tsx`](../../apps/tienda/app/tienda/page.tsx).
- **El catálogo es inventado** (`apps/tienda/lib/catalogo-simulado.ts`,
  `TODO(dato): inventado`; sus precios y su stock **no** se copian acá). Lo
  reemplaza el catálogo real de Firestore y entonces se borra.
- **Sin carrito:** "Agregar" dice "Sin carrito todavía".
- **El laboratorio se borró** (T1, T3, su índice y `_lab`); `app/exploracion/`
  sólo guarda el juguete.
- **Fotos:** las de Zúko son los renders de `@/marca`; las demás se cargan por
  URL desde Wikimedia Commons, sin bajarlas ni commitearlas (repo público,
  [ADR 007](architecture/decisions/007-repo-publico.md)).
- **Desplegada el mismo día** (Agus: "ah y deploy, reescribí el chanel"), con
  las fotos de Commons a la vista (pendiente arriba).
- Costo en cuota de Firebase: cero (no lee ni escribe en Firestore).

**Cómo se verificó (2026-12-11), en `next dev` local y el navegador
integrado** (detalle en el ADR 016, "Cómo se verificó"):
- Con el celular emulado a 375 × 812: título "Tienda · Zuco" y un `h1`; 6 colas
  y la secreta; ninguna foto rota; sin desborde horizontal; consola sin errores.
  Con toques reales, la secreta responde al 3º, 5º y 10º y reinicia al 11º, y
  la cola corre el estante.
- Control negativo: `/exploracion/tienda` da 404 y `/exploracion/juguete`, 200.
- Quién abre qué (grep): la cadena de imports llega desde `app/tienda/page.tsx` a
  cada pieza, y nada referencia el laboratorio borrado.
- Antes de elegir, mirándolo aparecieron y se arreglaron dos cosas en las
  variantes que se descartaron, y una revisión en frío (un subagente de sólo
  lectura, contra `zuco-paginas` y sus excepciones) arregló, en las piezas que
  sobrevivieron, un `TODO(dato)` visible, el botón de agregar (un timer sin
  limpiar y ya no finge agregar) y la cola invisible sobre teal oscuro.
- **CI** (corrida `48871574541` sobre `f819dc7`): los cinco jobs en `success`,
  ninguno salteado ni cancelado; el build de la tienda compiló y listó `/tienda`.
  `revisar_sonar.py --nuevo`: un ATENDER, pero en `scripts/revisar_sonar.py`, no
  en este cambio (pendiente arriba).
- **En producción** (después de `firebase deploy --only apphosting`): `/tienda`
  da 200 con "Pocas piezas. Todas elegidas." y "Agregar la caja"; el texto de la
  base vieja y uno inventado dan 0; `/exploracion/*` y una ruta inventada, 404.
  Con un clic real en "Ver la tienda" de la home, en el navegador integrado:
  `/tienda` nueva, 6 colas, 50 imágenes y ninguna rota, consola limpia.
- **No se verificó:** un teléfono real, Safari, "reducir movimiento" en vivo.

**Qué sigue:** que Agus decida lo de las fotos de Commons y mire las decisiones
de marca abiertas (pendientes de arriba).

### SonarQube Cloud analiza el código en el CI (2026-12-11)

**Qué cambió.** Agus pidió conectar SonarQube Cloud (gratis) al CI, "con una
linda configuración" ([ADR 014](architecture/decisions/014-sonarqube-cloud-en-ci.md),
carril E). Agus hizo la cuenta, importó el repo, apagó el análisis automático y
guardó la clave como secreto `SONAR_TOKEN`; la clave no pasó por Claude.
- **Un job `sonar` en el CI**, en cada push a `main` y en cada pull request, con
  la acción de SonarSource fijada por commit (recibe el secreto).
- **`sonar-project.properties`** en la raíz: la tienda, las functions, la UI de
  la gestión (Dart) y los scripts; afuera, dependencias y lo que se genera solo.
  Entró a la lista blanca del tripwire con su nombre.
- **La regla de calidad avisa y no frena**, hasta que Agus vea el primer
  resultado.

**Cómo se verificó (2026-12-11), con la corrida real** `48852971814` sobre
`2f7f2c1` (detalle en el [ADR 014](architecture/decisions/014-sonarqube-cloud-en-ci.md)):
- Los cinco jobs en `success`, ninguno `skipped` ni cancelado; `sonar` tardó
  49 s. En su log, el sensor de Dart y el de TypeScript corrieron, y "ANALYSIS
  SUCCESSFUL".
- En la API pública de SonarQube Cloud: un análisis nuevo con la revisión
  `2f7f2c1`, y **Dart** en la distribución de líneas (el análisis automático
  no lo había medido). 160 archivos, ninguno de `node_modules`, `public/`,
  `.next` ni builds. Control negativo: un proyecto inventado da "not found".
- La gate da **OK** sobre el código nuevo. El código viejo trae 140 avisos de
  mantenibilidad, 0 bugs y 0 vulnerabilidades.
- Antes del push: el tripwire, vacío, con control positivo; el secreto existe
  (sólo el nombre).
- **No se verificó:** el comentario en un pull request (todavía no hubo
  ninguno) ni el `skipped` de un pull request desde un fork.

**Después, el mismo día: cómo lo lee Claude**
([ADR 015](architecture/decisions/015-criterios-de-sonar.md)). Los 140 avisos
eran todos la misma regla de estilo de bash, marcada por Sonar como
confiabilidad alta: la severidad de Sonar no sirve para filtrar.
`scripts/revisar_sonar.py` los separa en ATENDER / MIRAR / RUIDO con criterios
propios (seguridad, secretos y la zona de los cobros siempre suben; el ruido va
por regla y con motivo). Hoy da ATENDER 0, MIRAR 0, RUIDO 140. Lo abren
`CLAUDE.md` (paso 8 del checklist) y el CI (`--autoprueba`, 16 casos).

**Qué sigue:** decidir si la gate frena (Agus); los criterios se ajustan con el
primer aviso real en ATENDER o MIRAR.

### El proyecto de Firebase existe y la tienda está publicada (2026-12-11)

**Qué cambió.** Agus pidió crear el proyecto "zuko" y subir la tienda (carril
B; decisiones en la enmienda del
[ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)).
- **Proyecto `zuko-3d`, nombre visible "zuko".** `zuko` no se pudo: Google pide
  6 caracteres como mínimo. Va en `.firebaserc`.
- **La tienda está en App Hosting** (backend `tienda`, región `us-east4`):
  `https://tienda--zuko-3d.us-east4.hosted.app`. Pide Blaze, y Agus pasó el
  proyecto. La región se razonó (no hay en Sudamérica), sin medir.
- **Los "canales" de vista previa se descartaron:** son de Firebase Hosting,
  la tienda va en App Hosting (que no los tiene), y subir Next a un canal pedía
  compilar acá. Agus eligió App Hosting directo.
- **El deploy sube la copia local**, sin GitHub: un push a `main` no despliega,
  y `firebase deploy --only apphosting` sube lo que haya en `apps/tienda`,
  commiteado o no ([workflows](workflows.md), paso 3a).

**Cómo se verificó (2026-12-11), contra producción:**
- **El proyecto:** `gcloud projects describe zuko-3d` → `zuko`, `ACTIVE`;
  control negativo, un ID inventado da error. Blaze: `billingEnabled: True`.
- **Lo que se subió:** 9,5 MiB (sin `node_modules`), desde `cd202f0`, con
  `apps/tienda` sin cambios sin commitear. Rollout `build-2026-12-11-001`
  en `SUCCEEDED`. **Corrección, el mismo día:** se subió todo el repo, no sólo
  la tienda, a un bucket privado del proyecto. Sin claves (escaneado); el
  `ignore` ahora es una lista blanca, verificada con un simulacro
  ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md), "NO
  REVERTIR").
- **Auditoría de secretos (pedida por Agus):** ninguna clave en los 29 commits,
  en el árbol, en los archivos sin rastrear ni en lo que sirve la tienda
  pública (3 páginas y 17 JS/CSS, sin source maps). Cada búsqueda, con control
  positivo de claves falsas.
- **Rutas:** `/`, `/a-pedido` y `/tienda` dan 200; `/exploracion/juguete` y una
  ruta inventada, 404. En `/tienda` aparece "Estamos armando la tienda." y un
  texto inventado no.
- **Renderizado en la URL pública**, en el navegador integrado: la home (con el
  mouse sobre "Ver la tienda" giran las figuras de las polaroids), el clic en
  "Pedir un diseño" lleva a la mesa de `/a-pedido`, el scroll llega a "¿Qué se
  puede imprimir?", y `/tienda` muestra a Zúko sentado. Las 12 imágenes de la
  home cargan, ningún pedido de red falla, la consola está limpia.
- **No se verificó:** un teléfono de verdad ni Safari, los minutos de
  compilación (costo), y `auditor-produccion` y `verificar_release.sh` no
  existen todavía (el disparador se cumplió: pendiente abajo).

**Qué sigue:** el tope de gasto (alerta de presupuesto y máximo de instancias),
que Agus recorra la tienda publicada en su teléfono, y la ubicación de Firestore
antes de crear la base.

### `/a-pedido` se adapta a la forma de la pantalla (2026-12-11)

**Qué cambió.** Agus: el recorrido "en PC está hermoso", en el celular "se
siente como una adaptación", "no respira" y "todo el scroll se siente muy
vertical"; pidió un canvas adaptativo de verdad, también para tablets
([ADR 013](architecture/decisions/013-recorrido-adaptativo.md), carril C y
después B).
- **El formato lo elige la forma de la pantalla**, no el ancho: compu,
  notebook y tablet acostada hacen el camino de siempre (sin cambios);
  celular y tablet parada, uno propio, con la letra que crece con el ancho.
- **Cada estación es un pedazo de mesa con varias tomas**, una idea por
  pantalla. En vertical: la fila de cosas impresas se recorre de costado, el
  camino se abre en dos hacia "Ya existe" y "Lo diseñamos", "Cómo pedir" va un
  paso por toma hacia la izquierda y en "Aclaraciones" la cámara da un cuarto
  de vuelta alrededor del plano.
- La llegada en vertical va sin la etiqueta "La tienda" (queda en el cierre).
- El celular girado ya no deja "Pedir un diseño" fuera de la vista.

**Cómo se verificó (2026-12-11), en `next dev` local y el navegador
integrado** (detalle en el ADR, "Cómo se verificó"):
- **La compu, idéntica:** cámara, títulos y hojas que asoman en las 6 paradas,
  y el largo de la página, contra una línea de base tomada antes de tocar
  nada. Control negativo: un título corrido 1 px se detecta.
- **Renderizado toma por toma** a 390 × 844, 375 × 812, 360 × 640 y 768 ×
  1024; vistazo a 1024 × 768 y 844 × 390.
- Teclado (Tab y Shift+Tab llevan la cámara a la Z y a "Ver la tienda"), 58,9
  cuadros/s en el celular emulado, `cazador-de-puertas` limpio y revisión en
  frío con las skills de Zuco (sus puntos menores, arreglados).
- Arnés de hooks sin fallos, `verificar_marca`: 0 fallos, `auditar_arranque`:
  0 fallos.
- **No se verificó:** un teléfono y una tablet de verdad, Safari, "reducir
  movimiento" en vivo, el build (lo hace el CI) y nada desplegado (no hay
  proyecto de Firebase).

**Qué sigue:** que Agus lo recorra en su teléfono y decida lo abierto del ADR
013 (pendientes arriba).

### `/a-pedido` es un recorrido por la mesa del taller (2026-12-10)

**Qué cambió.** `/a-pedido` dejó de ser una sola pantalla: es una mesa grande
que la cámara recorre con el scroll
([ADR 012](architecture/decisions/012-recorrido-del-taller.md), carril A). Baja
derecho como una página normal y desde la tercera estación vuela de costado.
- **Seis estaciones:** la llegada (la mesa con rastros de uso: cortes,
  grafito, migas, un soporte, filamento y un intento borrado en el boceto),
  qué se puede imprimir, ya existe o hay que diseñarlo, cómo pedir,
  aclaraciones (materiales incluidos) y el cierre con "Pedí tu diseño" y "Ver la
  tienda". El contenido que faltaba se **inventó** (Agus: "vos inventá, después
  hay espacio de refinamiento") y está marcado `TODO(dato): inventado`.
- **Pistas de scroll sin flecha:** huellas de Zúko entre estaciones, una hoja de
  la estación siguiente que asoma cortada y un tirón de la mesa si nadie
  scrollea.
- **Siete easter eggs:** la hoja que se levanta (Zúko sentado abajo), el lápiz
  que rueda, las migas que se soplan, la cinta, el boceto que se redibuja, una
  Z escondida en unos cortes y escribir "zuko".
- Motor: GSAP + ScrollTrigger, sin dependencias nuevas (`components/recorrido/`,
  con la mesa en `components/taller/`). Se borraron `HeroMesa` y las rutas de
  laboratorio donde se armó.

**Cómo se verificó (2026-12-10), en `next dev` local y el navegador integrado**
(detalle en el ADR, "Resultado del lote"):
- **Renderizado** a 1440 × 900 y 375 × 812, estación por estación, y la llegada
  desde la home con un clic de verdad (decanta al teal, un `h1`, consola
  limpia).
- **Easter eggs y teclado con clics y teclas de verdad.** Mirándolo apareció un
  error: al enfocar un juego medio fuera de pantalla, la mesa quedaba corrida
  124 px. Se arregló (`overflow: clip`) y Tab ahora lleva la cámara hasta el
  foco.
- **Cuadros por segundo:** 59,5 en la compu y 59,3 en el celular antes de los
  últimos arreglos. Después, la medición no fue concluyente: el navegador
  estaba lento en general (una página vacía también daba 21).
- `cazador-de-puertas` y una revisión en frío con las skills de Zuco: 20 puntos;
  los de piso y terminación, arreglados; los de marca, en "Abierto" del ADR.
- El commit de la tarea 1 pasó el CI (corrida `48637785013`): los cuatro jobs en
  `success`, lint y tipos sin errores, y el build listó las rutas nuevas.
  Arnés de hooks: 78 ok · 0 fallos. `verificar_marca.sh`: 0 fallos.
- **No se verificó:** un teléfono real, Safari, "reducir movimiento" en vivo,
  el build de este lote (lo hace el CI al pushear) y nada desplegado (no hay
  proyecto de Firebase).

**Qué sigue:** que Agus lo recorra y refine el contenido inventado, decida lo
de marca y escriba las cuatro excepciones (pendientes arriba).

Más viejas: [`changelog/_log.md`](changelog/_log.md).
