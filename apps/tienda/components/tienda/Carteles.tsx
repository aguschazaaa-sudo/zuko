'use client';

import { useEffect, useState } from 'react';
import { carteles } from './datos';
import styles from './Carteles.module.css';

// La navegación de la tienda: la tabla donde está parado Zúko, con un cartel colgado
// por estante. Al bajar, la tabla se queda pegada arriba y el cartel del estante que
// estás mirando cuelga más abajo. Reemplaza la barra de filtros (Agus, 2026-12-11).
// Entran todos a la vista, también en 360 px: nada que deslizar ni que se corte.
export default function Carteles() {
  const [actual, setActual] = useState<string | null>(null);

  useEffect(() => {
    // La sección que cruza una línea a un tercio de la pantalla es "la que mirás".
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const id = e.target.id;
          if (e.isIntersecting) setActual(id);
          else setActual((a) => (a === id ? null : a));
        }
      },
      { rootMargin: '-33% 0px -66% 0px' },
    );
    for (const c of carteles) {
      const seccion = document.getElementById(c.ancla);
      if (seccion) io.observe(seccion);
    }
    return () => io.disconnect();
  }, []);

  return (
    <nav className={styles.tabla} aria-label="Los estantes">
      <ul className={styles.carteles}>
        {carteles.map((c, i) => (
          <li key={c.ancla} style={{ ['--i' as string]: i }}>
            <a
              href={`#${c.ancla}`}
              className={styles.cartel}
              aria-current={actual === c.ancla ? 'location' : undefined}
            >
              <span className={styles.colgante}>
                <span className={styles.papel}>
                  <span className={styles.agujero} style={{ background: `var(--${c.banda})` }} aria-hidden />
                  {c.nombre}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
