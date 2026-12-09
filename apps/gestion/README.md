# Zuco · Gestión

Panel interno de Zuco, hecho en Flutter para web. Se publica en Firebase
Hosting ([ADR 002](../../docs/vault/architecture/decisions/002-firebase-backend-y-hosting.md)).

Por ahora tiene una sola pantalla de inicio, sin datos. Firebase entra cuando
exista el proyecto (el ID todavía es TODO(dato)).

## Compilar y testear

**No se compila ni se testea en la máquina de Agus.** `flutter analyze`,
`flutter test` y `flutter build web` corren en CI
([ADR 008](../../docs/vault/architecture/decisions/008-esqueleto.md)).
