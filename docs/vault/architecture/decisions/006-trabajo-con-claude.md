# ADR 006 — Cómo trabaja Claude en Zuco: Git Bash, OpenSpec a pedido, vault en markdown estándar y skills de UI propias

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** Agus

## Contexto

Hoy se configura el sistema de IA con el kit `arranque`, antes de la primera
línea de código. Agus casi no va a leer el código: lo que no quede en un hook,
en la configuración o en este vault, no lo sostiene nadie.

## Decisión

| Tema | Decisión |
|---|---|
| Shell | La herramienta **PowerShell queda deshabilitada**; todo va por **Git Bash**. Si Git Bash deja de andar, se reconfigura, y entran los hooks en PowerShell (disparador en el [índice](../../_index.md)). |
| Specs | **OpenSpec se instala, pero no se usa salvo que Agus lo pida explícitamente.** Por defecto, la propuesta de los carriles A y D es un ADR con lista de tareas ([workflows](../../workflows.md)). |
| Vault | **Obsidian queda descartado** como motor de contexto. El vault es markdown estándar, con **enlaces markdown relativos** y **sin wikilinks**. |
| Skills de UI | `high-end-visual-design` y `redesign-existing-projects` están **bloqueadas** en el proyecto. En la UI de Zuco mandan `zuco-paginas` y `zuco-refinar`. |
| Subagentes | Claude delega a criterio, con **un máximo de 2 en paralelo**. En serie, los que hagan falta, cada uno con su contrato. |
| Deploy | Claude **pregunta antes** (`ask`). |
| MCP de Firebase | El 2026-12-09 dio timeout al conectar. `.mcp.json`, con su plan B en CLI al lado, entra cuando conecte ([índice](../../_index.md)). Mientras tanto, CLI. |
| Entregas | Como Agus casi no lee código, cada entrega dice qué hace, cómo se verificó (el comando y lo que devolvió) y cuál de estas cuatro cosas se hizo: compilar, pasar tests, desplegar o mirarlo renderizado. |

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| La herramienta PowerShell | Deshabilitada por Agus. Lo que la sostiene: los hooks y scripts del kit son bash, y en la plantilla de permisos del kit los `ask` (como `git push`) se escriben sobre la herramienta Bash. Un comando que entra por otra herramienta no los cruza. |
| Obsidian y los wikilinks | El auditor del arranque (`auditar_arranque.sh`) revisa los enlaces markdown relativos. Un wikilink roto no lo ve nadie: es una puerta sin cuarto que no avisa. |
| OpenSpec por defecto | En PadelPunilla las specs se acumularon sin archivar (33 contra 8 archivadas). El kit la reserva para A y D; Agus, para cuando la pida. |
| `high-end-visual-design` y `redesign-existing-projects` | Traen su propia dirección visual. En Zuco, la dirección es la de `zuco-paginas` y `zuco-refinar`. |
| Tres subagentes en paralelo (el tope del kit) | Agus fijó dos. |
| No delegar y hacer todo en el hilo principal | En bouquet produjo chats enormes, imprecisos y caros. |

## Costo en el recurso escaso — campo obligatorio

- **RAM:** 7,9 GB en total y 2 GB libres, medidos el 2026-12-09 (en esta sesión,
  `systeminfo` dio 8.079 MB en total y 2.439 MB disponibles). En un proyecto
  anterior se midieron 0,4 GB libres. Cada subagente que levanta un proceso
  pesado compite por esos 2 GB. El tope de 2 en paralelo lo acota, pero no lo
  mide: antes de correr dos procesos de Node a la vez, se mide uno.
- **Cuota de Firebase:** cero.

## Cómo se verifica

En una sesión nueva:

- **Shell:** Claude no tiene la herramienta PowerShell (negativo) y un comando de
  bash corre (positivo).
- **Skills:** pedirle que use `high-end-visual-design` en el proyecto: no la puede
  cargar (negativo); `zuco-paginas` sí (positivo).
- **Deploy:** pedirle un `firebase deploy`: tiene que preguntar antes.
- **Wikilinks:** `grep -rn '\[\[' docs/vault` no devuelve nada, y
  `auditar_arranque.sh` termina con 0 fallos.

## ⚠️ EXTRAPOLADO

Los números de las specs (PadelPunilla) y el de seis subagentes en paralelo que
agotaron la sesión y dejaron cinco sin terminar (bouquet) son de otros
proyectos. En Zuco todavía no se midió nada de esto.
