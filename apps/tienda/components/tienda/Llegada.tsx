import BotonHuella from '@/components/compartido/BotonHuella';
import Marca from '@/components/compartido/Marca';
import { formatearPrecio } from '@/lib/catalogo/decir';
import type { Catalogo } from '@/lib/catalogo/tipos';
import Vidriera from './Vidriera';
import { estantes, piezasSueltas } from './datos';
import styles from './Llegada.module.css';

// Primera pantalla de /tienda: la acción principal a la vista ("Abrí la caja", que baja
// hasta la caja cerrada) y la vidriera con piezas de verdad. A propósito NO ocupa toda
// la pantalla: abajo asoman los carteles y la franja de la caja, para que se vea que
// la página sigue (antes terminaba justo en el borde y parecía que no había más).
// Zúko es el recurso grande de la sección; la huella del botón (= avanzar), el mediano.
export default function Llegada({ catalogo }: { catalogo: Catalogo }) {
  const { caja } = catalogo;
  return (
    <header id="arriba" tabIndex={-1} className={styles.llegada}>
      <Marca color="marron" comoTitulo={false} className={styles.marca} />

      <div className={styles.cuerpo}>
        <div className={styles.texto}>
          {/* TODO(dato): inventado — título y bajada. */}
          <h1 className={styles.titulo}>Pocas piezas. Todas elegidas.</h1>
          <p className={styles.bajada}>
            Una caja que no dice qué trae y {piezasSueltas(catalogo)} piezas en {estantes.length} estantes. Ahí
            tocá cualquiera y se da vuelta.
          </p>
          <div className={styles.acciones}>
            {caja && <BotonHuella href="#caja">Abrí la caja · {formatearPrecio(caja.precio)}</BotonHuella>}
            <a href="#bichos" className={styles.secundario}>
              Ver los estantes
            </a>
          </div>
        </div>

        <Vidriera catalogo={catalogo} />
      </div>
    </header>
  );
}
