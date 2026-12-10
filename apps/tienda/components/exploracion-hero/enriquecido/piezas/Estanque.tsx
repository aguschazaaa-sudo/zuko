import styles from './Estanque.module.css';

type Props = {
  /** Dónde se ubica y cuánto mide; la esquina del agua se elige con `--esquina`. */
  className?: string;
};

/** El patrón de ondas en una esquina de la mitad teal: el agua del dique. */
export default function Estanque({ className }: Props) {
  return <div className={[styles.estanque, className ?? ''].join(' ')} aria-hidden />;
}
