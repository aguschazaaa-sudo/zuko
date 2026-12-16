// Tests de la tabla de transiciones (tarea 4.5). Cada test lleva el nombre del
// escenario de la spec `vida-del-pedido` que cubre.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { estadoPedido, type EstadoPedido } from "../contratos/index.js";
import { existe, rechazaCon } from "./ayudas-de-prueba.js";
import {
  ESTADOS_QUE_ESPERAN_EL_PAGO,
  TABLA_DE_TRANSICIONES,
  TEXTO_MOTIVO_REVISION,
  buscarFila,
  estadosSinSalidaPorTiempo,
  motivosDeRevisionAlPagar,
  resolverEfectoDeReserva,
  resolverTransicion,
  textoDeRevision,
  transicionesPlanas,
  type AccionAdmin,
  type FilaDeTransicion,
  type MotivoRevision,
} from "./transiciones.js";

const libre = (estado: EstadoPedido) => ({ estado, requiereRevision: false });
const frenado = (estado: EstadoPedido) => ({ estado, requiereRevision: true });

/** Un Record exhaustivo: si el contrato suma o saca una acción, esto deja de compilar. */
const ACCIONES_DE_ADMIN: Record<AccionAdmin, true> = {
  confirmar_transferencia: true,
  pago_tardio: true,
  rechazar_comprobante: true,
  cancelar: true,
  limpiar_revision: true,
  iniciar_produccion: true,
  marcar_listo: true,
  marcar_enviado: true,
  marcar_entregado: true,
  marcar_devuelto: true,
  registrar_devolucion_dinero: true,
};

describe("La tabla contra el ADR 011 (sección 4) y el ADR 021 (sección 7)", () => {
  // Escrita aparte de la tabla, a partir del diagrama y la tabla de los ADR.
  const DIEZ_ESTADOS = [
    "esperando_pago",
    "comprobante_recibido",
    "pagado",
    "en_produccion",
    "listo",
    "enviado",
    "entregado",
    "vencido",
    "cancelado",
    "devuelto",
  ];

  const esperadas = [
    "subir_comprobante:esperando_pago->comprobante_recibido",
    "rechazar_comprobante:comprobante_recibido->esperando_pago",
    "confirmar_transferencia:esperando_pago->pagado",
    "confirmar_transferencia:comprobante_recibido->pagado",
    "confirmar_mercadopago:esperando_pago->pagado",
    "confirmar_mercadopago:comprobante_recibido->pagado",
    "pago_tardio:vencido->pagado",
    "pago_tardio:cancelado->pagado",
    "pago_tardio_mercadopago:vencido->pagado",
    "pago_tardio_mercadopago:cancelado->pagado",
    "vencer:esperando_pago->vencido",
    "soltar_reserva:esperando_pago->esperando_pago",
    "cancelar:esperando_pago->cancelado",
    "cancelar:comprobante_recibido->cancelado",
    "cancelar:pagado->cancelado",
    "cancelar:en_produccion->cancelado",
    "cancelar:listo->cancelado",
    "cancelar:devuelto->cancelado",
    "iniciar_produccion:pagado->en_produccion",
    "marcar_listo:pagado->listo",
    "marcar_listo:en_produccion->listo",
    "marcar_enviado:listo->enviado",
    "marcar_enviado:devuelto->enviado",
    "marcar_entregado:enviado->entregado",
    "marcar_devuelto:enviado->devuelto",
    ...DIEZ_ESTADOS.map((estado) => `limpiar_revision:${estado}->${estado}`),
    ...["pagado", "en_produccion", "listo", "enviado", "entregado", "devuelto", "cancelado"].map(
      (estado) => `registrar_devolucion_dinero:${estado}->${estado}`,
    ),
  ];

  it("Los estados del contrato son los diez que la tabla conoce (si el contrato suma uno, este test avisa)", () => {
    assert.deepEqual([...estadoPedido.options].sort(), [...DIEZ_ESTADOS].sort());
  });

  it("Las transiciones válidas son exactamente las de los ADR: ni una de más ni una de menos", () => {
    assert.deepEqual(transicionesPlanas().sort(), [...esperadas].sort());
  });

  it("Una acción desde un estado no tiene dos filas (la búsqueda por acción y estado es única)", () => {
    const claves = transicionesPlanas().map((plana) => plana.split("->")[0]);
    assert.equal(new Set(claves).size, claves.length);
  });

  it("Cada acción de `cambiarEstado` del contrato tiene su fila de admin, y cada fila de admin es una acción del contrato", () => {
    const delContrato = Object.keys(ACCIONES_DE_ADMIN).sort();
    const deLaTabla = Array.from(
      new Set(TABLA_DE_TRANSICIONES.filter((fila) => fila.origen === "admin").map((fila) => fila.accion)),
    ).sort();
    assert.deepEqual(deLaTabla, delContrato);
  });

  it("Las transiciones de `devuelto` son las tres del ADR 021: enviado→devuelto, devuelto→enviado y devuelto→cancelado", () => {
    const conDevuelto = transicionesPlanas().filter(
      (plana) =>
        (plana.includes("devuelto") &&
          !plana.startsWith("limpiar_revision") &&
          !plana.startsWith("registrar_devolucion_dinero")),
    );
    assert.deepEqual(conDevuelto.sort(), [
      "cancelar:devuelto->cancelado",
      "marcar_devuelto:enviado->devuelto",
      "marcar_enviado:devuelto->enviado",
    ]);
  });

  it("Un pedido entregado no sale de ahí, salvo por la revisión o por devolver la plata", () => {
    const salidas = TABLA_DE_TRANSICIONES.filter(
      (fila) => fila.desde.includes("entregado") && fila.a !== "mismo",
    );
    assert.deepEqual(salidas, []);
  });
});

