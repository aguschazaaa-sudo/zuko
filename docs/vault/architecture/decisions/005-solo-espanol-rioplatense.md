# ADR 005 — Sólo español rioplatense, sin i18n; el dominio en español y la infraestructura en inglés

- **Fecha:** 2026-12-09
- **Estado:** aceptada
- **Decide:** Agus

## Contexto

Zuco está en Argentina y el sitio es sólo en español, con tono rioplatense
("pasá", "mandanos"), según el contexto de negocio (`docs/privado/`, no
versionado). Hay que fijarlo antes del primer componente: el idioma decide
librerías, rutas y nombres en el código.

## Decisión

- **Un solo idioma: español rioplatense, con voseo.** Sin i18n: ni librería, ni
  rutas por idioma, ni archivos de traducción.
- **En el código, el dominio va en español** (`pedido`, `figura`, `coleccion`,
  `encargo`) **y la infraestructura en inglés** (`functions`, `packages`,
  `repository`, `provider`, `hook`).
- Los identificadores van **sin tildes ni eñes**: `coleccion`, `gestion`.
- Los términos del dominio, con su nombre en el código, están en el
  [glosario](../../domain/glossary.md).
- La documentación del vault también va en español rioplatense.

## Lo que se descartó, y por qué

| Alternativa | Por qué no |
|---|---|
| i18n (`next-intl`, `i18next` o parecido) | El sitio es sólo en español: sería costo sin lector. Si algún día hay otro idioma, se escribe un ADR nuevo. |
| El dominio en inglés (`order`, `figure`) | Decisión de Agus: el negocio se nombra igual en el código, en el glosario y en una charla. |
| Español neutro o tuteo | El tono de Zuco es rioplatense. |

## Costo en el recurso escaso — campo obligatorio

- **Cuota de Firebase:** cero. No hay documentos por idioma.
- **RAM:** cero. Sin librería de i18n no hay nada que compilar.

## Cómo se verifica

- **Negativo:** `grep -lE '"(next-intl|i18next|react-i18next|react-intl)"' apps/*/package.json`
  no devuelve nada.
- **Positivo:** el `<html lang>` de la tienda dice español, y un texto de UI en
  tuteo ("pasa", "envíanos") es un hallazgo de revisión.
