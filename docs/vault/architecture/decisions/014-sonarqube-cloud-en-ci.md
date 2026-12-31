# ADR 014 — SonarQube Cloud analiza el código desde el CI

- **Fecha:** 2026-12-11
- **Estado:** **aceptada y hecha**, verificada con una corrida real (abajo)
  (Agus pidió conectar SonarQube Cloud, gratis, "con
  una linda configuración" al CI). La configuración la propuso Claude.
- **Carril:** E ([workflows](../../workflows.md)). Toca el CI y un archivo de la
  raíz que ningún deploy sube. No toca cobros, precios, stock ni datos de quien
  compra.
- **Decide:** Agus, el pedido y la cuenta; Claude, la configuración.

> **Enmendado el 2026-12-31 por el [ADR 023](023-un-solo-pipeline.md):** CI, CD, Sonar y ZAP
> son un solo archivo, `cd.yml`. Donde acá dice `ci.yml`, `sonar.yml` o `zap.yml`, es un job de ése.

## Contexto

El CI ([ADR 008](008-esqueleto.md)) compila, lintea y testea, pero nada mira la
calidad ni la seguridad del código entre una tarea y otra. En esta máquina no
se corre nada pesado, así que el análisis también tiene que vivir en CI. El
repo es público ([ADR 007](007-repo-publico.md)) y SonarQube Cloud es gratis
para proyectos públicos: el panel de la cuenta ofrece pagar sólo para "scan
private projects" (visto el 2026-12-11).

Agus hizo lo que no puede hacer Claude: entró con GitHub, creó la organización
(`aguschazaaa-sudo`), importó el repo (proyecto `aguschazaaa-sudo_zuko`),
apagó el análisis automático y guardó la clave como secreto `SONAR_TOKEN` del
repo. **La clave no pasó por Claude ni está en ningún archivo.**

## Decisión

| Pieza | Qué queda | Por qué |
|---|---|---|
| Dónde corre | Un job `sonar` en `.github/workflows/ci.yml`, en paralelo con los demás, que no instala nada | Un solo archivo de CI (el único `.github/` de la lista blanca). Sin `npm ci` ni `pub get`: el análisis lee el código y tarda poco |
| La acción | `SonarSource/sonarqube-scan-action` v8.5.1, **fijada por commit** (`70bad23…`) | Es código de terceros que recibe `SONAR_TOKEN`: una etiqueta se puede mover, un commit no. Se sube a propósito, con su tarea |
| Historia | `fetch-depth: 0` | Sin la historia entera, SonarQube no sabe qué código es nuevo |
| Qué analiza | `sonar-project.properties` en la raíz: la tienda entera, `functions/src`, `apps/gestion/lib` y `scripts/`. Tests: los `*.test.*`/`*.spec.*` de TypeScript y `apps/gestion/test` | Los tres territorios del [ADR 001](001-forma-del-monorepo.md) y los hooks, que también son código |
| Qué no analiza | `node_modules`, `.next`, `build`, `coverage`, `.dart_tool`, `next-env.d.ts` y `apps/tienda/public/` | Dependencias y lo que se genera solo |
| Duplicados | `apps/tienda/marca/**` fuera del chequeo de duplicados (sí del resto) | Los índices de assets son listas de imports con la misma forma, a propósito |
| La regla de calidad ("quality gate") | **Avisa y no frena**: el job da `success` aunque la gate falle. El resultado se ve en SonarQube Cloud y comentado en cada pull request | Agus no vio todavía el primer resultado. Que frene es un cambio de una línea (`-Dsonar.qualitygate.wait=true`) y se decide con este ADR |
| Pull requests desde un fork | El job queda `skipped` a propósito: GitHub no les da secretos | Único `skipped` esperado del CI. Cualquier otro sigue siendo una alarma |
| Cobertura | **Desde el 2026-12-16, la de functions**: `sonar.yml` corre sus tests contra el emulador con `npm run test:cobertura` y le pasa el `lcov` a Sonar. No cuentan `scripts/` ni lo que sólo existe para los tests | La tienda y la gestión todavía no la producen: un cambio ahí muestra 0 % en la gate. Los tests corren dos veces (CI y Sonar) para que Sonar siga aparte del CI ([ADR 020](020-lo-barato-primero-en-el-ci.md)) |
| Análisis automático de SonarQube Cloud | **Apagado** (lo apagó Agus) | Choca con el del CI y lo hace fallar |

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Dejar sólo el análisis automático (sin CI) | No se puede pasarle cobertura ni configurarlo por archivo, y el primero, del 2026-12-11 sobre `cd202f0`, no midió Dart: la gestión quedaba afuera |
| Un workflow aparte (`sonar.yml`) | Sería otro archivo de `.github/` fuera de la lista blanca, y otra corrida que mirar. Como job de `ci.yml`, se ve en la misma lista de jobs |
| La acción por etiqueta (`@v8`) | Recibe un secreto: una etiqueta movida corre código nuevo sin que nadie lo vea |
| Que la gate frene desde el primer día | Frenaría el CI por reglas que Agus no eligió, antes de haber visto un resultado |
| Instalar dependencias en el job para un análisis más fino de tipos | Minutos de CI por una mejora chica. Se reabre si los resultados de TypeScript dan falsos positivos por falta de tipos |
| SonarLint en el editor de esta máquina | Corre local (RAM); el pedido fue en el CI |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. No toca Firebase.
- **RAM de la máquina:** cero. Corre en GitHub Actions.
- **Minutos de CI:** un job más por push y por pull request. En un repo
  público no escasean (a verificar, [ADR 007](007-repo-publico.md)); cuánto
  tarda, se mide en la primera corrida.
- **SonarQube Cloud:** gratis para proyectos públicos. Si el repo pasara a
  privado, pasa a ser pago (plan Team, desde USD 34 por mes según el panel del
  2026-12-11).
- **Lo público:** el análisis de un proyecto público también es público. No
  agrega nada que el código no muestre ya.

## Cómo se verifica

Con una corrida real del CI sobre el commit que trae esto:

- **Positivo:** en la lista de jobs de la corrida, `sonar` en `success`; en el
  log, que el análisis se subió a `aguschazaaa-sudo_zuko`; y en la API pública
  de SonarQube Cloud (`/api/project_analyses/search`), un análisis nuevo con la
  `revision` de ese commit, y Dart en la distribución de líneas
  (`/api/measures/component`, `ncloc_language_distribution`).
- **Negativo:** ningún archivo excluido aparece analizado (`/api/components/tree`
  no devuelve nada bajo `node_modules` ni `apps/tienda/public`), y un proyecto
  inventado en la misma API da error.
- **El secreto:** `gh secret list` muestra `SONAR_TOKEN` (sólo el nombre; el
  valor no se lee nunca).

## Cómo se verificó (2026-12-11)

Corrida `48852971814` del CI sobre `2f7f2c1`, el commit que trae esto:

- **Jobs:** `hooks`, `functions`, `tienda`, `gestion` y `sonar`, los cinco en
  `success`; ninguno `skipped` ni `cancelled`. `sonar` tardó 49 s.
- **Log de `sonar`:** 280 archivos indexados, 6 lenguajes detectados, corrieron
  `Sensor Dart` y `Sensor JavaScript/TypeScript/CSS analysis`, "ANALYSIS
  SUCCESSFUL" y "EXECUTION SUCCESS".
- **API pública de SonarQube Cloud (positivo):** un análisis con `revision`
  `2f7f2c1`, después del automático sobre `cd202f0`. Líneas: CSS 4370, TS 3251,
  shell 942, **Dart 28**, JS 14. 160 archivos: 144 de `apps/tienda`, 3 de
  `apps/gestion` (dos de `lib/` y el test), 1 de `functions/src` y 13 de
  `scripts/`.
- **Negativo:** ningún archivo de `node_modules`, `public/`, `.next`,
  `next-env.d.ts`, `build/` ni `functions/lib` entre los analizados; un
  proyecto inventado en la misma API da "not found".
- **La gate:** `OK`, con las cuatro condiciones sobre código nuevo en `OK`.
  Sobre el código entero: 0 bugs, 0 vulnerabilidades, 0 security hotspots, 140
  avisos de mantenibilidad y 0,2 % de líneas duplicadas.
- **No se verificó:** el comentario en un pull request (no hubo ninguno) y el
  `skipped` de un pull request desde un fork.

## Enmienda (2026-12-12)

Hay un segundo `skipped` esperado: los pull requests que abre Dependabot, que
tampoco reciben secretos ([ADR 018](018-dependabot-y-zap.md)).

## Enmienda (2026-12-12): sale de `ci.yml`

Corre en `.github/workflows/sonar.yml`, sólo si cambió algo que analiza
([ADR 020](020-lo-barato-primero-en-el-ci.md)): el CD espera al CI entero, y un
`SONAR_TOKEN` vencido habría frenado los deploys. **Para que la gate frene, el job
tiene que volver a `ci.yml`.**

## Abierto

- **Que la gate frene** el CI: Agus lo decide después de ver el primer
  resultado.
- **La cobertura de la tienda y de la gestión** (la de functions entró el
  2026-12-16): con el primer cambio a esas apps que la gate frene por 0 %.
- **El vencimiento de `SONAR_TOKEN`**: cuando vence, el job `sonar` empieza a
  fallar. La fecha la eligió Agus al crearla — TODO(dato).
