# ADR 003 — La tienda: Next.js App Router, CSS Modules y GSAP + Lenis, sin 3D pesado

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** Agus

## Contexto

Zuco tiene tienda propia. Según el contexto de negocio (`docs/privado/`, no
versionado), el público llega en buena parte desde el scroll de Instagram y
TikTok, y el maquetado se cerró el 2026-12-08. En la UI de Zuco mandan las
skills `zuco-paginas` y `zuco-refinar` ([ADR 006](006-trabajo-con-claude.md)).

## Decisión

| Qué | Decisión |
|---|---|
| Framework | **Next.js con App Router y TypeScript**, en `apps/tienda`, **sin `src/`** |
| Estilos | **CSS Modules**, con las variables (tokens) en `globals.css`. Los valores salen de `zuco-paginas` |
| Animación | **GSAP + Lenis** |
| Paquetes | **npm** |
| Hosting | App Hosting ([ADR 002](002-firebase-backend-y-hosting.md)) |
| Idioma | español rioplatense, sin i18n ([ADR 005](005-solo-espanol-rioplatense.md)) |

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Shopify o Tiendanube | La tienda es propia. |
| 3D pesado, tipo Unity o WebGL | Nada que pida GPU. En palabras de Agus: "no hace falta un Unity para una tienda". |
| Tailwind | `zuco-paginas` pide CSS Modules. |
| Vercel | El hosting es Firebase ([ADR 002](002-firebase-backend-y-hosting.md)). |
| `high-end-visual-design` y `redesign-existing-projects` | Bloqueadas en el proyecto: en la UI mandan `zuco-paginas` y `zuco-refinar` ([ADR 006](006-trabajo-con-claude.md)). |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** lo que lea cada render SSR. Se cuenta en
  [ADR 002](002-firebase-backend-y-hosting.md) (hoy, TODO(dato)). GSAP y Lenis
  corren en el navegador: cero lecturas.
- **RAM** (7,9 GB en total; 2 GB libres el 2026-12-09): `next dev` y
  `next build` **sin medir** en esta máquina. Se miden con el esqueleto, antes
  de correr otra cosa al lado.

## Cómo se verifica

Con el esqueleto hecho:

- **Positivo:** `grep -E '"(next|gsap|lenis)"' apps/tienda/package.json`
  devuelve las tres dependencias.
- **Negativo:** `grep -E '"(tailwindcss|three|@react-three/fiber)"' apps/tienda/package.json`
  no devuelve nada; `ls apps/tienda/src` falla; `git ls-files | grep -E 'yarn\.lock|pnpm-lock'`
  no devuelve nada.
- **Lo que lo sostiene después:** la regla de guardia `colores-de-tokens`, que
  entra cuando `globals.css` tenga tokens ([índice](../../_index.md)).

## ⚠️ EXTRAPOLADO

En bouquet, cuatro procesos de Node levantados para mirar algo que el diff ya
probaba trabaron la máquina. Por eso la RAM se mide antes de prohibir o de
permitir.
