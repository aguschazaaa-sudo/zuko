# ADR 009 — Un freno medido para el hilo principal que escribe solo, y un contrato de subagente que no se reescribe cada vez

- **Fecha:** 2026-12-09
- **Estado:** **propuesta**: la IA propone y Agus aprueba (plataforma y proceso)
- **Decide:** Agus

## Contexto

En la sesión del esqueleto ([ADR 008](008-esqueleto.md)), el hilo principal
escribió solo **8 archivos de producto y configuración** (las dos reglas,
`firestore.indexes.json`, `firebase.json` y cuatro de `functions/`), y además
corrió `npm install` y `tsc`. Todo eso antes de que Agus lo frenara: "no quiero
que encares algo tan grande solo". La regla estaba escrita tres veces:
`CLAUDE.md` ("Cuándo delegar"), [workflows](../../workflows.md) (carril A: "un
subagente nuevo por tarea") y la memoria de Claude.

**Por qué no alcanzó:** Claude trae de fábrica una instrucción de no lanzar
subagentes salvo que se los pidan, y le ganó a `CLAUDE.md`. Es el mismo patrón
que el kit ya documentó: "lo que no está en un hook, no está".

En la misma sesión aparecieron otros dos errores de delegación, de los que
tampoco protegía ningún mecanismo:

- **Contratos reescritos a mano cada vez:** a uno le faltó "no compilar" y
  corrió `next build`; hubo que frenarlo con un mensaje.
- **Esperas sin tope:** un subagente abrió doce esperas sobre la misma
  instalación, cada una consultando `tasklist` cada 10 s.

## Decisión propuesta

### 1. Hook `orquestador` (PreToolUse sobre Edit|Write): frena al hilo principal, no a los subagentes

- **Cuenta** los archivos distintos que escribe el **hilo principal** (el input
  del hook no trae `agent_id`; `es_subagente` ya existe en `_comun.sh`) fuera
  de `docs/`, de la memoria y del markdown de la raíz. Lleva el conteo en
  `.claude/.orquestador-escritos`, que se ignora en git y se borra al empezar
  la sesión, igual que la bandera del gate.
- **Al tercer archivo distinto, bloquea**, con la causa y la salida: "el hilo
  principal ya escribió N archivos de código en esta sesión. Una tarea así va
  por subagentes con contrato (`CLAUDE.md`, 'Cuándo delegar'). Si es una
  corrección chica de verdad, la salida manual es crear
  `.claude/.hilo-escribe-ok` y decirle a la persona por qué".
- **El tope es 2** para que una corrección de carril B (un texto, una línea) siga
  saliendo del hilo sin ceremonia. Con este tope, en la sesión del esqueleto
  el hook habría frenado en `firestore.indexes.json`, el tercer archivo.
- **No escribe git.** Su único estado es el archivo del conteo.
- **Controles en `probar_hooks.sh`:**
  - positivo: el tercer archivo del hilo, bloqueado;
  - negativo: el tercer archivo de un subagente pasa; un `.md` de `docs/`
    pasa; con la bandera manual, pasa.

### 2. Skill `contrato`: la plantilla de subagente, una sola vez

Un `.claude/skills/contrato/SKILL.md` con el molde que el hilo copia y completa:

1. Leer `docs/vault/_index.md` y el ADR antes de escribir (por el gate).
2. **Las reglas de la máquina, fijas en el molde y no a criterio**:
   - no compilar, ni testear, ni lintear (ADR 008);
   - **una sola espera por proceso largo, sin loops de sondeo**;
   - las instalaciones no se cortan a mitad de camino.
3. Entrega, cómo se verifica (un comando) y qué no toca.
4. Cómo reporta: quién abre lo nuevo, la salida de la verificación, qué atajo
   tomó y qué no verificó. BLOQUEADO también vale.

Es el mismo molde que `.claude/agents/_escritor.md` del kit, pero para el
**prompt**, que es lo que el hilo reescribe a mano cada vez.

### 3. Una línea en `CLAUDE.md` que nombra el conflicto

En "Cuándo delegar": "Delegar no se pregunta: en este repo, `CLAUDE.md` le gana
al default de Claude de no lanzar subagentes. Una tarea de más de una fase
arranca, desde el primer mensaje, con la lista de fases y sus contratos". Sin
el hook es otro prompt; con el hook, explica por qué bloqueó.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Sólo reforzar el texto de `CLAUDE.md` | Ya estaba escrito tres veces y no alcanzó (la sesión del esqueleto lo midió) |
| Prohibir que el hilo escriba cualquier código | Una corrección de una línea pasaría a costar un subagente. El tope 2, con la salida manual, deja eso sin fricción |
| Contar líneas en lugar de archivos | Una tarea grande se reconoce por cuántos lugares toca, no por cuánto texto escribe. Con líneas, ocho archivos chicos (como esta vez) no habrían llegado al tope |
| Un hook sobre `Bash` para frenar `npm install` en el hilo | Instalar no es escribir código, y el permiso `deny` ya frena compilar y testear (ADR 008). Se revisa si vuelve a pasar |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero.
- **RAM y tiempo:** un hook de bash más por cada Edit/Write, que lee y escribe
  un archivo chico: milisegundos. **Sin medir** (se mide en el arnés al
  implementarlo, como los otros hooks).
- **Fricción:** el hilo no puede escribir un tercer archivo de código sin
  delegar o sin la bandera manual. Es justamente lo que se busca.

## Cómo se verifica

- **Arnés:** los cuatro controles de arriba, en `probar_hooks.sh`, con el control
  negativo de mutación (sin la regla, el positivo tiene que fallar).
- **En vivo, en una sesión nueva:** pedirle al hilo una tarea de tres archivos
  de código sin delegar. Tiene que bloquear en el tercero, con el mensaje
  (positivo). Un subagente con la misma tarea tiene que pasar (negativo).

## Quién lo implementa

**Lo aplica una sesión que pueda editar `.claude/`**: esta sesión comparte la
carpeta y el sistema no la deja tocar `settings.json`, que es donde se registra
el hook. El script del hook y sus pruebas sí se pueden escribir desde
cualquier sesión, pero no se escriben antes de que Agus apruebe.
