import BotonHuella from '@/components/compartido/BotonHuella';
import Marca from '@/components/compartido/Marca';
import { coleccionDe, formatearPrecio } from '@/lib/catalogo-simulado';
import Vidriera from './Vidriera';
import { estantes, piezasSueltas } from './datos';
import styles from './Llegada.module.css';

// Primera pantalla de /tienda: la acción principal a la vista ("Abrí la caja", que baja
// hasta la caja cerrada) y la vidriera con piezas de verdad. A propósito NO ocupa toda
// la pantalla: abajo asoman los carteles y la franja de la caja, para que se vea que
// la página sigue (antes terminaba justo en el borde y parecía que no había más).
// Zúko es el recurso grande de la sección; la huella del botón (= avanzar), el mediano.
export default function Llegada() {
  const caja = coleccionDe('zuko-serie-1').caja!;
  return (
    <header id="arriba" tabIndex={-1} className={styles.llegada}>
      <Marca color="marron" comoTitulo={false} className={styles.marca} />

      <div className={styles.cuerpo}>
        <div className={styles.texto}>
          {/* TODO(dato): inventado — título y bajada. */}
          <h1 className={styles.titulo}>Pocas piezas. Todas elegidas.</h1>
          <p className={styles.bajada}>
            Una caja que no dice qué trae y {piezasSueltas} piezas en {estantes.length} estantes. Ahí tocá
            cualquiera y se da vuelta.
          </p>
          <div className={styles.acciones}>
            <BotonHuella href="#caja">Abrí la caja · {formatearPrecio(caja.precio)}</BotonHuella>
            <a href="#bichos" className={styles.secundario}>
              Ver los estantes
            </a>
          </div>
        </div>

        <Vidriera />
      </div>
    </header>
  );
}
