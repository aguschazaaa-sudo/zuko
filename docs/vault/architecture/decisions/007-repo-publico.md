# ADR 007 — El repo va a ser público: lo privado y los secretos quedan afuera

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** Agus

## Contexto

Por ahora git es local (rama `main`, todavía sin commits el 2026-12-09). Pronto
pasa a un repo **público** en GitHub. Lo que se commitea hoy se publica mañana,
y con toda su historia.

## Decisión

**Queda fuera del repo.** Ya está en `.gitignore`:

| Qué | Por qué |
|---|---|
| `docs/privado/` | Contexto de negocio para Claude, con datos que no son públicos. Desde el vault se remite a él como "contexto de negocio en `docs/privado/` (no versionado)". |
| `.env` y `.env.*` (salvo `.env.example`) | Secretos, como el token de Mercado Pago. |
| Cuentas de servicio de Firebase | Dan acceso de administrador al proyecto. |
| `.claude/settings.local.json` y el estado de sesión de los hooks | Son de la máquina, no del proyecto. |
| Skills de terceros | Se declaran y se restauran; no se commitean. |

Y además:

- **El vault no copia el contexto privado.** No lleva datos personales ni
  hipótesis. Lo que falta y no es público se escribe `TODO(dato)` o se remite al
  contexto de negocio.
- **Los secretos de producción** (el token de Mercado Pago, entre otros) viven
  en el gestor de secretos de Firebase / Google Cloud, cargados con la CLI.
  Nunca en un archivo del repo ([ADR 004](004-contrato-de-cobros.md), regla 5).
- **La configuración web de Firebase no es un secreto**: la `apiKey` del
  cliente es pública por diseño. Lo que protege los datos son `firestore.rules`
  y `storage.rules`, que también van a ser públicas: la seguridad no puede
  depender de que nadie las lea.
- **Un secreto que se commiteó una vez queda en la historia**, aunque después se
  borre el archivo: se rota, no se borra.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Versionar `docs/privado/` | El repo va a ser público. |
| Ordenar esto cuando exista el repo | Lo que se commitee antes viaja en la historia el día que el repo se haga público. |
| Secretos en un `.env` commiteado o en variables `NEXT_PUBLIC_*` | Serían públicos desde el primer push. |

## Costo en el recurso escaso — campo obligatorio

- **Minutos de CI:** no escasean en un repo público. **A verificar** cuando
  exista el repo, en la documentación de GitHub Actions, con el enlace.
- **Cuota de Firebase y RAM:** cero.

## Cómo se verifica

- **Positivo:** `git check-ignore -v docs/privado/zuco-negocio.md` muestra la
  línea de `.gitignore` que lo ignora (el 2026-12-09 devolvió `.gitignore:12`).
- **Negativo:** `git ls-files | grep -E '^docs/privado/|(^|/)\.env$|service-account|firebase-adminsdk'`
  no devuelve nada.
- **Antes del primer push público, la historia y no sólo el árbol:**
  `git log --all --name-only --format= | grep -E '^docs/privado/|(^|/)\.env$'`
  no devuelve nada, y `git grep -nE 'APP_USR-[0-9]|TEST-[0-9]'` tampoco (así
  empiezan los tokens de Mercado Pago).
