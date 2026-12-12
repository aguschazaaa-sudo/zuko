import Calibre from '@/components/experimentos/Calibre';
import CajaDePractica from '@/components/experimentos/CajaDePractica';
import Mezcladora from '@/components/experimentos/Mezcladora';
import styles from './page.module.css';

// Taller experimental (Agus, 2026-12-11): tres propuestas para /tienda, para tocarlas
// antes de decidir. Sólo en next dev (app/exploracion/layout.tsx da 404 en producción).
// La que quede se muda a /tienda; las demás se borran, con esta página (ADR 016, enmienda).
const propuestas = [
  {
    titulo: 'La caja de práctica',
    texto: 'Se abre a mordiscos. Iría dentro de la sección de la caja, al lado del precio, para sentir la sorpresa antes de comprar.',
    color: styles.amarillo,
    pieza: <CajaDePractica />,
  },
  {
    titulo: 'El calibre',
    texto: 'Corré la mordaza y te muestra qué pieza entra en ese hueco, más o menos a escala. Iría entre dos estantes, como otra forma de buscar.',
    color: styles.crema,
    pieza: <Calibre />,
  },
  {
    titulo: 'La mezcladora de encargos',
    texto: 'Para quien quiere pedir algo y no sabe qué. Iría en el último estante, el que está vacío.',
    color: styles.teal,
    pieza: <Mezcladora />,
  },
];

export default function PaginaTallerExperimental() {
  return (
    <main>
      {propuestas.map((p, i) => {
        const Titulo = i === 0 ? 'h1' : 'h2';
        return (
          <section key={p.titulo} className={`${styles.propuesta} ${p.color}`}>
            <div className={styles.contenido}>
              <Titulo className={styles.titulo}>{p.titulo}</Titulo>
              <p className={styles.texto}>{p.texto}</p>
              {p.pieza}
            </div>
          </section>
        );
      })}
    </main>
  );
}
