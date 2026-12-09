# ADR 001 — Un monorepo: tienda, gestión, functions y contratos

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** Agus

## Contexto

Zuco arranca sin código. La forma del repo se fija **antes** que los hooks:
las reglas de guardia se escriben contra rutas, y los agentes escritores se
reparten por territorio. Hay tres cosas que se despliegan en Firebase (la
tienda, las functions y las reglas) y una cuarta que viene después (la
gestión).

## Decisión

```
apps/
  tienda/                 la tienda pública — stack en ADR 003
  gestion/                panel interno — entra con disparador
functions/                Cloud Functions en TypeScript
packages/                 contratos TS compartidos — entra con disparador
firebase.json
firestore.rules
firestore.indexes.json
storage.rules
docs/vault/               esta documentación
```

- **`apps/tienda`**: Next.js App Router + TypeScript, sin `src/`
  ([ADR 003](003-stack-de-la-tienda.md)).
- **`apps/gestion`**: el panel interno, **probablemente Flutter** (se confirma
  al crearlo). Entra con disparador, anotado en el
  [índice](../../_index.md).
- **`functions/`**: Cloud Functions en TypeScript.
- **En la raíz**: `firebase.json`, `firestore.rules`, `firestore.indexes.json`
  y `storage.rules`.
- **`packages/`**: contratos TypeScript compartidos. Entra con disparador,
  anotado en el [índice](../../_index.md).
- Los nombres de carpeta siguen [ADR 005](005-solo-espanol-rioplatense.md): lo
  del dominio en español y sin tilde (`gestion`), la infraestructura en inglés
  (`apps`, `functions`, `packages`).

**Queda abierto:** cómo se enlazan las apps con `packages/` (workspaces de npm
u otra cosa). Se decide con el esqueleto, que es la primera tarea después del
arranque.

> **Enmienda 2026-12-09 (esqueleto, [ADR 008](008-esqueleto.md)).**
> - **`apps/gestion` entró con el esqueleto**, por decisión de Agus y no por su
>   disparador original (la primera pantalla para alguien de adentro). Es
>   **Flutter web**: queda confirmado lo que acá figuraba como "probablemente".
>   El descarte "`apps/gestion` desde el día 1" de abajo quedó superado.
> - **Lo que seguía abierto se cerró por ahora:** nada de workspaces de npm;
>   cada paquete con su `package-lock.json`. Se vuelve a decidir cuando entre
>   `packages/`, que sigue con su disparador.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| `packages/` desde el día 1 | Un paquete sin dos consumidores es una pieza que nadie usa ni mantiene. Entra el día que dos territorios necesiten el mismo contrato (regla del kit: mínimo el día 1, cada pieza con su disparador). |
| `apps/gestion` desde el día 1 | Lo mismo: en un sistema sin código no hay nada que gestionar todavía. |
| Los archivos de Firebase adentro de una app | La CLI lee `firebase.json` desde la raíz: un solo `firebase deploy` ve reglas, índices, functions y hosting, en el orden de [workflows](../../workflows.md). |
| Otras formas (por ejemplo, un repo por app) | No consta que se hayan discutido el 2026-12-09. TODO(dato): si Agus descartó alguna, va acá con su porqué. |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. La forma del repo no lee ni escribe nada.
- **RAM** (7,9 GB en total; 2 GB libres medidos el 2026-12-09): un monorepo
  invita a levantar todo junto (`next dev`, emuladores, Flutter). **Sin medir
  todavía:** se mide proceso por proceso con el esqueleto, antes de correr dos
  a la vez.
  **Enmienda 2026-12-09:** ya no se mide: Agus decidió que acá no se compila ni
  se testea ([ADR 008](008-esqueleto.md)). Lo pesado va a CI.

## Cómo se verifica

Después del esqueleto:

- **Positivo:** `git ls-files | cut -d/ -f1 | sort -u` lista `apps`,
  `functions`, `docs` y los archivos de Firebase de la raíz.
- **Negativo:** `ls apps/tienda/src` falla (sin `src/`), y `packages/` no
  existe hasta que se cumpla su disparador.

**Resultado (2026-12-09), comprobado leyendo el árbol, no con `git ls-files`:**
el esqueleto todavía no está commiteado, así que `git ls-files` no lo ve. Con
glob sobre el disco están `apps/tienda`, `apps/gestion`, `functions/`, `docs/`,
`firebase.json`, `firestore.rules`, `firestore.indexes.json` y `storage.rules`
(positivo); `apps/tienda/src` y `packages/` no existen (negativo).
**Pendiente:** repetir el comando exacto con `git ls-files` después del commit.

## ⚠️ EXTRAPOLADO

La forma es la de bouquet (`apps/`, `functions/`, `packages/` de contratos),
una tienda anterior armada con el mismo método. Allá funcionó con Next.js,
Flutter y Firebase; acá todavía no se probó.
