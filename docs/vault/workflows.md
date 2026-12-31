# Workflows de Zuco — cinco carriles, una sola aprobación

> Adaptado del kit `arranque` (diciembre de 2026), que lo destiló de dos
> proyectos anteriores: PadelPunilla y bouquet. ⚠️ **EXTRAPOLADO**: en Zuco
> todavía no se usó ningún carril. Lo que se confirme pierde la marca, y lo que
> se refute se borra.
>
> **La ceremonia crece con la tarea; la aprobación es la misma para todas.** Y
> todos los carriles terminan en **verificar**, no en commit.

**OpenSpec solo si Agus lo pide explícitamente; por defecto, ADR con lista de tareas.**

---

## Clasificar, en voz alta, antes de empezar

Antes de la primera pregunta o la primera línea, Claude dice **por qué carril va
la tarea y por qué**, para que Agus lo pueda corregir.

```
¿Toca el EJE DE RIESGO (los cobros)? ──sí──▶ D
        │no
¿Está claro qué hacer? ──no──▶ C  (y después se vuelve a clasificar)
        │sí
¿Agrega una capacidad que alguien puede ejercer? ──sí──▶ A
        │no
¿El diff toca algo que se empaqueta o se publica? ──sí──▶ B
        │no
        ▼
        E
```

- **A o B** (*¿capacidad nueva?*): una capacidad nueva obliga a preguntarse
  **por dónde se llega** a ella. Ese paso faltó las cuatro veces que, en
  proyectos anteriores, apareció una feature sin puerta.
- **B o E** (*¿se empaqueta?*) no se decide con criterio: lo contesta el
  tripwire de E.

### El eje de riesgo de Zuco: los cobros

Es lo que, si sale mal, cuesta plata o confianza y no se deshace. Va por **D**
todo lo que toque:

- **el cobro por Mercado Pago:** crear el cobro, recibir el aviso (webhook) y
  consultar el pago;
- **la transferencia con comprobante:** la subida del comprobante y su
  confirmación;
- **precio y total:** cómo se calcula el total de un pedido, y el precio que el
  catálogo le pasa;
- **el estado de cobro de un pedido** y todo efecto que reaccione a él (avisos,
  mails y **la reserva y liberación de stock**, que existe:
  [ADR 011](architecture/decisions/011-productos-stock-y-pedidos.md));
- **el stock**: reservarlo, liberarlo y cargarlo desde la gestión;
- **las reglas que protegen pedidos y comprobantes**, en `firestore.rules` y
  `storage.rules`;
- **los secretos del cobro**: dónde vive el token de Mercado Pago.

El contrato se escribió el día 0, antes que la feature:
[ADR 004](architecture/decisions/004-contrato-de-cobros.md).

### Ejemplos

| Tarea | Carril | Por qué |
|---|---|---|
| La página "Diseño a pedido" con su formulario | A | Alguien puede mandar un encargo: ¿por dónde se llega? |
| Cambiar un texto o un color de la tienda | B | Se publica, pero no agrega capacidad |
| El botón de pagar, el webhook, confirmar una transferencia | D | Eje de riesgo, por chico que parezca |
| Cambiar cómo se redondea el total | D | Ídem |
| ¿Qué producto de Mercado Pago conviene? | C | Primero una respuesta; después se reclasifica (en D) |
| Un hook, un ADR, el glosario | E | No se empaqueta: lo prueba el tripwire |

### El recurso escaso

Todo ADR tiene un campo obligatorio de costo en estos recursos:

- **La cuota de Firebase:** Spark o Blaze, sin medir — TODO(dato). Se destraba
  al crear el proyecto ([ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)).
- **La RAM de la máquina:** 7,9 GB en total; 2 GB libres medidos el 2026-12-09.
  En un proyecto anterior se midieron 0,4 GB libres. **Compilar y testear no
  corren acá: van en CI** (Agus, 2026-12-09,
  [ADR 008](architecture/decisions/008-esqueleto.md)). Lo único pesado que
  queda en local es instalar dependencias, y se corre con tope de tiempo o en
  segundo plano, sin cortarlo a mitad.
- **Los minutos de CI no escasean** en un repo público (a verificar,
  [ADR 007](architecture/decisions/007-repo-publico.md)).

