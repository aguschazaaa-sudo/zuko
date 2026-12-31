# ADR 018 — Dependabot mira las dependencias y ZAP mira la tienda andando

- **Fecha:** 2026-12-12
- **Estado:** **aceptada**. Agus pidió investigar herramientas gratuitas de
  SAST y DAST para el CI, y de las tres propuestas eligió dos: "prendé
  Dependabot y ZAP".
- **Carril:** E ([workflows](../../workflows.md)). Toca el CI y la configuración
  del repo en GitHub. No toca cobros, precios, stock ni datos de quien compra.
- **Decide:** Agus, qué herramientas; Claude, la configuración.
- **Sigue a:** [ADR 014](014-sonarqube-cloud-en-ci.md), que ya cubre el SAST
  (leer el código buscando fallas).

> **Enmendado el 2026-12-31 por el [ADR 023](023-un-solo-pipeline.md):** CI, CD, Sonar y ZAP
> son un solo archivo, `cd.yml`. Donde acá dice `ci.yml`, `sonar.yml` o `zap.yml`, es un job de ése.

## Contexto

SonarQube Cloud lee el código propio, pero el 2026-12-12 nadie miraba otras dos
cosas:

- **Las dependencias.** Las alertas de Dependabot estaban apagadas. Medido ese
  día con `npm audit --package-lock-only`: la tienda, sin vulnerabilidades
  conocidas; `functions/`, moderadas, todas arrastradas por `uuid` a través de
  `firebase-admin` (no hay ninguna function escrita: no son urgentes).
- **La tienda andando** (DAST). En producción, `curl -I` mostró que faltan las
  cabeceras de seguridad básicas (`Content-Security-Policy`,
  `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`) y que se anuncia `X-Powered-By: Next.js`.

## Decisión

| Pieza | Qué queda | Por qué |
|---|---|---|
| Alertas de Dependabot | Prendidas, en la configuración del repo | Avisan cuando una dependencia tiene una falla conocida |
| Actualizaciones de seguridad | Prendidas: Dependabot abre un pull request con el arreglo | Es el aviso con la solución puesta. No mergea solo |
| Actualizaciones de versión (`.github/dependabot.yml`) | **No entran** | Son pull requests por cada versión nueva, sin falla detrás: ruido, y cada uno corre el CI entero |
| ZAP | Un job `zap` en `ci.yml`: compila la tienda, la levanta en el runner y la recorre | Escanea lo que se está por publicar, sin tocar producción |
| Tipo de escaneo | **Baseline: pasivo**. Recorre links y lee respuestas, no ataca | Un escaneo que ataca crearía pedidos falsos y gastaría cuota el día que haya backend. **Nunca contra producción** |
| ¿Frena? | **Avisa y no frena** (`fail_action: false`). Falla sólo si no pudo escanear | Igual que Sonar: primero se ve el primer resultado |
| El reporte | En el resumen de la corrida y en el artifact `zap_tienda` | ZAP, por defecto, abre un issue: en un repo público sería público. Va apagado |
| La acción | `zaproxy/action-baseline` v0.15.0, fijada por commit | Es código de terceros. La imagen de ZAP que baja sí es la estable del día: trae las reglas nuevas |
| El job `sonar` | Se saltea en los pull requests de Dependabot | GitHub no les da los secretos: sin `SONAR_TOKEN` fallaría siempre. Es el segundo `skipped` esperado |

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| CodeQL (SAST de GitHub) | Propuesto y no elegido por Agus. Gratis en un repo público, con modelos de Next.js, React, Firebase y Express; no lee Dart. Se reabre con los cobros |
| Semgrep gratis | Sigue un dato sólo dentro de una función, y Dart es experimental. Sonar ya cubre más: 49 reglas activas que siguen datos en TypeScript |
| StackHawk (DAST) | Sin plan gratis: 14 días de prueba |
| Nuclei (DAST) | Busca sobre todo fallas conocidas en software de terceros |
| OSV-Scanner, Gitleaks | Repiten lo de Dependabot y el escaneo de secretos de GitHub, que ya está prendido |
| ZAP contra producción | Mediría lo ya publicado, con visitas falsas. Contra el runner se ve antes |

## Lo que esto NO cubre

Las reglas de Firestore, que alguien cambie un precio o que falsifique un aviso
de Mercado Pago. Eso se prueba con tests en el emulador
([ADR 011](011-productos-stock-y-pedidos.md)) y con los cuatro tests del carril
D. Un ZAP en silencio no dice nada sobre los cobros.

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. La tienda se levanta en el runner.
- **RAM de la máquina:** cero. Corre en GitHub.
- **Minutos de CI:** un job más, que vuelve a compilar la tienda, en cada push y
  pull request, más una corrida por cada pull request de Dependabot. En un repo
  público no escasean (a verificar, [ADR 007](007-repo-publico.md)).

## Cómo se verifica

Con una corrida real del CI sobre el commit que trae esto:

