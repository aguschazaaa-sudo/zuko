# ADR 020 — El CI va de lo barato a lo caro, y sólo mira lo que cambió

- **Fecha:** 2026-12-12
- **Estado:** **aceptada y hecha.** Corrió en GitHub el 2026-12-12; falta ver un push de
  sólo documentación.
- **Carril:** B ([workflows](../../workflows.md)): toca `cd.yml`, que decide qué se
  publica. No cambia nada de la tienda, ni toca cobros.
- **Decide:** Agus, el principio ("left to right", que no se pierda tiempo); Claude,
  cómo se aplica.
- **Cambia a:** [ADR 014](014-sonarqube-cloud-en-ci.md) y
  [ADR 018](018-dependabot-y-zap.md) (dónde corren Sonar y ZAP) y
  [ADR 019](019-cd-de-la-tienda.md) (el orden del CD).

> **Enmendado el 2026-12-31 por el [ADR 023](023-un-solo-pipeline.md):** CI, CD, Sonar y ZAP
> son un solo archivo, `cd.yml`. Donde acá dice `ci.yml`, `sonar.yml` o `zap.yml`, es un job de ése.

## Contexto

Medido con `gh run view` sobre corridas reales del 2026-12-09 al 2026-12-12:

| Job | Tarda | ¿Puede frenar un deploy? |
|---|---|---|
| Hooks y auditor | 8 a 18 s | Sí |
| Functions | 14 a 23 s | Sí |
| **Tienda** (lo único que el CD publica) | **18 a 34 s** | Sí |
| Sonar | 56 a 76 s | No debería: avisa |
| Gestión (no se publica todavía) | 62 a 91 s | Sí |
| ZAP | 95 a 115 s | No debería: avisa |

Todo corría junto y en cada push, así que:

- **El canal de prueba esperaba a ZAP**, que sólo avisa, con la tienda compilada hacía
  más de un minuto.
- **Los push de documentación compilaban las tres apps.** Son cerca de la mitad de los
  últimos 40 commits.
- **Los tres fallos encontrados fueron por algo barato** (el lint de la tienda,
  `flutter analyze` y el auditor de documentos), y lo caro corría igual.
- **Sonar podía frenar un deploy** por un motivo ajeno al código: cuando venza
  `SONAR_TOKEN`, el job falla, el CI queda rojo y el CD no publica.

## Decisión

1. **Primero lo barato.** El job `hooks` corre solo, en segundos. Si falla, no arranca
   nada más.
2. **Sólo se compila lo que cambió.** `scripts/que_revisar.sh` lo decide adentro de
   `hooks`. `functions`, `tienda` y `gestion` se saltean si lo suyo no cambió.
3. **En el CI queda sólo lo que puede frenar un deploy.** Sonar y ZAP pasan a
   `sonar.yml` y `zap.yml`: corren a la vez, sólo si cambió lo que miran, y nadie los
   espera.
4. **Adentro de cada job, igual.** En la tienda: tests, lint y recién ahí compilar.
5. **Lo que el CD miraba y se puede saber antes, pasa al CI:** que las dos entradas de
   `apphosting` en `firebase.json` sean iguales. Y en el CD, "No volver atrás" va antes
   de instalar la CLI.

### Contra el último verde, no contra el push anterior (NO REVERTIR)

El CD publica la tienda de cualquier commit con el CI en verde. Si un push rompe la
tienda y el siguiente toca sólo documentación, compararlo con el push anterior daría
"no cambió": verde sin compilarla, y **el CD publicaría la tienda rota**. Pasa lo mismo
con una corrida cancelada por el push siguiente, que acá es común. Comparando contra el
último commit con el CI en verde, lo roto se vuelve a revisar hasta que pase.

Ante la duda se corre todo: sin un verde conocido, con una ruta que el script no conoce,
si cambió `ci.yml`, o al volver a correr un commit que ya estaba verde. La condición de
los jobs es `!= 'no'`: una respuesta vacía compila de más, no de menos.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| `paths:` en `ci.yml` | Sin corrida del CI no hay CD, y un push de documentación tiene que poder arrastrar lo que quedó sin publicar ([ADR 019](019-cd-de-la-tienda.md)). Además compara contra el push anterior |
| Una acción de terceros que detecta cambios | Código ajeno para algo corto, y por defecto compara contra el push anterior |
| Dejar Sonar y ZAP en `ci.yml` (lo que decía el ADR 014) | El argumento era mirar una sola corrida. Es anterior al CD, que espera al archivo entero |
| Correr los chequeos antes del push, en la máquina de Agus | El arnés de hooks pasa los 100 s acá y en el CI tarda 4 (medido el 2026-12-12). Compilar y lintear acá no se hace ([ADR 008](008-esqueleto.md)) |
| Pasarle a ZAP la tienda ya compilada | Compilarla de nuevo son 12 s, y ZAP ya no hace esperar a nadie |
| Sacar la compilación de la gestión | Sigue atrapando errores, y ahora corre sólo cuando la gestión cambia |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. No cambia qué se publica ni cuándo.
- **RAM de la máquina:** cero.
- **Minutos de CI:** bajan. Lo que se paga es que un cambio de la tienda espera los
  segundos de `hooks` antes de compilar.
- **Tiempo hasta el canal de prueba:** lo que tarda Google en compilar (152 s y 380 s en
  la corrida `49015162689`) no cambia: es la parte más larga y no es nuestra.

⚠️ **ESTIMADO, sin medir:** el CI de un cambio de la tienda pasaría de unos 100 a 130 s
a menos de un minuto, y el de documentación a unos 20 s.

## Cómo se verificó

**Acá, 2026-12-12:**
- `que_revisar.sh --autoprueba`: 16 casos, 0 fallos. Incluye el de la tienda rota seguida
  de documentación, y su control: contra el push anterior se escaparía.
- El paso del workflow, sacado del YAML y ejecutado con la API real de GitHub: compara
  con `fc29436` y da "no" a las tres, que es lo cierto (después sólo hubo documentación).
- Los cuatro archivos parsean, y comparando paso por paso con lo anterior no se perdió
  ningún chequeo.

**Con la corrida real, 2026-12-12**, sobre `2a6a2eb`:
- **CI** (`49019389528`): `hooks` primero, en 10 s, y después las tres apps, los cuatro
  jobs en `success`. El log dice por qué las tres: cambió `ci.yml`. Tardó 106 s, por la
  gestión (91 s); la tienda, 34 s.
- **Sonar y ZAP**, en corridas aparte (`49019389469` y `49019389447`), en `success`.
- **El CD** (`49019575522`) no publicó nada: sus tres jobs de después de decidir, en
  `skipped`, y las dos tiendas siguen sirviendo `fc29436`.

**Falta:** un push de sólo documentación, que tiene que dejar `functions`, `tienda` y
`gestion` en `skipped`; y medir uno que toque sólo la tienda.
