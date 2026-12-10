import OrbitaVideo from '../../paginas/compartido/OrbitaVideo';
import styles from './Casa.module.css';

/**
 * La casa de la loma (F1): adonde llega la figura. Por la ventana redonda se ve
 * la órbita (la figura impresa de Zúko saluda dando la vuelta): una figura que
 * encontrás en el paisaje, no un catálogo. El video tiene fondo crema y la
 * ventana es crema por dentro: no se ve el cuadro.
 *
 * La casa es plana, sin madera ni ladrillo dibujado (lista negra: texturas). El
 * video sí informa (es la figura), así que lleva su descripción; el resto es
 * decorado.
 */
export default function Casa({ className }: { className?: string }) {
  return (
    <div className={[styles.casa, className ?? ''].join(' ')}>
      <svg className={styles.cuerpo} viewBox="0 0 200 170" aria-hidden focusable="false">
        {/* Sombra en la loma, hacia la izquierda: el sol baja a la derecha. */}
        <ellipse cx="78" cy="166" rx="96" ry="7" fill="#173B37" opacity="0.25" />
        {/* Chimenea */}
        <rect x="134" y="18" width="20" height="42" rx="3" fill="#B8571A" />
        {/* Paredes: la cara al sol más clara. */}
        <path d="M28 78 L100 40 L172 78 L172 166 L28 166 Z" fill="#FFFAF2" />
        <path d="M28 78 L100 40 L100 166 L28 166 Z" fill="#E8CCAD" opacity="0.55" />
        {/* Techo */}
        <path d="M14 84 L100 26 L186 84 L176 92 L100 42 L24 92 Z" fill="#B8571A" />
        <path d="M100 26 L186 84 L176 92 L100 42 Z" fill="#EC802B" />
        {/* Puerta, con la luz de adentro por la rendija. */}
        <rect x="42" y="116" width="34" height="50" rx="16" fill="#5A2E0E" />
        <rect x="70" y="124" width="4" height="40" rx="2" fill="#EDC55B" opacity="0.9" />
        <circle cx="68" cy="142" r="2.5" fill="#EDC55B" />
      </svg>
      {/* Ventana redonda: marco naranja sombra, adentro la figura que gira. */}
      <div className={styles.ventana}>
        <OrbitaVideo className={styles.orbita} descripcion="Por la ventana de la casa se ve la figura de Zúko, impresa en 3D, dando la vuelta" />
      </div>
    </div>
  );
}
