---
name: post-task-doc
description: Actualizar docs/vault después de una tarea — decisión al ADR, estado al _index.md con tope 5, pendientes con fecha y disparador, polizones del carril E. Usar antes de commitear.
---

# post-task-doc

Corre **siempre**, y ese es todo su valor. Una skill que corre en cada tarea
moldea el proyecto; una que corre cuando alguien se acuerda, no.

## Dónde va cada cosa

Todo vive en `docs/vault/`, en español rioplatense, con **enlaces markdown
relativos y sin wikilinks**
([ADR 006](../../../docs/vault/architecture/decisions/006-trabajo-con-claude.md)).

| Qué escribiste | Dónde va |
|---|---|
| Una **decisión**, con lo que se descartó | un ADR nuevo en [`architecture/decisions/`](../../../docs/vault/architecture/decisions/), con el número que sigue al último |
| El **estado** del proyecto | [`_index.md`](../../../docs/vault/_index.md), "Últimas entradas" — **tope 5** |
| Lo que sale del índice por el tope | [`changelog/_log.md`](../../../docs/vault/changelog/_log.md), al final |
| Un término del negocio | [`domain/glossary.md`](../../../docs/vault/domain/glossary.md), con su nombre en el código |
| Algo que quedó pendiente | `_index.md`, "Pendientes con disparador" — **con fecha y disparador** |
| Una pieza del sistema de IA que todavía no entra | `_index.md`, "Piezas del sistema de IA que todavía no entraron", con su disparador |
| Un cambio de carril E | una línea en [`_pendiente_deploy.md`](../../../docs/vault/_pendiente_deploy.md), con el formato de [workflows](../../../docs/vault/workflows.md) |
| Cómo se trabaja: carriles, deploy, lista blanca | [`workflows.md`](../../../docs/vault/workflows.md) |
| Lo que el código hace de verdad | `_verdad.md`, **generado, nunca a mano**. Todavía no existe: entra con CI (disparador en el índice) |

## Las tres reglas

**1. `_index.md` es un dashboard, no un log.** La sexta entrada se mueve a
`changelog/_log.md`, que es append-only: se agrega al final, lo escrito no se
edita, y si algo resultó falso va una entrada nueva que lo corrige. En un
proyecto anterior el índice creció a ~15 entradas de 20 líneas y se leía entero
en cada sesión: el archivo más caro del repo en tokens, y las entradas 6 a 15
casi nunca cambiaban una decisión.

**2. Todo pendiente lleva fecha y disparador.** Sin eso miente por construcción:
describe el momento T y nadie tiene el trabajo de volver en T+1. En Zuco va como
fila de la tabla: `| 2026-12-09 | qué falta | se destraba cuando… |`.

**3. Un número que se puede calcular no se escribe a mano.** Conteos de tests,
listas de rutas, "N features": se calculan o no se escriben. El que se escribe,
vence.

## Lo que no se escribe

- **Datos del negocio inventados.** Sólo la parte 1 del contexto de negocio
  (`docs/privado/`, no versionado) es un hecho. Lo que falta se escribe
  `TODO(dato)`.
- **Nada copiado de `docs/privado/`.** El repo va a ser público
  ([ADR 007](../../../docs/vault/architecture/decisions/007-repo-publico.md)):
  el vault remite al contexto de negocio, no lo copia.

## Antes de escribir "completa", "desplegado" o "funciona"

**Grepeá y auditá.** Que una clase exista no prueba que alguien la abra; que una
página exista no prueba que haya una ruta. Un vault declaró cuatro veces una
feature entregada que no tenía puerta — una decía *"59/59 completa"*. Para
"desplegado", auditá producción, no este archivo.

## Campos obligatorios de un ADR

Fecha · estado · quién decide · qué decide · **qué se descartó y por qué** ·
**costo en el recurso escaso** · cómo se verifica, con control positivo y
negativo · `⚠️ EXTRAPOLADO` si viene de otro proyecto y no está validado acá ·
y si codifica algo que costó: **"Por qué existe esto (no revertir)"**, con la
fecha y el daño.

**El recurso escaso de Zuco son dos**, y el costo va contra los dos:

- **La cuota de Firebase.** Spark o Blaze, sin medir: `TODO(dato)` hasta que se
  cree el proyecto
  ([ADR 002](../../../docs/vault/architecture/decisions/002-firebase-backend-y-hosting.md)).
  Lecturas, escrituras, invocaciones o almacenamiento por operación, por día.
- **La RAM de la máquina:** 7,9 GB en total, ~2 GB libres medidos el
  2026-12-09. Lo pesado se mide antes de correrlo acá.

Si el costo es cero, se escribe "cero" y por qué; no se omite. Si todavía no se
puede medir, se dice qué falta para medirlo.
