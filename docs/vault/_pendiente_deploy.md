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
```