---

## Tamaño por carril

Los agentes calculan mal cuánto esfuerzo merece una tarea. Esta tabla sirve
para no montar una propuesta formal por un rótulo, y para no hacer una feature
entera en un solo chat.

| Carril | Papeles | Subagentes |
|---|---|---|
| **B** | ninguno: la decisión va en el commit | 0 para escribir; `cazador-de-puertas` si agregó algo público |
| **E** | ninguno, más el tripwire y el polizón | 0 |
| **C** | una respuesta, no un archivo | 1 o 2 lectores, con sesgo declarado |
| **A** | ADR con lista de tareas, cada una con su contrato | 1 escritor por tarea, en serie; revisores al final del lote |
| **D** | ADR con lista de tareas, **siempre**, por chico que sea | como A, más `revisor-de-riesgo` |

- **En paralelo, nunca más de 2 subagentes** (Agus,
  [ADR 006](architecture/decisions/006-trabajo-con-claude.md)). En serie, los
  que hagan falta.
- **La propuesta formal de A y D es un ADR con lista de tareas.** OpenSpec,
  sólo si Agus lo pide.

## Una salida legítima en cualquier carril: BLOQUEADO

Cualquier carril puede terminar en **BLOQUEADO**: qué falta, qué se probó y qué
tiene que decidir Agus. Es un final mejor que un verde conseguido aflojando un
test o el contrato, que es lo que hacen los agentes cuando la tarea no tiene
salida. En Zuco, un dato del negocio que falta es un BLOQUEADO o un
`TODO(dato)`, nunca un dato inventado.

---

## A — Capacidad nueva

```
 1. Leer _index.md y el ADR de lo que se toca
 2. Explorar la intención. Si es visual: dos maquetas navegables con datos
    reales, y que Agus elija. En la UI mandan zuco-paginas y zuco-refinar
 3. Proponer: ADR con lo descartado, el COSTO en el recurso escaso y la LISTA
    DE TAREAS, cada una con su contrato: qué entrega, cómo se verifica (un
    comando) y qué no toca
 4. Implementar TAREA POR TAREA, de abajo hacia arriba:
      a. los contratos compartidos (en packages/, cuando exista)
      b. el backend PRIMERO: reglas e índices, después functions/
      c. datos → dominio → UI; en la UI, de la pieza hoja a la página
      d. el texto que ve una persona, en español rioplatense con voseo
      e. los tests: en la lógica, el test va primero y falla
    Un subagente nuevo por tarea, en serie. La tarea cierra cuando corrió su
    "cómo se verifica": un comando, no otro agente
 5. Revisar el LOTE: cazador-de-puertas (¿se puede abrir?) + /code-review
 6. Documentar: skill post-task-doc
 7. Commit: skill commit, leyendo el diff
 8. Deploy, en el orden de abajo, preguntando antes
 9. VERIFICAR producción, y decir cómo
10. Cerrar
```

El hilo principal **orquesta**: guarda el estado en la lista de tareas del ADR,
no en su contexto, y le pasa a cada subagente su contrato.

## B — Cambio menor que se publica

```
1. Leer → 2. Implementar → 3. Los hooks validan → 4. post-task-doc
→ 5. commit → 6. Deploy (preguntando) → 7. VERIFICAR → 8. Vault post-deploy
```

## C — Exploración

```
1. Leer → 2. Explorar → 3. Responder → 4. Volver a clasificar en A, B, D o E
```

Produce una **respuesta**, no código. Si hace falta más de una mirada, uno o
dos agentes **con sesgo declarado** (técnica, negocio, costo), y lo primero que
se verifica es lo que repiten sin fuente. En Zuco, un dato del negocio que no
esté en lo que se sabe (la parte 1 del contexto de negocio en `docs/privado/`)
no es un hallazgo: es un `TODO(dato)`.

## D — El eje de riesgo: los cobros