- **Positivo:** `zap` en `success`, el artifact `zap_tienda` existe, y su
  reporte nombra lo que ya se sabe que falta (la `Content-Security-Policy`) en
  `/`, `/tienda` y `/a-pedido`.
- **Negativo:** una ruta inventada no aparece en el reporte.
- **Dependabot:** la API de GitHub da 204 para las alertas (404 antes de
  prenderlas) y lista las de `functions/`.

## Cómo se verificó (2026-12-12)

La corrida del commit que trajo esto (`46ae2c0`) quedó **cancelada** por el push
siguiente. Vale la de ese push, `49007049700` sobre `06c18f6`, que no tocó
`ci.yml`:

- **Jobs:** los seis en `success`. `zap` tardó 1 min 55 s.
- **Positivo:** `zap_tienda` existe; ZAP recorrió 276 direcciones. Marca la
  `Content-Security-Policy` en `/` y `/tienda`. `/a-pedido` figura en el reporte,
  pero en otros avisos, no en ése: no se averiguó por qué.
- **Negativo:** una ruta inventada no aparece, y no se abrió ningún issue.
- **El primer reporte:** ningún aviso alto. Medios: la CSP, la protección contra
  que metan la tienda en otra página, y `Sub Resource Integrity`. El resto son
  cabeceras de prioridad baja e informativos.
- **Dependabot:** 204 en las alertas; encontró `uuid` en `functions/` y abrió
  solo un pull request que sube `firebase-admin` de 13 a 14. En su corrida
  (`49007067994`), `sonar` dio `skipped`, como se esperaba, y los otros cinco
  `success`.
- **Lo que ZAP no ve así:** `Strict-Transport-Security`, porque en el runner la
  tienda va por `http`. Eso se mira en producción.

**Ojo con el CD** ([ADR 019](019-cd-de-la-tienda.md)): publica sólo si el CI
entero da `success`. Si `zap` no puede bajar su imagen, frena un deploy; se
vuelve a correr el job.

## Enmienda (2026-12-12): las cabeceras simples

Agus aprobó agregarlas. Carril B, en `apps/tienda/next.config.ts`, para todas las
rutas: `Strict-Transport-Security` (un año, sin `includeSubDomains` ni `preload`:
alcanzarían a subdominios que todavía no existen), `X-Content-Type-Options`,
`X-Frame-Options: DENY`, `Referrer-Policy` y `Permissions-Policy` (cámara,
micrófono y ubicación, que la tienda no usa). Se fue `X-Powered-By`.

**No entraron** las `Cross-Origin-*` que ZAP marca como bajas: pueden romper la
ventana de un login o de un pago. Se miran con el checkout.

- **Costo en cuota de Firebase:** cero.
- **Verificado en `next dev`** con `curl -I`: las cinco salen en `/`, `/tienda`,
  `/a-pedido`, un ícono y un 404, y `X-Powered-By` no está. Control de que
  antes faltaban: producción, el mismo día.
- **ZAP** (corrida `49014991813` sobre `fc29436`, los seis jobs en `success`): se
  fueron los avisos de `X-Frame-Options`, `X-Content-Type-Options`,
  `Permissions-Policy` y `X-Powered-By`. Quedan la CSP, `Sub Resource Integrity`
  y las `Cross-Origin-*`.
- **Canal de prueba:** sirve `fc29436` con las cinco cabeceras en las tres
  páginas; producción, sin aprobar, sigue sin ellas (control negativo).
  Renderizado en el navegador integrado a 800 px: `/`, `/tienda` y `/a-pedido`
  sin imágenes rotas (18 de Commons) ni errores de consola, y la portada y
  `/a-pedido` iguales a producción.
- **Producción**, aprobada por Agus el mismo día (corrida del CD `49015162689`):
  `verificar_release.sh` sin fallos sobre `fc29436`; las cinco cabeceras en las
  tres páginas y en un 404, sin `X-Powered-By`. Renderizadas las tres, sin
  imágenes rotas ni errores de consola, y el carrito suma la caja.
- **No se verificó:** un teléfono ni Safari.

## Enmienda (2026-12-12): ZAP sale de `ci.yml`

Corre en `.github/workflows/zap.yml`, sólo si cambió la tienda
([ADR 020](020-lo-barato-primero-en-el-ci.md)). Deja de valer el "Ojo con el CD" de
arriba: si ZAP no puede bajar su imagen, ya no frena un deploy.

## Abierto

- **La `Content-Security-Policy`** (pendiente en el [índice](../../_index.md)).
  Hasta que entre, ZAP la marca en cada corrida.
- **Que ZAP frene**, o qué avisos se ignoran: Agus lo decide con el primer
  reporte a la vista.
- **La gestión queda sin Dependabot**: `apps/gestion/pubspec.lock` no está en el
  repo. Generarlo pide el Flutter nuevo (pendiente en el índice) o el CI.
- **Un escaneo que ataca**, sólo contra el emulador, cuando exista el checkout.
