import Link from 'next/link';
import { heros as herosPaginas } from '@/components/exploracion-hero/paginas/info';
import { heros as herosRefinar } from '@/components/exploracion-hero/refinar/info';
import type { HeroExplorado } from '@/components/exploracion-hero/tipos';
import styles from './indice.module.css';

// Índice de la exploración del hero: 8 propuestas, 4 por skill (una base y tres
// ramas). Cada una se ve en miniatura (un iframe a escala de 1440 × 900) y se
// abre entera con el enlace.
const grupos: { skill: string; heros: HeroExplorado[] }[] = [
  { skill: 'zuco-paginas', heros: herosPaginas },
  { skill: 'zuco-refinar', heros: herosRefinar },
];

export default function IndiceHeros() {
  return (
    <main className={styles.indice}>
      <h1 className={styles.titulo}>Exploración del hero</h1>
      {grupos.map(({ skill, heros }) => (
        <section key={skill} className={styles.grupo}>
          <h2 className={styles.skill}>Con {skill}</h2>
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
