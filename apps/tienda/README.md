# Zuco · tienda

La tienda pública de Zuco: Next.js con App Router, CSS Modules y GSAP + Lenis
([ADR 003](../../docs/vault/architecture/decisions/003-stack-de-la-tienda.md)).
Se publica en Firebase App Hosting
([ADR 002](../../docs/vault/architecture/decisions/002-firebase-backend-y-hosting.md)).

- **No se compila ni se testea en la máquina de Agus:** `next build`, el lint y
  los tests corren en CI
  ([ADR 008](../../docs/vault/architecture/decisions/008-esqueleto.md)).
- El sistema visual (paleta, tipografías, recursos del castor) está en la skill
  `zuco-paginas`; los tokens, en `app/globals.css`.
- `AGENTS.md` apunta a la documentación de Next que trae el paquete instalado,
  en `node_modules/next/dist/docs/`.