describe("Una sola tabla de transiciones", () => {
  it("Una transición inventada: de esperando_pago a enviado se rechaza", () => {
    rechazaCon("transicion_invalida", () => resolverTransicion("marcar_enviado", libre("esperando_pago"), "admin"));
  });

  it("Una transición válida: de pagado a en_produccion (control positivo del anterior)", () => {
    const resuelta = resolverTransicion("iniciar_produccion", libre("pagado"), "admin");
    assert.equal(resuelta.de, "pagado");
    assert.equal(resuelta.a, "en_produccion");
    assert.equal(resuelta.cambiaEstado, true);
  });

  it("Un evento que no cambia el estado queda con el mismo estado en `de` y en `a`", () => {
    const resuelta = resolverTransicion("limpiar_revision", frenado("pagado"), "admin");
    assert.equal(resuelta.de, "pagado");
    assert.equal(resuelta.a, "pagado");
    assert.equal(resuelta.cambiaEstado, false);
  });

  it("Volver atrás o saltearse pasos se rechaza", () => {
    rechazaCon("transicion_invalida", () => resolverTransicion("iniciar_produccion", libre("listo"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("marcar_entregado", libre("listo"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("marcar_listo", libre("enviado"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("cancelar", libre("entregado"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("cancelar", libre("vencido"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("confirmar_transferencia", libre("pagado"), "admin"));
  });

  it("Confirmar dos veces: la segunda ya no tiene fila (el pedido ya está pagado)", () => {
    const primera = resolverTransicion("confirmar_transferencia", libre("esperando_pago"), "admin");
    assert.equal(primera.a, "pagado");
    rechazaCon("transicion_invalida", () => resolverTransicion("confirmar_transferencia", libre(primera.a), "admin"));
  });

  it("Cada acción la hace su origen: un admin no vence un pedido y el sistema no cancela", () => {
    rechazaCon("transicion_invalida", () => resolverTransicion("vencer", libre("esperando_pago"), "admin"));
    rechazaCon("transicion_invalida", () => resolverTransicion("cancelar", libre("pagado"), "sistema"));
    // Control positivo: con el origen correcto, las dos andan.
    assert.equal(resolverTransicion("vencer", libre("esperando_pago"), "sistema").a, "vencido");
    assert.equal(resolverTransicion("cancelar", libre("pagado"), "admin").a, "cancelado");
  });

  it("Marcar un pedido entregado guarda `entregadoEn`, y sólo esa transición lo guarda", () => {
    assert.equal(resolverTransicion("marcar_entregado", libre("enviado"), "admin").fila.guardaEntregadoEn, true);
    const quienesGuardan = TABLA_DE_TRANSICIONES.filter((fila) => fila.guardaEntregadoEn).map((fila) => fila.accion);
    assert.deepEqual(quienesGuardan, ["marcar_entregado"]);
  });

  it("Un pago tardío desde cancelado queda siempre en revisión; desde vencido, no", () => {
    assert.equal(resolverTransicion("pago_tardio", libre("cancelado"), "admin").fila.revisionSiempre, "pago_desde_cancelado");
    assert.equal(resolverTransicion("pago_tardio", libre("vencido"), "admin").fila.revisionSiempre, undefined);
    assert.equal(
      resolverTransicion("pago_tardio_mercadopago", libre("cancelado"), "sistema").fila.revisionSiempre,
      "pago_desde_cancelado",
    );
  });
});

describe("Un pedido frenado no avanza", () => {
  it("Pasar a producción un pedido frenado se rechaza", () => {
    rechazaCon("requiere_revision", () => resolverTransicion("iniciar_produccion", frenado("pagado"), "admin"));
  });

  it("Marcar listo un pedido frenado se rechaza, desde pagado y desde en_produccion", () => {
    rechazaCon("requiere_revision", () => resolverTransicion("marcar_listo", frenado("pagado"), "admin"));
    rechazaCon("requiere_revision", () => resolverTransicion("marcar_listo", frenado("en_produccion"), "admin"));
  });

  it("Control positivo: el mismo pedido sin revisión pasa, y limpiar la revisión lo destraba", () => {
    assert.equal(resolverTransicion("iniciar_produccion", libre("pagado"), "admin").a, "en_produccion");
    assert.equal(resolverTransicion("marcar_listo", libre("en_produccion"), "admin").a, "listo");
    // Limpiar es posible justamente estando frenado.
    assert.equal(resolverTransicion("limpiar_revision", frenado("pagado"), "admin").cambiaEstado, false);
  });

  it("Lo que frena es sólo producción y listo: cancelar, enviar o devolver plata se puede con un pedido frenado", () => {
    assert.equal(resolverTransicion("cancelar", frenado("pagado"), "admin").a, "cancelado");
    assert.equal(resolverTransicion("marcar_enviado", frenado("listo"), "admin").a, "enviado");
    assert.equal(resolverTransicion("registrar_devolucion_dinero", frenado("cancelado"), "admin").cambiaEstado, false);
    const frenan = TABLA_DE_TRANSICIONES.filter((fila) => fila.frenaSiRevision).map((fila) => fila.accion);
    assert.deepEqual(frenan.sort(), ["iniciar_produccion", "marcar_listo"]);
  });
});

describe("Todo estado que espera un pago tiene salida por tiempo, salvo comprobante_recibido", () => {
  it("La tabla de verdad no deja ninguno sin salida", () => {
    assert.deepEqual(estadosSinSalidaPorTiempo(), []);
  });

  it("Los estados que esperan el pago son los que tienen una fila de confirmar (no es una lista inventada aparte)", () => {
    const filaDeConfirmar = existe(buscarFila("confirmar_transferencia", "esperando_pago"), "la fila de confirmar");
    const antesDePagar = filaDeConfirmar.desde.filter((estado) => estado !== "vencido" && estado !== "cancelado");
    assert.deepEqual([...antesDePagar].sort(), [...ESTADOS_QUE_ESPERAN_EL_PAGO].sort());
  });

  it("Control negativo: sin la fila `vencer`, esperando_pago queda sin salida y el test lo nota", () => {
    const sinVencer = TABLA_DE_TRANSICIONES.filter((fila) => fila.accion !== "vencer");
    assert.deepEqual(estadosSinSalidaPorTiempo(sinVencer), ["esperando_pago"]);
  });

  it("Control negativo: comprobante_recibido de verdad no tiene salida por tiempo (por eso es la excepción)", () => {
    assert.deepEqual(estadosSinSalidaPorTiempo(TABLA_DE_TRANSICIONES, ESTADOS_QUE_ESPERAN_EL_PAGO, []), [
      "comprobante_recibido",
    ]);
    const conReloj = TABLA_DE_TRANSICIONES.filter((fila) => fila.porTiempo && fila.desde.includes("comprobante_recibido"));
    assert.deepEqual(conReloj, []);
  });

  it("Una fila por tiempo que no cambia de estado (soltar la reserva) no cuenta como salida", () => {
    const soloSoltar = TABLA_DE_TRANSICIONES.filter((fila) => fila.accion !== "vencer");
    assert.ok(soloSoltar.some((fila) => fila.accion === "soltar_reserva"));
    assert.deepEqual(estadosSinSalidaPorTiempo(soloSoltar), ["esperando_pago"]);
  });

  it("Las filas por tiempo son sólo las de vencerPedidos y las hace el sistema", () => {
    const porTiempo: FilaDeTransicion[] = TABLA_DE_TRANSICIONES.filter((fila) => fila.porTiempo);
    assert.deepEqual(porTiempo.map((fila) => fila.accion).sort(), ["soltar_reserva", "vencer"]);
    assert.ok(porTiempo.every((fila) => fila.origen === "sistema"));
  });
});

describe("Liberar y volver a apartar tiene un solo efecto", () => {
  it("Cancelar un pedido pagado: suelta el stock una sola vez", () => {
    const cancelar = resolverTransicion("cancelar", libre("pagado"), "admin");
    const primera = resolverEfectoDeReserva(cancelar.fila.reserva, true);
    assert.equal(primera.stock, "liberar");
    assert.equal(primera.cupon, "liberar");
    assert.equal(primera.reservaActiva, false);
    // Otra vez, con la reserva ya en false (la misma corrida repetida o la otra function): nada.
    const segunda = resolverEfectoDeReserva(cancelar.fila.reserva, primera.reservaActiva);
    assert.equal(segunda.stock, "ninguno");
    assert.equal(segunda.cupon, "ninguno");
    assert.equal(segunda.reservaActiva, false);
  });

  it("Dos liberaciones a la vez: por tiempo, la segunda que lee reservaActiva en false no suma", () => {
    const vencer = resolverTransicion("vencer", libre("esperando_pago"), "sistema");
    assert.equal(resolverEfectoDeReserva(vencer.fila.reserva, true).stock, "liberar");
    assert.equal(resolverEfectoDeReserva(vencer.fila.reserva, false).stock, "ninguno");
  });

  it("Vence la pre-reserva de Mercado Pago: suelta, y el estado no cambia", () => {
    const soltar = resolverTransicion("soltar_reserva", libre("esperando_pago"), "sistema");
    assert.equal(soltar.cambiaEstado, false);
    assert.equal(soltar.a, "esperando_pago");
    const efecto = resolverEfectoDeReserva(soltar.fila.reserva, true);
    assert.equal(efecto.stock, "liberar");
    assert.equal(efecto.reservaActiva, false);
    assert.equal(soltar.fila.relojes, "vaciar_reserva");
  });

  it("Entrar a pagado sin reserva vuelve a apartar; con la reserva activa no aparta otra vez", () => {
    for (const [accion, origen, desde] of [
      ["confirmar_transferencia", "admin", "esperando_pago"],
      ["confirmar_mercadopago", "sistema", "esperando_pago"],
      ["pago_tardio", "admin", "vencido"],
    ] as const) {
      const fila = resolverTransicion(accion, libre(desde), origen).fila;
      const sinReserva = resolverEfectoDeReserva(fila.reserva, false);
      assert.equal(sinReserva.stock, "apartar", accion);
      assert.equal(sinReserva.cupon, "apartar", accion);
      assert.equal(sinReserva.reservaActiva, true, accion);
      const conReserva = resolverEfectoDeReserva(fila.reserva, true);
      assert.equal(conReserva.stock, "ninguno", accion);
      assert.equal(conReserva.reservaActiva, true, accion);
    }
  });

  it("Confirmar dos veces seguidas aparta una sola vez: la segunda ya ve la reserva activa", () => {
    const fila = resolverTransicion("confirmar_transferencia", libre("esperando_pago"), "admin").fila;
    const primera = resolverEfectoDeReserva(fila.reserva, false);
    const segunda = resolverEfectoDeReserva(fila.reserva, primera.reservaActiva);
    assert.equal(primera.stock, "apartar");
    assert.equal(segunda.stock, "ninguno");
  });

  it("Cancelar un paquete que volvió: la reserva queda en false y el stock NO cambia", () => {
    const cancelar = resolverTransicion("cancelar", libre("devuelto"), "admin");
    assert.equal(cancelar.a, "cancelado");
    const efecto = resolverEfectoDeReserva(cancelar.fila.reserva, true);
    assert.equal(efecto.stock, "ninguno");
    assert.equal(efecto.reservaActiva, false);
    // Control negativo: cancelar un pedido pagado (que no volvió) SÍ suelta el stock.
    const comun = resolverTransicion("cancelar", libre("pagado"), "admin");
    assert.equal(resolverEfectoDeReserva(comun.fila.reserva, true).stock, "liberar");
  });

  it("Las transiciones que no tocan la reserva la dejan como estaba", () => {
    for (const reservaActiva of [true, false]) {
      const efecto = resolverEfectoDeReserva("nada", reservaActiva);
      assert.deepEqual(efecto, { stock: "ninguno", cupon: "ninguno", reservaActiva });
    }
  });

  it("Sólo vencer, soltar y cancelar liberan; sólo las que entran a pagado apartan", () => {
    const quienesLiberan = TABLA_DE_TRANSICIONES.filter((fila) => fila.reserva === "liberar").map((fila) => fila.accion);
    assert.deepEqual(Array.from(new Set(quienesLiberan)).sort(), ["cancelar", "soltar_reserva", "vencer"]);
    const quienesApartan = TABLA_DE_TRANSICIONES.filter((fila) => fila.reserva === "apartar");
    assert.ok(quienesApartan.every((fila) => fila.a === "pagado"));
    assert.ok(TABLA_DE_TRANSICIONES.filter((fila) => fila.a === "pagado").every((fila) => fila.reserva === "apartar"));
  });
});

describe("Los relojes que cada transición toca", () => {
  it("Subir el comprobante deja el pedido firme (relojes vacíos); rechazarlo los restaura", () => {
    assert.equal(existe(buscarFila("subir_comprobante", "esperando_pago")).relojes, "vaciar");
    assert.equal(existe(buscarFila("rechazar_comprobante", "comprobante_recibido")).relojes, "restaurar");
  });

  it("Un pedido que entra a pagado, vence o se cancela ya no tiene nada que vencer", () => {
    const filas = TABLA_DE_TRANSICIONES.filter(
      (fila) => fila.a === "pagado" || fila.a === "vencido" || fila.a === "cancelado",
    );
    assert.ok(filas.length > 0);
    assert.ok(filas.every((fila) => fila.relojes === "vaciar"));
  });
});

describe("Confirmar una transferencia compara el monto", () => {
  it("Monto distinto del total: pasa a pagado y queda frenado para revisar", () => {
    const resuelta = resolverTransicion("confirmar_transferencia", libre("esperando_pago"), "admin");
    assert.equal(resuelta.a, "pagado");
    assert.deepEqual(motivosDeRevisionAlPagar(resuelta, 3230000, 3000000), ["monto_distinto"]);
    // Un monto mayor tampoco coincide.
    assert.deepEqual(motivosDeRevisionAlPagar(resuelta, 3230000, 3300000), ["monto_distinto"]);
  });

  it("Monto igual al total: sin motivo (control positivo)", () => {
    const resuelta = resolverTransicion("confirmar_transferencia", libre("esperando_pago"), "admin");
    assert.deepEqual(motivosDeRevisionAlPagar(resuelta, 3230000, 3230000), []);
  });

  it("Todo lo que entra a pagado compara el monto", () => {
    assert.ok(TABLA_DE_TRANSICIONES.filter((fila) => fila.a === "pagado").every((fila) => fila.comparaMonto));
    assert.ok(TABLA_DE_TRANSICIONES.filter((fila) => fila.comparaMonto).every((fila) => fila.a === "pagado"));
  });

  it("Pago tardío de un pedido cancelado con el monto justo: igual queda en revisión; de un vencido, no", () => {
    const desdeCancelado = resolverTransicion("pago_tardio", libre("cancelado"), "admin");
    assert.deepEqual(motivosDeRevisionAlPagar(desdeCancelado, 1000, 1000), ["pago_desde_cancelado"]);
    const desdeVencido = resolverTransicion("pago_tardio", libre("vencido"), "admin");
    assert.deepEqual(motivosDeRevisionAlPagar(desdeVencido, 1000, 1000), []);
  });

  it("Los dos motivos juntos: pago de un cancelado con un monto distinto", () => {
    const resuelta = resolverTransicion("pago_tardio", libre("cancelado"), "admin");
    assert.deepEqual(motivosDeRevisionAlPagar(resuelta, 1000, 900), ["pago_desde_cancelado", "monto_distinto"]);
  });
});

describe("textoDeRevision", () => {
  it("Junta los motivos sin repetir, y sin motivos no hay texto", () => {
    assert.equal(textoDeRevision([]), undefined);
    assert.equal(textoDeRevision(["monto_distinto"]), TEXTO_MOTIVO_REVISION.monto_distinto);
    assert.equal(
      textoDeRevision(["monto_distinto", "arrepentimiento", "monto_distinto"]),
      `${TEXTO_MOTIVO_REVISION.monto_distinto}; ${TEXTO_MOTIVO_REVISION.arrepentimiento}`,
    );
  });

  it("Aun con los seis motivos juntos cabe en los 200 caracteres de `motivoRevision`", () => {
    const todos = Object.keys(TEXTO_MOTIVO_REVISION) as MotivoRevision[];
    assert.equal(todos.length, 6);
    const texto = existe(textoDeRevision(todos));
    assert.ok(texto.length <= 200, `mide ${texto.length}`);
  });
});
