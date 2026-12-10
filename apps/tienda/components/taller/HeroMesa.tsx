'use client';

import { useRef } from 'react';
import { useProfundidad } from './useProfundidad';
import ObjetosDeLaMesa from './ObjetosDeLaMesa';
import Plancha from './Plancha';
import { MarcasDePlancha } from './Rastros';
import styles from './HeroMesa.module.css';

/**
 * El taller: la página /a-pedido (sale de F2, ronda 3 del hero, 2026-12-10).
 *
 * Trabajo del visitante: ver dónde nacen las figuras y pedir un diseño. Es la
 * mesa de trabajo vista desde arriba, sobre una plancha de corte teal (Plancha):
 * la ficha con el h1 ("Diseño a pedido"), la hoja con el boceto y la línea de A
 * PEDIDO, la figura recién impresa con su etiqueta a la tienda, lápices, regla,
 * cinta y Zúko mirando.
 *
 * Llegada desde la home: la mitad teal se decanta y cubre la pantalla
 * (inicio/piezas/Decantado.module.css); esta página arranca de ese mismo teal
 * liso, lo impreso de la plancha aparece barriendo y después llegan los objetos,
 * uno por uno (CSS, en el primer pintado). Cargada directo, hace lo mismo.
 *
 * Recursos del castor: Zúko saluda (bienvenida) y la huella en las dos pastillas.
 *
 * Movimiento: el boceto se dibuja solo y, con el mouse, la luz de la lámpara lo
 * sigue: las sombras se corren y los objetos más altos se mueven más.
 * Con "reducir movimiento": todo en su lugar, dibujado y quieto.
 *
 * `conRastros` (variante "mesa usada", 2026-12-10, en /exploracion/mesa-usada):
 * la plancha con cortes y grafito, y sueltos el soporte, el filamento y las
 * migas de goma (Rastros.tsx). /a-pedido sigue sin rastros hasta que Agus elija.
 *
 * Los objetos están en ObjetosDeLaMesa, que también usa el recorrido (ADR 012).
 */
export default function HeroMesa({ conRastros = false }: { conRastros?: boolean }) {
  const mesa = useRef<HTMLElement>(null);
  useProfundidad(mesa);

  return (
    <section ref={mesa} className={styles.mesa} aria-label="La mesa del taller">
      <Plancha marcas={conRastros ? <MarcasDePlancha /> : undefined} />
      <ObjetosDeLaMesa conRastros={conRastros} />
    </section>
  );
}