```
1. Leer, más el contrato: ADR 004
2. Proponer: ADR con lista de tareas, SIEMPRE, por chico que parezca
3. Implementar contra el sandbox de Mercado Pago (credenciales de prueba)
4. Los cuatro tests: evento duplicado → un solo efecto; fuera de orden;
   firma o credencial inválida → rechazo; id que Mercado Pago no reconoce
   → ningún efecto
5. revisor-de-riesgo, OBLIGATORIO y sin Edit: busca idempotencia y orden de
   deploy, no estilo
6. Deploy del backend (reglas, functions), con la UI que lo dispara APAGADA
   por un interruptor que se pueda comprobar desde afuera (un atributo en el
   HTML de la tienda)
7. Verificar con una operación real mínima
8. Recién ahí, se prende la UI
9. Cerrar
```

**Las dos reglas duras:**

1. **La UI que dispara el cobro sale DESPUÉS de que su backend esté
   verificado.** Un botón de pagar que llega a producción antes que su webhook
   es una venta que se cobra y no se registra.
2. **Nada de los cobros va por B.** En PadelPunilla, la ronda que "sólo cambiaba
   un rótulo" encontró un estado con cinco rutas de entrada, dos de ellas
   naciendo en el estado final.

El contrato completo, con los cuatro tests en detalle:
[ADR 004](architecture/decisions/004-contrato-de-cobros.md).

## E — Mantenimiento: lo que no llega solo a producción

Tests, hooks, scripts, CI, documentación y refactors **sin** cambio observable.

```
1. Leer → 2. Implementar → 3. Hooks
4. PROBAR que no se empaqueta        ← el paso que define el carril
5. post-task-doc → 6. commit
7. Anotar el POLIZÓN en _pendiente_deploy.md
```

### El tripwire (paso 4)

```bash
LISTA_BLANCA='^(scripts/|docs/|\.claude/|openspec/|sonar-project\.properties$|\.gitignore$|\.gitattributes$|[^/]*\.md$)'

# Trabajando en una rama:
git diff --name-only main... | grep -vE "$LISTA_BLANCA"

# Trabajando directo en main, antes del commit (el de arriba da vacío y no prueba nada):
git status --porcelain -uall | cut -c4- | grep -vE "$LISTA_BLANCA"
```

Si devuelve **cualquier cosa**, pará: o es B (le toca deploy y verificación), o
es un archivo que de verdad no se empaqueta y se agrega a la lista **con su
nombre**. Un renombre aparece como `viejo -> nuevo`: ése se mira a mano.

**Control positivo, una vez por sesión en que se use:** tocá un archivo de
`apps/tienda/` y el grep lo tiene que devolver. Un tripwire que no devuelve nada
nunca no está midiendo.

**La lista blanca de Zuco** es la del kit, con un cambio:

| Entra | Por qué |
|---|---|
| `scripts/`, `docs/`, `.claude/` | Herramientas y documentación: Firebase no las publica |
| `.gitignore`, `.gitattributes` | Configuración de git |
| `openspec/` | Configuración y specs de OpenSpec: Firebase no las publica (entró el 2026-12-09, cuando el tripwire la marcó) |
| `sonar-project.properties` | Qué analiza SonarQube Cloud desde el CI ([ADR 014](architecture/decisions/014-sonarqube-cloud-en-ci.md)). Está en la raíz y ningún deploy la sube: App Hosting lleva sólo `apps/tienda`, Hosting el build de la gestión y functions `functions/`. Entró el 2026-12-11, cuando el tripwire la marcó |
| `[^/]*\.md$` | **Sólo** el markdown de la raíz (`README.md`, `CLAUDE.md`) |

**El cambio:** el kit incluye `.github/` entero y acá **no entra nada**.
Desde el 2026-12-31 hay un solo workflow, y despliega
([ADR 023](architecture/decisions/023-un-solo-pipeline.md)): tocarlo es B, aunque el
cambio sea sólo de un test.

Candidatos que se agregan con su nombre el día que existan y el tripwire los
marque: `.mcp.json`, `skills-lock.json`.

**NUNCA entra en la lista blanca:**

- `apps/` entera, tienda y gestión, **incluido el markdown que haya adentro**:
  puede ser contenido que se publica;
- `functions/` y `packages/` (los contratos se compilan dentro de lo que se
  publica);
- `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` y
  `storage.rules`: son lo primero que se despliega;
- `apphosting.yaml`, donde esté: configura el build y los secretos de la tienda;
- cualquier `package.json`, `package-lock.json` o `pubspec.yaml`. Si sólo cambió
  la versión, sigue siendo E; si cambiaron dependencias o scripts, es B sin
  discusión;
