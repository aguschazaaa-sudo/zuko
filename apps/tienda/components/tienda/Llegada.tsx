import Image from 'next/image';
import Marca from '@/components/compartido/Marca';
import BotonHuella from '@/components/compartido/BotonHuella';
import { poseSegun, stickers } from '@/marca';
import { coleccionDe, formatearPrecio, productos } from '@/lib/catalogo-simulado';
import { estantes } from './datos';
import styles from './Llegada.module.css';

// Primera pantalla de /tienda: entra en 100vh a 375 y a 1440 px, con la acción
// principal a la vista ("Abrí la caja", que baja hasta la caja cerrada).
// Zúko saluda (= bienvenida) parado sobre la tabla de un estante: el recurso
// grande de la sección, anclado. La huella del botón (= avanzar) es la mediana.
// El catálogo chico se dice de frente y como elección, no como falta.
export default function Llegada() {
  const caja = coleccionDe('zuko-serie-1').caja!;
  return (
    <header className={styles.llegada}>
      <Marca color="marron" comoTitulo={false} className={styles.marca} />

      <div className={styles.cuerpo}>
        <div className={styles.texto}>
          {/* TODO(dato): inventado — título y bajada. */}
          <h1 className={styles.titulo}>Pocas piezas. Todas elegidas.</h1>
          <p className={styles.bajada}>
            {productos.length} piezas en {estantes.length} estantes, impresas de a una. Deslizá cada estante de costado
            o, si no sabés cuál, abrí la caja y que te toque.
          </p>
          <div className={styles.acciones}>
            <BotonHuella href="#caja">Abrí la caja · {formatearPrecio(caja.precio)}</BotonHuella>
            <a href="#estantes" className={styles.secundario}>
              Recorrer los estantes
            </a>
          </div>
        </div>

        <div className={styles.escena}>
          <Image
            src={stickers.color[poseSegun.bienvenida]}
            alt="Zúko, el castor de Zuco, saluda"
            className={styles.zuko}
            sizes="(max-width: 900px) 50vw, 440px"
            loading="eager"
          />
          <span className={styles.tabla} aria-hidden />
        </div>
      </div>
    </header>
  );
}
