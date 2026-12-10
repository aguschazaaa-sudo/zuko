import Link from 'next/link';
import { heros as herosPaginas } from '@/components/exploracion-hero/paginas/info';
import { heros as herosRefinar } from '@/components/exploracion-hero/refinar/info';
import { heros as herosEnriquecido } from '@/components/exploracion-hero/enriquecido/info';
import { heros as herosAudaz } from '@/components/exploracion-hero/audaz/info';
import type { HeroExplorado } from '@/components/exploracion-hero/tipos';
import styles from './indice.module.css';

// Índice de la exploración del hero. Ronda 1: 8 propuestas, 4 por skill (una
// base y tres ramas). Ronda 2: P0, el que eligió Agus, enriquecido de 4 maneras.
// Cada una se ve en miniatura (un iframe a escala de 1440 × 900) y se abre
// entera con el enlace.
const grupos: { titulo: string; heros: HeroExplorado[] }[] = [
  { titulo: 'Ronda 3 · Cuatro conceptos que se atreven', heros: herosAudaz },
  { titulo: 'Ronda 2 · P0 enriquecido, con zuco-paginas', heros: herosEnriquecido },
  { titulo: 'Ronda 1 · Con zuco-paginas', heros: herosPaginas },
  { titulo: 'Ronda 1 · Con zuco-refinar', heros: herosRefinar },
];

export default function IndiceHeros() {
  return (
    <main className={styles.indice}>
      <h1 className={styles.titulo}>Exploración del hero</h1>
      {grupos.map(({ titulo, heros }) => (
        <section key={titulo} className={styles.grupo}>
          <h2 className={styles.skill}>{titulo}</h2>
          <ul className={styles.lista}>
            {heros.map((hero) => (
              <li key={hero.id} className={styles.item}>
                <div className={styles.marco}>
                  <iframe
                    src={`/exploracion/hero/${hero.id}`}
                    title={hero.nombre}
                    className={styles.miniatura}
                    loading="lazy"
                    tabIndex={-1}
                  />
                </div>
                <Link href={`/exploracion/hero/${hero.id}`} className={styles.nombre}>
                  {hero.id.toUpperCase()} · {hero.nombre}
                </Link>
                <p className={styles.idea}>
                  {hero.rama ? `Rama de ${hero.rama.toUpperCase()}. ` : 'Versión base. '}
                  {hero.idea}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