- `.github/` entera: `.github/workflows/cd.yml` es el pipeline, y despliega.

### El polizón (paso 7)

"No requiere deploy" es falso: el cambio **viaja de polizón** en el próximo
deploy que haga otro. Se anota en [`_pendiente_deploy.md`](_pendiente_deploy.md):

```
2026-12-10 · a1b2c3d · E · scripts/hooks/nuevo-guard.sh
  → viaja en el próximo deploy de: ninguno (no se empaqueta)
```

**Desde el 2026-12-12 hay CD** ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md)):
un push de E no publica nada (el CD compara `apps/tienda` con lo publicado), pero
un push con cambios de la tienda sí, en el canal de prueba. Si quedaba algo de la
tienda sin aprobar, un push de E vuelve a pedir la aprobación.

**La trampa:** que E se vuelva el carril por donde se cuela lo que da pereza
verificar. La defensa es que el paso 4 es mecánico: si el `grep` devuelve algo,
no hay conversación.

---

## Deploy — con la CLI de Firebase, en este orden

**Claude pregunta antes de cada deploy** (`ask`), y antes lee
[`_pendiente_deploy.md`](_pendiente_deploy.md): el deploy arrastra todo lo
mergeado, no sólo tu cambio.

El proyecto es **`zuko-3d`** (creado el 2026-12-11,
[ADR 002](architecture/decisions/002-firebase-backend-y-hosting.md)), y es el
`default` de `.firebaserc`. Igual, cada comando lleva `--project zuko-3d`: que
se lea en el comando a qué proyecto va.

