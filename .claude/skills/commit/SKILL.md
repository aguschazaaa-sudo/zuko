---
name: commit
description: Preparar y hacer un commit — stage explícito, sin versión hasta que haya producción, mensaje en español que dice qué y por qué, leyendo el diff en conversación. Usar al cerrar cualquier tarea que haya tocado archivos. NO es el último paso.
---

# commit

## Por qué existe esto (NO REVERTIR)

En un proyecto anterior esta skill reemplazó a un **watcher de auto-commit**
cableado como hook. Una sesión se cortó a mitad de escritura, `.git/index` quedó
en bytes NUL, todos los auto-commits siguientes fallaron **en silencio**, y se
perdieron **~5 días de trabajo** sin commitear.

De ahí la regla: **ningún hook escribe git, nunca.** Commitear es una acción en
conversación, con el diff a la vista, porque la única defensa contra un commit
que no querías es que alguien lo haya mirado.

Si alguna vez parece cómodo automatizar esto: el cadáver está arriba.

## Esto NO es el último paso

Un cambio commiteado no es un cambio entregado. Después vienen **deploy** y
**verificar** ([workflows](../../../docs/vault/workflows.md)). Durante cinco
meses un proceso terminó en "commit" y produjo, de forma fiable, commits sin
deploys.

**Al terminar, decí cuál es el próximo paso del carril, con nombre.**

## El procedimiento

1. **`git status` y `git diff`.** Leelos. Si aparece algo que no reconocés,
   pará y preguntá: no lo stagees "por las dudas". Puede ser de otro agente
   trabajando en paralelo.
2. **Stage explícito**, por ruta. `git add -A` es cómodo el día que funciona y
   caro el día que arrastra un `.env`. **Nunca `git add -f`**: lo ignorado
   está ignorado por algo. `docs/privado/` y los `.env` no se publican, y el
   repo va a ser público
   ([ADR 007](../../../docs/vault/architecture/decisions/007-repo-publico.md)).
3. **Versión.** Hoy, **ninguna**: Zuco no tiene producción, y no se toca ningún
   campo `version`. Desde el primer deploy a una URL pública, **semver**:
   - patch: fix, doc, refactor sin cambio observable
   - minor: capacidad nueva
   - major: se rompe un contrato

   Dónde vive el número (el manifiesto de cada app, un tag o los dos) se decide
   ese día, con su ADR.
4. **Mensaje, en español rioplatense.** El asunto es `tipo(área): qué`:
   - **tipo**, el de Conventional Commits: `feat`, `fix`, `docs`, `refactor`,
     `test`, `chore`. Es infraestructura, y la infraestructura va en inglés
     ([ADR 005](../../../docs/vault/architecture/decisions/005-solo-espanol-rioplatense.md));
   - **área**, el territorio que toca: `tienda`, `gestion`, `functions`,
     `reglas`, `vault`, `hooks`, `claude`
     ([ADR 001](../../../docs/vault/architecture/decisions/001-forma-del-monorepo.md));
   - **qué**, qué cambió y dónde, en español.

   ```
   feat(tienda): ficha de producto con las cuatro poses
   fix(functions): el aviso duplicado de Mercado Pago ya no crea dos pedidos
   docs(vault): ADR del envío
   chore(claude): freno de OpenSpec después de update
   ```

   El cuerpo dice **por qué**, sólo si el porqué no está en el diff. En el
   carril B, la decisión va acá: no tiene ADR. Y va lo que contestaste abajo,
   en "¿qué atajo tomé?", si no fue "ninguno": Agus casi no lee código, pero
   lee esto.
5. **Commit.** Sin `--no-verify`. Si un hook de git falla, se arregla la causa.

`git push` no es parte de esta skill: pide permiso, y un push a la rama viva
puede disparar un rollout de la tienda (a verificar, ver
[workflows](../../../docs/vault/workflows.md), carril E).

## Antes de dar la tarea por cerrada

- **¿Qué atajo tomé, qué no verifiqué?** Contestalo por escrito, aunque sea
  "ninguno". Sin la pregunta, un agente no lo cuenta; con ella, sí.
- ¿Corriste el `cazador-de-puertas`? Lo que nadie puede abrir no está entregado.
- ¿`docs/vault/` al día? Skill `post-task-doc`: decisión → ADR; estado →
  `docs/vault/_index.md`, tope 5.
- ¿Qué carril era? **E** → el tripwire de [workflows](../../../docs/vault/workflows.md)
  y el polizón en `docs/vault/_pendiente_deploy.md`. **A, B, D** → faltan deploy
  y verificación.
