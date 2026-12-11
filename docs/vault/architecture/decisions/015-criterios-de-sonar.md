# ADR 015 — Cómo lee Claude lo que encuentra SonarQube Cloud

- **Fecha:** 2026-12-11
- **Estado:** **aceptada y hecha**. Agus pidió el script y delegó los criterios:
  "vos fijás los criterios"; "no quiero que nos detenga en nimiedades pero
  para algo lo conectamos".
- **Carril:** E ([workflows](../workflows.md)): un script de `scripts/` y un
  paso del CI que no despliega.
- **Decide:** Claude los criterios (delegado por Agus); Agus puede cambiarlos.
- **Sigue a:** [ADR 014](014-sonarqube-cloud-en-ci.md), que conectó Sonar al CI.

## Contexto

El primer análisis de SonarQube Cloud (2026-12-11, sobre `2f7f2c1`) trajo 140
avisos, **los 140 de la misma regla**: `shell:S7688`, "usá `[[` en vez de `[`"
en los scripts de bash. Es estilo (`[` es POSIX y anda), pero Sonar lo marca
como **confiabilidad alta**. Conclusión: **la severidad de Sonar sola no sirve
para filtrar.** Hace falta un criterio propio, por regla y por lugar del
código, que le diga a Claude qué se arregla ya y qué se cuenta y se deja.

## Decisión

`scripts/revisar_sonar.py` lee la API pública del proyecto (el repo es
público: sin clave), clasifica cada aviso y cada security hotspot en tres
niveles y sale con 1 si hay algo para ATENDER.

| Nivel | Qué hace Claude | Qué cae acá |
|---|---|---|
| **ATENDER** | Lo arregla antes de cerrar la tarea, o explica por escrito por qué no | Todo lo de **seguridad**, de cualquier severidad, y todo **secreto** (`secrets:*`; se rota, no se borra: [ADR 007](007-repo-publico.md)). **Confiabilidad alta** o bloqueante (puede ser un bug). **Cualquier aviso en la zona de riesgo**, aunque sea estilo. Hotspots de probabilidad alta o media, o en la zona de riesgo |
| **MIRAR** | Lo lee; lo arregla si es barato o si está tocando ese archivo | Confiabilidad media, mantenibilidad alta (complejidad, código muerto), hotspots de probabilidad baja |
| **RUIDO** | Sólo lo cuenta, por regla | Mantenibilidad baja o media (estilo), y las reglas de la lista de ruido |

**La zona de riesgo** es el eje del carril D ([workflows](../workflows.md)):
`functions/`, `packages/`, `firestore.rules`, `storage.rules`,
`apphosting.yaml`, y toda ruta que diga cobro, pago, pedido, stock, checkout,
Mercado Pago, transferencia o comprobante. **`a-pedido` no cuenta**: es la
página del taller ([ADR 012](012-recorrido-del-taller.md)), no el pedido que
se cobra.

**La lista de ruido** (`RUIDO` en el script) lleva cada regla con su motivo.
Hoy tiene una sola: `shell:S7688`. Reglas:

- una regla entra **sólo después de ver un caso real**, con el motivo escrito
  ("molesta" no es un motivo);
- **seguridad y secretos ganan siempre**: una regla de la lista que toca
  seguridad sale en ATENDER (está en la muestra);
- la zona de riesgo no sube el ruido: el estilo de bash no se vuelve
  importante por estar cerca de los cobros, y en esas carpetas no hay bash.

**Lo que no lee:** lo que todavía no se pusheó. Sonar corre en el CI, así que
el script compara el análisis con el HEAD local y avisa qué archivos
analizables cambiaron sin que Sonar los haya visto.

**Cuándo se corre:** `CLAUDE.md` lo pide en el paso 8 del checklist (si la tarea
tocó código, `--nuevo` después del CI) y lo lista en "Sí corre local". El CI
corre `--autoprueba` en el job `hooks`: los criterios contra
`scripts/revisar_sonar_muestra.json`, 16 casos inventados con el nivel que
tiene que dar cada uno. **Un criterio nuevo entra con su caso.**

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| Filtrar por la severidad de Sonar | El primer análisis la desmiente: 140 avisos de estilo con confiabilidad alta |
| Apagar reglas en SonarQube Cloud (un perfil de calidad propio) | Para un perfil propio hay que copiar el de Sonar y mantenerlo a mano en la web, sin historia en el repo. La lista de ruido, en cambio, vive en git, con su motivo |
| Que la gate de Sonar frene el CI con estos criterios | La gate del [ADR 014](014-sonarqube-cloud-en-ci.md) sigue avisando; el script es para Claude. Que frene se decide aparte |
| Bajar las 140 a mano, cambiando `[` por `[[` | Toca 9 scripts que el arnés de hooks prueba, por estilo y sin ningún bug detrás. Si algún día se hace, es una tarea de mantenimiento propia |
| Una dependencia (`requests`, un cliente de Sonar) | La biblioteca estándar alcanza para tres consultas GET |
| Leer con la clave `SONAR_TOKEN` | El proyecto es público: la API lo lee sin clave. Si existe en el entorno, se usa (sin escribirla en ningún lado) |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero.
- **RAM:** despreciable. Tres consultas HTTP en segundos; no compila nada.
- **Minutos de CI:** un paso de segundos en el job `hooks`, sin red.
- **SonarQube Cloud:** consultas de lectura a la API pública; no consume
  análisis.

## Cómo se verificó (2026-12-11)

- **Autoprueba:** 16 ok · 0 fallos, salida 0. **Control negativo:** con una
  muestra en la que se cambió lo esperado, da fallos y salida 1.
- **Contra Sonar real:** el último análisis de `main` (`2f7f2c1`): ATENDER 0,
  MIRAR 0, RUIDO 140 (todos `shell:S7688`), salida 0. Con `--nuevo`, lo mismo.
- **Rama o pull request que no existen:** el mensaje lo dice en llano, salida 2.
- **Lo que Sonar no vio:** desde `68a5a22` hasta HEAD detecta 41 archivos
  analizables (positivo); desde HEAD, ninguno (negativo); una revisión
  inventada da "no se pudo comparar". Este control encontró un error: corrido
  desde `scripts/`, git leía las rutas relativas a esa carpeta y daba 0. Se
  arregló corriendo git desde la raíz.
- **No se verificó:** un aviso real en ATENDER o MIRAR (hoy no hay ninguno: lo
  cubre la muestra) y `--pr` con un pull request de verdad.