| # | Qué | Comando | Cuándo |
|---|---|---|---|
| 1 | Reglas e índices | `firebase deploy --only firestore:rules,firestore:indexes,storage`. ⚠️ **Hoy no se corre:** la base de Firestore no existe y este comando la crearía sola en `nam5`, para siempre ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md)) | tocaste `firestore.rules`, `firestore.indexes.json` o `storage.rules`, y la base ya existe |
| 2 | Functions | `firebase deploy --only functions` (o `--only functions:nombre`) | tocaste `functions/`, o algo que functions enlaza (`packages/`) |
| 3a | La tienda (App Hosting) | **El CD** ([abajo](#el-cd-de-la-tienda)): nadie corre un comando | tocaste `apps/tienda/` |
| 3b | La gestión (Hosting) | `firebase deploy --only hosting`, **sobre `apps/gestion/build/web` compilado en GitHub Actions**: `flutter build web` no corre en esta máquina ([ADR 008](architecture/decisions/008-esqueleto.md)). Todavía no está en el CD | la gestión tiene su primera función y su login |

**Por qué este orden:** el front llama al backend. Un backend sin su front no
rompe nada; un front sin su backend, sí.

- **Un índice en `READY` no prueba que la consulta lo use:** se corre la
  consulta real.
- **En functions se verifican todas las que enlazan el helper que tocaste**, no
  sólo "las que edité".
- **En D:** 1 y 2, verificar, y recién después 3, con la UI del cobro apagada
  hasta el final.

### Un solo pipeline: `cd.yml`

Desde el 2026-12-31 ([ADR 023](architecture/decisions/023-un-solo-pipeline.md)), CI, CD,
Sonar y ZAP son un solo archivo y una sola corrida, **CI/CD**, con tres tuberías en
paralelo (backend, tienda, gestión). Se juntan en dos lugares: la **compuerta** (si una
está rota no se publica ninguna) y el **backend en producción** (la tienda y la gestión lo
esperan). Los dos jobs de la gestión que dicen **SIMULADO** no publican nada.

- **No se renombra `cd.yml`:** Google Cloud sólo deja publicar a ese nombre.
- **Para mostrarlo entero:** Actions → CI/CD → *Run workflow*, sobre `main`. Si no hay
  nada nuevo para publicar, los jobs de publicar de verdad salen en `skipped`.

### El CI: lo barato primero

Desde el 2026-12-12 ([ADR 020](architecture/decisions/020-lo-barato-primero-en-el-ci.md)):

- El job `hooks` corre primero, en segundos, y decide qué apps cambiaron **desde el
  último commit con el CI en verde** (`scripts/que_revisar.sh`). Las otras quedan en
  `skipped`: es lo esperado sólo si el resumen de la corrida dice "no" para esa app.
- **En `needs` de la compuerta va sólo lo que puede frenar un deploy.** Lo que avisa
  (Sonar, ZAP) cuelga de `hooks` y nadie lo espera.
- **"CI en verde" es el job `CI en verde (compuerta)`**, no la corrida entera: ésa puede
  estar esperando la aprobación, o roja porque falló Sonar.
- Un chequeo nuevo va lo más a la izquierda que pueda: si tarda segundos, en `hooks`.

### El CD de la tienda

Desde el 2026-12-12 ([ADR 019](architecture/decisions/019-cd-de-la-tienda.md)):

```
push a main → CI en verde → canal de prueba (solo) → Agus aprueba → producción
```

- **Prueba:** `https://tienda-prueba--zuko-3d.us-east4.hosted.app`.
  **Producción:** `https://tienda--zuko-3d.us-east4.hosted.app`.
- **Un push a `main` que toca `apps/tienda` publica en prueba.** Por eso Claude
  pregunta antes de cada push, y antes lee [`_pendiente_deploy.md`](_pendiente_deploy.md).
- **Producción la aprueba Agus**, en GitHub: Actions → la corrida de CI/CD → *Review
  deployments* → `produccion`. **Si cambió el backend, la pide dos veces:** primero para
  el backend, y con él arriba, para la tienda. **Claude no la aprueba nunca**, ni con `gh`.
- Si un push no cambió la tienda, el CD termina sin desplegar: `Tienda · canal de prueba` y
  `Tienda · producción` en `skipped` es lo esperado ahí, y sólo ahí. El resumen de la
  corrida dice por qué.
- **Para volver atrás:** un `git revert` y push, que sale por el mismo camino. En
  una urgencia, Agus puede volver a un rollout anterior en la consola de Firebase.
- **A mano**, sólo si el CD no anda: `firebase deploy --only apphosting:tienda
  --project zuko-3d --non-interactive`, con `git status --porcelain apps/tienda`
  vacío. **Siempre con el nombre del backend:** `--only apphosting` a secas publica
  los dos canales. A mano no se escribe `/version.txt`, así que el CD vuelve a
  publicar en el push siguiente.

### Verificar, y decir cómo

- **La tienda:** `bash scripts/verificar_release.sh <url> <commit> <prueba|produccion>`.
  Lo corre el CD después de cada deploy, y anda también acá (segundos). Dice que
  es ese commit y que responde; **no dice que se vea bien**.
- El agente `auditor-produccion` sigue pendiente ([índice](_index.md)).
- Toda verificación lleva **control positivo** (algo nuevo que tiene que
  aparecer) y **negativo** (algo inventado que no puede dar lo mismo). Un 200
  no prueba nada.
- Compilar, pasar tests, desplegar y **mirarlo renderizado** son cuatro cosas
  distintas. Decí cuál hiciste: Agus casi no lee código, y eso es lo que lee.

---

## Higiene del proceso

- **El estado se deriva.** Las tareas se cuentan, no se declaran.
- **Barrido mensual de pendientes:** lo terminado se cierra; lo abandonado se
  borra con una línea en el changelog; lo que está a medias se retoma o se
  cierra. Ningún estado ambiguo sobrevive un mes.
- **Si alguna vez se usa OpenSpec** (porque Agus lo pidió), archivar es
  consecuencia del deploy y va **después** de verificar.

## Checklist de "el proceso está sano"

- [ ] Todos los carriles terminan en **verificar**, no en commit ni en deploy.
- [ ] Nada de los cobros puede ir por B.
- [ ] La frontera entre B y E se decide con un `grep`.
- [ ] Todo cambio de E anotó en qué deploy ajeno viaja.
- [ ] El backend se implementa y se despliega antes que la UI que lo llama.
- [ ] En A, cada tarea tiene contrato y la cierra un comando, no un "listo".
- [ ] BLOQUEADO es un final aceptado, no un fracaso que se esconde.
- [ ] Los disparadores del [índice](_index.md) se revisan: si uno se cumplió, la
      pieza entra; si nunca se va a cumplir, se saca.
