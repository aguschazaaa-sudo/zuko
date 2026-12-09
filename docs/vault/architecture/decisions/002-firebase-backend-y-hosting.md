# ADR 002 — Firebase de backend y de hosting: la tienda en App Hosting y la gestión en Hosting

- **Fecha:** 2026-12-09
- **Estado:** aceptada · **dos verificaciones abiertas** (ver "Lo que falta
  verificar")
- **Decide:** Agus

## Contexto

Agus domina Firebase (contexto de negocio en `docs/privado/`, no versionado).
La tienda necesita SSR ([ADR 003](003-stack-de-la-tienda.md)), un backend para
cobrar ([ADR 004](004-contrato-de-cobros.md)) y un lugar privado para los
comprobantes. **El proyecto de Firebase todavía no existe.**

## Decisión

- **Backend en Firebase**, en todo lo que sea compatible: Firestore, Storage,
  Cloud Functions, y Auth para quien administra (lo pide
  [ADR 004](004-contrato-de-cobros.md): los comprobantes son sólo para admin).
- **Hosting en Firebase:**

  | App | Dónde | Por qué |
  |---|---|---|
  | `apps/tienda` | **App Hosting** | Next.js con SSR |
  | `apps/gestion` (cuando exista) | **Firebase Hosting** | panel interno |

- **Deploy:** Claude pregunta antes (`ask`). La intención es CI/CD con GitHub
  Actions apenas haya repo. Los comandos y el orden están en
  [workflows](../../workflows.md).
- **Se decide al crear el proyecto, y no se cambia después:**
  - el **nombre y el ID** del proyecto — TODO(dato). El ID es para siempre;
  - la **ubicación de Firestore** — TODO(dato). Tampoco se cambia;
  - la **región de App Hosting** — TODO(dato).

## Lo que falta verificar

Se destraba al crear el proyecto, **antes del primer deploy**:

1. **¿App Hosting pide plan Blaze?** Si es así, el proyecto pasa a Blaze antes
   del primer deploy de la tienda, y eso dispara `presupuesto` y el número de
   este ADR ([índice](../../_index.md)).
2. **¿Construye desde una rama de GitHub?** Si es así, el deploy de la tienda
   **reconstruye desde el HEAD** de esa rama. Y si los rollouts automáticos
   están prendidos, **un push a la rama viva es un deploy**, aunque el cambio
   sólo haya tocado documentación.

## Por qué entra `_pendiente_deploy.md`

El deploy arrastra todo lo mergeado, no sólo tu cambio. Si App Hosting
construye desde la rama (punto 2), cada rollout se lleva lo que haya en el
HEAD: un cambio de carril E que se mergeó sin deploy propio viaja **de
polizón** en el próximo rollout, aunque lo dispare otra persona por otro
motivo. Por eso [`_pendiente_deploy.md`](../../_pendiente_deploy.md) entra hoy,
antes del primer commit, y quien despliega lo lee primero.

Si la verificación diera que App Hosting no construye desde la rama, el archivo
**se queda igual**: `firebase deploy` (reglas, functions, Hosting) publica lo
que hay en la copia de trabajo, y eso también incluye lo que mergearon otros.
Cambiaría la redacción de esta sección, no la regla.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Vercel | El hosting es Firebase (Agus, 2026-12-09). La tienda y su backend quedan en el mismo proyecto y con la misma CLI. |
| Shopify o Tiendanube | La tienda es propia ([ADR 003](003-stack-de-la-tienda.md)). Con una plataforma así, el backend y el cobro serían los de ella. |

## Costo en el recurso escaso — campo obligatorio

**Cuota de Firebase: sin medir — TODO(dato).** Todavía no se sabe si el
proyecto será Spark o Blaze (depende del punto 1). La cuenta que hay que hacer
cuando se pueda:

```
lecturas de Firestore por render × renders por día = N/día
contra la cuota diaria de lecturas sin cargo
```

- Factor conocido: unos 15 productos al lanzar (contexto de negocio).
- Factor desconocido: visitas por día — TODO(dato).
- La cuota sin cargo de lecturas se lee en la documentación de Firebase al
  crear el proyecto, con el enlace, y se escribe acá. No se pone de memoria.
- La trampa: una lectura **por visitante** escala con el tráfico; una **por
  cambio del catálogo**, no. Cómo cachea la tienda se decide con este número.

**RAM:** nada de esto corre en la máquina, salvo los emuladores. Sin medir:
se miden antes de dejarlos corriendo al lado de `next dev`.

**Minutos de CI:** no escasean en un repo público (a verificar,
[ADR 007](007-repo-publico.md)).

## Cómo se verifica

- **El proyecto existe:** `firebase projects:list` lo muestra con el ID elegido
  (positivo); un ID inventado no aparece (negativo).
- **Blaze:** en la consola de Firebase, la sección de uso y facturación.
- **La rama:** con App Hosting conectado, un commit canario a la rama viva
  dispara un rollout que muestra ese commit (positivo); un push a otra rama no
  dispara nada (negativo).
- **Lo publicado:** con `verificar_release.sh` y el agente `auditor-produccion`,
  que entran con el primer deploy a una URL pública.

## ⚠️ EXTRAPOLADO

- **Región:** en bouquet (septiembre de 2026), App Hosting no tenía región en
  Sudamérica, y la ubicación de Firestore no se podía cambiar después. Se
  revisa al crear el proyecto.
- **El polizón:** en PadelPunilla, un deploy de UI publicó un botón "Borrar mi
  cuenta" mergeado días antes, que llamaba a una función que no existía.
