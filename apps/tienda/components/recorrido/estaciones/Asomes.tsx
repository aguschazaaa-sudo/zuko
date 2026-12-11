import styles from './Asomes.module.css';

// Lo que hay en la hoja que asoma hacia la estación anterior (ADR 012, R2): desde
// allá se ve cortada por el borde, y dice que hay más. Cada una es un papel de su
// estación, en la misma caja de siempre (Estacion.module.css, `.asoma`; no se
// movió). Repiten lo que la estación dice con texto real, así que son decorado:
// la caja ya va aria-hidden. Lo de arriba de cada hoja es lo que se ve primero.
// TODO(dato): inventado — todo lo escrito en estas hojas es un ejemplo.

const tilde = (
  <svg viewBox="0 0 20 20" className={styles.tilde} aria-hidden focusable="false">
    <path d="M4 10 L8.5 15 L16 4" />
  </svg>
);

/** Estación 2: la lista de lo que hay para imprimir, con una ya tildada. */
export function ParaImprimir() {
  return (
    <div className={styles.papel}>
      <span className={styles.encabezado}>Para imprimir</span>
      <ul className={styles.lista}>
        <li>
          <span className={styles.casilla}>{tilde}</span>
          <s>llavero ×2</s>
        </li>
        <li>
          <span className={styles.casilla} />
          maceta hexagonal
        </li>
        <li>
          <span className={styles.casilla} />
          engranaje
        </li>
        <li>
          <span className={styles.casilla} />
          bicho articulado
        </li>
      </ul>
    </div>
  );
}

/** Estación 3: una hoja impresa con archivos para imprimir, sin logos. */
export function Archivos() {
  const archivos = [
    ['maceta-hexagonal.3mf', '70,8 124,39 124,101 70,132 16,101 16,39'],
    ['engranaje.stl', '70,10 130,70 70,130 10,70'],
    ['llavero-casita.3mf', '20,70 70,20 120,70 120,130 20,130'],
  ] as const;
  return (
    <div className={styles.papel}>
      <span className={styles.encabezado}>Archivos</span>
      <ul className={styles.lista}>
        {archivos.map(([nombre, forma]) => (
          <li key={nombre}>
            <svg viewBox="0 0 140 140" className={styles.miniatura} aria-hidden focusable="false">
              <polygon points={forma} />
            </svg>
            <span className={styles.corta}>{nombre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Las barras del código de la etiqueta: ancho de cada una y dónde empieza.
const barras = (() => {
  let x = 0;
  return [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 2, 1].map((ancho) => {
    const barra = { x: +x.toFixed(1), ancho };
    x += ancho + 1.6;
    return barra;
  });
})();

/** Estación 4: la etiqueta de envío del último paso. */
export function EtiquetaDeEnvio() {
  return (
    <div className={styles.papel}>
      <span className={styles.encabezado}>Para: vos</span>
      <span>De: el taller de Zuco</span>
      <svg viewBox="0 0 64 16" preserveAspectRatio="none" className={styles.barras} aria-hidden focusable="false">
        {barras.map(({ x, ancho }) => (
          <rect key={x} x={x} y="0" width={ancho} height="16" />
        ))}
      </svg>
      <span>Andreani · Correo Argentino</span>
    </div>
  );
}

/** Estación 5: el muestrario de materiales. */
export function Muestras() {
  const muestras = [
    ['PLA', styles.naranja],
    ['PETG', styles.amarillo],
    ['TPU', styles.blanco],
    ['ASA', styles.marron],
  ] as const;
  return (
    <div className={styles.papel}>
      <span className={styles.encabezado}>Muestras</span>
      <ul className={`${styles.lista} ${styles.muestras}`}>
        {muestras.map(([nombre, color]) => (
          <li key={nombre}>
            <span className={`${styles.muestra} ${color}`} />
            {nombre}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Estación 6: el dibujo de alguien que quiere su figura (a crayón, naranja). */
export function DibujoDeGata() {
  return (
    <div className={styles.papel}>
      <span className={styles.encabezado}>mi gata Nube :)</span>
      <svg viewBox="0 0 160 120" className={styles.crayon} aria-hidden focusable="false">
        <path d="M44 74 C40 46 58 34 80 34 C104 34 120 48 116 74 C112 98 96 108 80 108 C62 108 48 98 44 74" />
        <path d="M54 46 L50 18 L72 36 M106 46 L112 18 L90 36" />
        <path d="M66 66 L68 70 M94 66 L92 70 M76 82 C80 86 84 86 86 82" />
        <path d="M44 80 L18 76 M44 88 L20 92 M116 80 L142 76 M116 88 L140 92" />
        <path d="M116 100 C140 104 150 80 140 64" />
      </svg>
    </div>
  );
}
