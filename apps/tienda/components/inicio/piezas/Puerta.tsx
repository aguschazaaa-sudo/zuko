import BotonHuella from '@/components/compartido/BotonHuella';
import entradas from './entradas.module.css';
import styles from './Puerta.module.css';

type Props = {
  tipo: 'tienda' | 'pedido';
  titulo: string;
  linea: string;
  accion: string;
  href: string;
  /** `fin` alinea a la derecha (A PEDIDO va abajo a la derecha en la pantalla partida). */
  alinear?: 'inicio' | 'fin';
  /** Segundos de demora de la entrada. Sin valor, la puerta no tiene entrada. */
  entra?: number;
  className?: string;
};

/**
 * Una de las dos puertas de la home: la tienda (figuras impresas en 3D) o a pedido
 * (diseño a pedido). Entra el título primero y después la línea y la acción.
 */
export default function Puerta({ tipo, titulo, linea, accion, href, alinear = 'inicio', entra, className }: Props) {
  const clases = [styles.puerta, styles[tipo], alinear === 'fin' ? styles.fin : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  const con = entra !== undefined;
  const demora = (s: number) => (con ? { animationDelay: `${entra + s}s` } : undefined);
  return (
    <div className={clases}>
      <h2 className={[styles.titulo, con ? entradas.sube : ''].join(' ')} style={demora(0)}>
        {titulo}
      </h2>
      <p className={[styles.linea, con ? entradas.asoma : ''].join(' ')} style={demora(0.25)}>
        {linea}
      </p>
      <div className={con ? entradas.asoma : undefined} style={demora(0.33)}>
        {/* Al tocarlo, su mitad se decanta y cubre la pantalla antes de navegar. */}
        <BotonHuella href={href} tono={tipo === 'pedido' ? 'teal' : 'tinta'} decanta={tipo}>
          {accion}
        </BotonHuella>
      </div>
    </div>
  );
}
