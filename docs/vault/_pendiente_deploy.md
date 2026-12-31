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
2026-12-09 · cd2d74b · B · storage.rules (reglas cerradas del todo)
  → viaja en el próximo deploy de: reglas de Storage (no hay bucket: ADR 019, "Lo que no entra")
2026-12-09 · cd2d74b · B · apps/gestion (Flutter web, pantalla de inicio)
  → viaja en el próximo deploy de: Hosting, compilada por CI/CD (paso 3b)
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
2026-12-09 · (el commit que sigue a 79bfd76) · E · .github/workflows/ci.yml (el paso de verificar_marca), scripts/verificar_marca.sh, la regla asomado-roto en scripts/hooks/guardia.reglas.sh, las skills zuco-paginas y zuco-refinar (y .claude/skills/CAMBIOS.md), CLAUDE.md, docs/vault: ADR 010 y el índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-09 · (el commit que sigue a 48900a7) · E · docs/vault: ADR 011 (productos, stock y pedidos, aceptado), enmiendas al ADR 004, glosario, workflows (carril D) e índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-11 · 2f7f2c1 · E · .github/workflows/ci.yml (job sonar), sonar-project.properties, docs/vault: ADR 014, workflows (lista blanca), índice y changelog
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-11 · aae5626 · E · docs/vault: cómo se verificó SonarQube Cloud (ADR 014 e índice)
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-11 · (el commit que sigue a aae5626) · E · scripts/revisar_sonar.py y su muestra, .github/workflows/ci.yml (autoprueba), CLAUDE.md, docs/vault: ADR 015 e índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-12 · (el commit que sigue a ab5ff34) · E · .github/workflows/ci.yml (job zap, sonar se saltea con Dependabot), docs/vault: ADR 018, nota en el 014, índice y changelog
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-12 · (el commit que sigue a a324914) · B · .github/workflows/ (ci.yml, cd.yml, sonar.yml, zap.yml), scripts/que_revisar.sh, sonar-project.properties, CLAUDE.md, docs/vault: ADR 020 y sus enmiendas
  → viaja en el próximo deploy de: ninguno (no se empaqueta; cd.yml cambia cómo se publica, no qué)
2026-12-12 · (el commit que sigue a 2a6a2eb) · E · scripts/envios/tabla_andreani.py, docs/vault: ADR 021 (propuesta), índice y changelog
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-15 · (sin commitear: cambio backend-de-pedidos) · E · .github/workflows/ci.yml (jobs functions y functions-aislado), scripts/que_revisar.sh, scripts/sincronizar_contratos.sh, packages/contratos, docs/vault: ADR 011 (enmienda), índice, glosario y changelog
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-17 · (commit "permisos del CD, dados") · E · docs/vault: ADR 019 (permisos y APIs dados en Google Cloud) e índice
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
2026-12-17 · (commit "el verificador del backend") · B · .github/workflows/cd.yml (paso "Verificar el backend publicado")
  → viaja en el próximo deploy de: ninguno (no se empaqueta; cd.yml cambia cómo se verifica, no qué se publica)
2026-12-31 · (commit "un solo pipeline") · B · .github/workflows/cd.yml (absorbe ci.yml, sonar.yml y zap.yml), scripts/que_revisar.sh, sonar-project.properties, CLAUDE.md, docs/vault: ADR 023
  → viaja en el próximo deploy de: ninguno (no se empaqueta; cambia cómo se publica, no qué)
```

**2026-12-11:** el proyecto `zuko-3d` existe y la tienda ya se desplegó (rollout
`build-2026-12-11-001`): sus líneas pasaron al [changelog](changelog/_log.md).
Quedan las reglas, las functions y la gestión, que todavía no se desplegaron
nunca. El primero que despliegue cada objetivo se lleva sus líneas y las pasa
al changelog con el id de ese deploy.

**2026-12-11, segundo deploy de la tienda** (App Hosting, desde `f819dc7`,
[ADR 016](architecture/decisions/016-tienda-estantes.md)): `/tienda` pasó a ser
la tienda de estantes. Antes se comprobó que no había nada más de `apps/tienda`
sin desplegar (`git diff --stat cd202f0 HEAD -- apps/tienda` daba vacío) y que
`apps/tienda` no tenía cambios sin commitear. Ninguna línea de arriba es de la
tienda: no se movió ninguna.

**2026-12-11, deploy de la tienda desde `7b488e5`** (App Hosting,
[ADR 016](architecture/decisions/016-tienda-estantes.md), enmienda): `/tienda` después
de la primera devolución de Agus. Antes se comprobó que no había nada más de
`apps/tienda` sin desplegar (`git diff --stat 6b26f04 HEAD~1 -- apps/tienda` daba
vacío) ni sin commitear. Ninguna línea de arriba es de la tienda: no se movió ninguna.

**2026-12-12, deploy de la tienda desde `8c041b6`** (App Hosting,
[ADR 017](architecture/decisions/017-carrito.md)): el carrito en `/tienda`. Antes se
comprobó que era lo único de `apps/tienda` sin desplegar desde `7b488e5`, y que no había
nada sin commitear ahí. Ninguna línea de arriba es de la tienda: no se movió ninguna.
Cuando Agus dice "el channel" habla de esta misma URL: en Firebase Hosting no hay ningún
canal con contenido (mirado ese día).

**2026-12-17, primer deploy del backend desde `0822eba`** (CD `49842521735`, intento 5,
[ADR 019](architecture/decisions/019-cd-de-la-tienda.md)): reglas e índices de Firestore y
las siete functions, en `us-east4`. Sus cuatro líneas pasaron al
[changelog](changelog/_log.md). **La tienda no se republicó en esa corrida**: el paso
"Verificar el backend publicado" falló por un error del propio verificador (arreglado en
`cd.yml`, línea de arriba) y cortó el job antes de "Desplegar".

**2026-12-30, deploy a mano de tres functions desde `c04e522`** (sin CD: el CI estaba trabado,
[ADR 021](architecture/decisions/021-cotizador-de-envio.md)): `crearPedido`, `cotizarEnvio` y
`actualizarAndreani`. Antes se comprobó que producción estaba en `7cd1b5b`, lo último de `main`
antes de ese merge: no viajó nada más, y no se movió ninguna línea. **La tienda no se republicó**:
su `version.txt` sigue diciendo `7cd1b5b`, así que el próximo CD va a volver a publicar el
backend, y es inofensivo.

**2026-12-30, deploy a mano de las nueve functions desde `db6f981` y de la tienda desde `a944b9c`**
(sin CD, [ADR 021](architecture/decisions/021-cotizador-de-envio.md)): canal de prueba y producción.
Con la tienda viajó el PR 6 (`/tienda` lee Firestore), a sabiendas. `version.txt` dice `a944b9c`.
