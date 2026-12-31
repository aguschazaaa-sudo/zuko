# ADR 023 — CI y CD son un solo pipeline, con tres tuberías

- **Fecha:** 2026-12-31
- **Estado:** **aceptada y escrita, sin correr en GitHub.**
- **Carril:** B ([workflows](../../workflows.md)): toca `cd.yml`, que decide qué se publica.
  No cambia nada de la tienda ni toca cobros.
- **Decide:** Agus (un solo archivo, tres tuberías en paralelo, la gestión simulada; es para
  mostrarlo en una clase); Claude, el diseño técnico.
- **Cambia a:** [ADR 014](014-sonarqube-cloud-en-ci.md), [ADR 018](018-dependabot-y-zap.md),
  [ADR 019](019-cd-de-la-tienda.md) y [ADR 020](020-lo-barato-primero-en-el-ci.md), en qué
  archivo vive cada cosa. Sus reglas siguen.

## Contexto

Eran cuatro workflows (CI, CD, Sonar y ZAP). El CD arrancaba cuando terminaba el CI, en otra
corrida: el camino de un cambio no se veía entero en ningún lado, y el backend y la tienda
salían adentro de un mismo job.

## Decisión

```
                       ┌─ Backend ─┐              ┌──────────────► Backend ──┬─► Tienda
lo barato primero ─────┼─ Tienda ──┼─ compuerta ──┼─ Tienda (prueba) ──┘     │   (producción)
                       └─ Gestión ─┘              └─ Gestión (SIMULADO) ─────┴─► Gestión (SIMULADO)
                       └─ Sonar, ZAP: avisan, nadie los espera
```

1. **Un archivo: `cd.yml`.** Conserva el nombre porque Google Cloud sólo le presta la cuenta a
   ese archivo (ADR 019). Lo que se ve en GitHub se llama **CI/CD**.
2. **Las tuberías se conectan donde dependen de verdad.** En la **compuerta**: si una está
   rota no se publica ninguna, como antes. Y en el **backend de producción**: la tienda y la
   gestión lo llaman, así que lo esperan. Si el backend falla, ninguna sale.
3. **La gestión se compila en serio y se publica de mentira.** Sigue sin login (ADR 019). Su
   paquete se levanta adentro de la corrida, se prueba, y "producción" exige que sea el mismo
   paquete. No entra a Google Cloud. Los dos jobs dicen `SIMULADO`.
4. **En un pull request llega hasta la compuerta.** Publicar, sólo en `main`.

### "Verde" es la compuerta, no la corrida (NO REVERTIR)

El CI compara contra el último commit en verde (ADR 020). Con un solo archivo, una corrida que
espera la aprobación todavía no terminó, y una retirada queda `cancelled`, aunque el CI haya
pasado. Por eso se busca el job `CI en verde (compuerta)`: su nombre está escrito en dos
lugares del archivo. Un salteado vale sólo si `hooks` dijo que eso no cambió.

### Lo que cambia para Agus

- **Dos aprobaciones cuando cambió el backend:** una para el backend y otra para la tienda.
  GitHub la pide por cada job que usa el entorno `produccion`, y Google exige que el job que
  publica esté en ese entorno. Si no cambió el backend, sigue siendo una.
- **Si falla Sonar o ZAP, la corrida se ve roja**, pero la publicación sigue.
- **Un push a `main` ya no cancela la corrida anterior:** adentro puede haber un deploy.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Llamarlo `ci-cd.yml` | Hay que cambiar antes la condición del proveedor en Google Cloud; si no, nada se publica. Lo que se ve es el `name:` |
| Workflows reutilizables (`workflow_call`) | Son varios archivos, y se pidió uno |
| Backend y tienda en un job, con una sola aprobación (lo que había) | El backend no se ve como tubería propia |
| Un job "aprobar" aparte | El job que publica tiene que estar igual en `produccion`, y volvería a pedirla |
| Publicar la gestión en un canal de Firebase Hosting | Es abrir un panel interno sin login (ADR 019) |
| Un backend de prueba simulado | Hay una sola base (ADR 019). Un job que no prueba nada sólo confunde |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. No cambia qué se publica ni cuándo.
- **RAM de la máquina:** cero.
- **Minutos de CI:** suben un poco (sin medir): un push seguido de otro ya no cancela el
  primero, y publicar el backend instala la CLI en un job más.

## Cómo se verificó

**Acá, 2026-12-31**, sin GitHub:
- `actionlint` sobre el archivo: ningún error de estructura; quedan avisos de estilo de
  shell, en pasos que ya estaban o a propósito.
- Comparado paso por paso con los cuatro archivos viejos: difieren sólo los que se cambiaron
  a propósito.
- **La compuerta**, sacada del YAML y corrida: verde si todo pasa o no cambió; roja con una
  tubería rota, cancelada, salteada sin motivo o con `hooks` roto.
- **Qué publica cada caso**, evaluando los `if` del archivo: con el backend roto no salen ni la
  tienda ni la gestión; con el CI rojo, en un pull request o a mano en otra rama, nada.
- **El último verde**, con respuestas de GitHub simuladas; y **la gestión simulada**, con un
  paquete de mentira y su control negativo.
- `que_revisar.sh --autoprueba`: 0 fallos.

**Falta, y sólo se ve en GitHub:** que corra; que Google Cloud siga dejando entrar (el archivo,
la rama y los entornos son los mismos, pero antes lo disparaba el final del CI y ahora un
push); las dos aprobaciones; y el dibujo.
