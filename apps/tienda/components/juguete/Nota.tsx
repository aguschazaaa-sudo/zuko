import styles from './Nota.module.css';

/**
 * La nota pegada en la pared del taller, arriba de los potes: dice que es de
 * juguete y cómo se juega. Papel amarillo con la cinta de la polaroid.
 */
export default function Nota({ className }: { className?: string }) {
  return <p className={[styles.nota, className ?? ''].join(' ')}>Es de juguete: tocá a Zúko y pintalo.</p>;
}
