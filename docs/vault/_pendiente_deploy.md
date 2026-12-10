# Pendiente de deploy — los polizones

> **Quien despliega lee este archivo PRIMERO.** El deploy reconstruye desde el
> HEAD: arrastra todo lo mergeado, no sólo tu cambio. Acá está lo que viaja con
> vos sin que lo hayas pedido.
>
> Una línea por cambio que se mergeó sin deploy propio (carril E, o un B que
> todavía no salió). **Al desplegar, se mueven al changelog** con el id del
> deploy que se las llevó. Un archivo vacío es la buena noticia.
>
> Por qué existe en Zuco, y qué falta verificar:
> [ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md), sección
> "Por qué entra `_pendiente_deploy.md`". El formato de cada línea está en
> [workflows](workflows.md), carril E.

```
AAAA-MM-DD · <commit> · <carril> · <ruta o resumen>
  → viaja en el próximo deploy de: <objetivo> | ninguno (no se empaqueta)
```

---

<!-- las líneas van debajo -->

```
2026-12-09 · (commit inicial) · E · arranque del sistema de IA: CLAUDE.md, .claude/, docs/vault/, scripts/, openspec/
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · cd2d74b · B · firestore.rules, storage.rules, firestore.indexes.json (reglas cerradas del todo)
  → viaja en el próximo deploy de: reglas e índices (workflows, paso 1)
2026-12-09 · cd2d74b · B · functions/ (plantilla oficial, sin ninguna function exportada)
  → viaja en el próximo deploy de: functions (paso 2)
2026-12-09 · cd2d74b · B · apps/tienda (página provisoria "Estamos armando la tienda.")
  → viaja en el próximo deploy de: la tienda, App Hosting (paso 3a)
2026-12-09 · cd2d74b · B · apps/gestion (Flutter web, pantalla de inicio)
  → viaja en el próximo deploy de: Hosting, compilada por CI/CD (paso 3b)
2026-12-09 · cd2d74b · B · firebase.json
  → viaja en el próximo deploy de: cualquiera de los anteriores (lo lee la CLI)
2026-12-09 · cd2d74b · E · .github/workflows/ci.yml (el CI, que no despliega)
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · (el commit que sigue a cd2d74b) · E · docs/vault: ADR 009 (propuesta), índice y hashes de este archivo
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · 82725aa · B · apps/gestion (material_ui en lugar de material.dart; pubspec con sdk ^3.13.0)
  → viaja en el próximo deploy de: Hosting (paso 3b)
2026-12-09 · 82725aa · E · .github/workflows/ci.yml (Flutter fijo en 3.50.2), .claude/settings.json (deny), CLAUDE.md, apps/tienda/CLAUDE.md
  → viaja en el próximo deploy de: ninguno (no se empaqueta; apps/tienda/CLAUDE.md es instrucción para Claude, no lo lee Next)
2026-12-09 · (el commit que sigue a 82725aa) · E · docs/vault: el CI en verde, cerrado en el índice y el ADR 008
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · (el commit que sigue a 79bfd76) · B · apps/tienda: marca/ (assets importados), public/marca/video/ (la órbita), favicons en app/ (favicon.ico, icon.svg, apple-icon.png) y la página provisoria con el logo y Zúko (app/page.tsx y page.module.css)
  → viaja en el próximo deploy de: la tienda, App Hosting (paso 3a). Build en verde en CI (corrida 48440344919); sin mirar renderizada (ADR 010)
2026-12-09 · (el commit que sigue a 79bfd76) · E · .github/workflows/ci.yml (el paso de verificar_marca), scripts/verificar_marca.sh, la regla asomado-roto en scripts/hooks/guardia.reglas.sh, las skills zuco-paginas y zuco-refinar (y .claude/skills/CAMBIOS.md), CLAUDE.md, docs/vault: ADR 010 y el índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · (el commit que sigue a 48900a7) · E · docs/vault: ADR 011 (productos, stock y pedidos, aceptado), enmiendas al ADR 004, glosario, workflows (carril D) e índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
```

Nada de esto se puede desplegar hoy: **todavía no hay proyecto de Firebase**
([índice](_index.md), pendientes). Las líneas B quedan acá, sin deploy propio,
hasta que exista; el primero que despliegue se las lleva todas juntas, y las
pasa al changelog con el id de ese deploy.
