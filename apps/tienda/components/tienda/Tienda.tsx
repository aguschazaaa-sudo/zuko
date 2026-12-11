'use client';

import Image from 'next/image';
import { useState } from 'react';
import { animados, poseSegun } from '@/marca';
import { coleccionDe } from '@/lib/catalogo-simulado';
import CajaSerie from './CajaSerie';
import CardProducto from './CardProducto';
import Estante from './Estante';
import TicketDrop from './TicketDrop';
import { cajaPasa, estantes, pastillas, productosVisibles, sinFiltro, type Filtro } from './datos';
import styles from './Tienda.module.css';

// Los estantes con sus filtros. Dos familias de pastillas que se combinan: QUÉ
// (figuras, para la casa, chiquitos) y CUÁNDO (hay ya, se imprime); "Todo" limpia.
// Un estante sin piezas que pasen no se dibuja; si no queda ninguno (por ejemplo
// Chiquitos + Se imprime), Zúko sentado espera (sentado = espera).
export default function Tienda() {
  const [filtro, setFiltro] = useState<Filtro>(sinFiltro);

  const visibles = productosVisibles(filtro);
  const conCaja = cajaPasa(filtro);
  const estantesConPiezas = estantes
    .map((e) => ({ def: e, piezas: visibles.filter((p) => p.coleccion === e.id) }))
    .filter((e) => e.piezas.length > 0);
  const vacio = estantesConPiezas.length === 0 && !conCaja;
  const total = visibles.length;

  const apretada = (p: (typeof pastillas)[number]) =>
    p.familia === 'todo'
      ? filtro.que === null && filtro.cuando === null
      : p.familia === 'que'
        ? filtro.que === p.valor
        : filtro.cuando === p.valor;

  function tocar(p: (typeof pastillas)[number]) {
    if (p.familia === 'todo') {
      setFiltro(sinFiltro);
    } else if (p.familia === 'que') {
      const que = p.valor;
      setFiltro((f) => ({ ...f, que: f.que === que ? null : que }));
    } else {
      const cuando = p.valor;
      setFiltro((f) => ({ ...f, cuando: f.cuando === cuando ? null : cuando }));
    }
  }

  return (
    <div id="estantes" className={styles.tienda}>
      <nav className={styles.barra} aria-label="Filtrar los estantes">
        <ul className={styles.pastillas}>
          {pastillas.map((p, i) => (
            <li key={p.etiqueta} className={i === 4 ? styles.corte : undefined}>
              <button
                type="button"
                className={styles.pastilla}
                aria-pressed={apretada(p)}
                onClick={() => tocar(p)}
              >
                {p.etiqueta}
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.cuenta} aria-live="polite">
          {total === 1 ? '1 pieza a la vista' : `${total} piezas a la vista`}
        </p>
      </nav>

      {conCaja && <CajaSerie />}

      {estantesConPiezas.map(({ def, piezas }) => {
        const col = coleccionDe(def.id);
        return (
          <Estante
            key={def.id}
            ancla={def.ancla}
            titulo={def.titulo ?? col.nombre}
            bajada={def.bajada ?? col.bajada}
            banda={def.banda}
            cantidad={piezas.length}
          >
            {piezas.map((p) => (
              <li key={p.id}>
                {def.forma === 'tickets' ? <TicketDrop producto={p} /> : <CardProducto producto={p} />}
              </li>
            ))}
          </Estante>
        );
      })}

      {vacio && (
        <section className={styles.vacio} aria-labelledby="vacio-titulo">
          <Image
            src={animados.naranja[poseSegun.espera]}
            alt="Zúko, sentado esperando"
            className={styles.zuko}
            sizes="(max-width: 760px) 40vw, 220px"
          />
          {/* TODO(dato): inventado. */}
          <h2 id="vacio-titulo" className={styles.vacioTitulo}>
            Con esos filtros, el estante está vacío.
          </h2>
          <p className={styles.vacioTexto}>Zúko espera acá. Sacá alguno y volvé a mirar.</p>
          <button type="button" className={styles.limpiar} onClick={() => setFiltro(sinFiltro)}>
            Ver todo
          </button>
        </section>
      )}
    </div>
  );
}
