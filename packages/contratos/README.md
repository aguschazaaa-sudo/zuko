# Contratos de Zuco

Los tipos y la validación (con [`zod`](https://zod.dev)) de todo lo que viaja entre la
tienda, la gestión y las functions: la solicitud de compra, el pedido, el producto, la
configuración, las llamadas de la gestión y la respuesta del seguimiento.

Es un cambio de [`openspec/changes/backend-de-pedidos`](../../openspec/changes/backend-de-pedidos)
(carril D). Las reglas que cada esquema hace cumplir están en sus `specs/`.

## La fuente de verdad es `src/`

- **Se edita acá**, en `packages/contratos/src/`.
- **`functions/src/contratos/` es una copia generada y commiteada.** No se toca a mano. Se
  hace así porque el deploy de Firebase sube sólo `functions/`, no la raíz del repo: un
  `import` hacia `packages/` compila en la máquina y se rompe al desplegar.
- Después de editar la fuente:

  ```bash
  bash scripts/sincronizar_contratos.sh              # regenera la copia
  bash scripts/sincronizar_contratos.sh --verificar  # sale con error si la copia está vieja
  ```

  El CI corre `--verificar` en su job `hooks`: una copia vieja o editada a mano no pasa.
  El job `functions-aislado` además construye `functions/` desde una copia que tiene
  sólo esa carpeta, para que nada importe de la raíz sin que nos enteremos.

## Dependencias

Sólo `zod` (4.x), como `peerDependency`: cada app que use el contrato lo instala (hoy,
`functions/`). Este paquete no tiene `node_modules` ni se compila solo.

## Reglas de lo que se escribe acá

- **Plata en centavos enteros.** Nunca un número con coma.
- **Lo que manda el navegador no lleva precios ni totales** y sus esquemas son estrictos
  (`z.strictObject`): un campo de más se rechaza, no se ignora.
- **Ningún valor del negocio** (plazos, porcentajes, días): el esquema dice la forma, el
  valor lo carga Agus en `config/tienda`.
- **No importa Firebase**: la tienda lo lee también. Las fechas guardadas se piden como
  `Instante` (algo con `toMillis()`), y las que viajan por una llamada, como texto ISO.
