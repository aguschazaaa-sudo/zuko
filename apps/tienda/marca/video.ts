/**
 * La órbita de cámara: la toma que Agus eligió para mostrar el paso de 2D a 3D. La cámara
 * da la vuelta a Zúko saluda, sube y se inclina un poco; 3 s en loop. Va en el inicio y en
 * la ficha, como video (no WebP, no 3D en tiempo real), con sombra de contacto en el piso.
 *
 * Los videos están en public/marca/video/ porque Next no importa videos: acá van las rutas.
 *
 *   <video autoPlay muted loop playsInline preload="none" poster={orbita.poster}>
 *     <source src={orbita.mp4[320]} type="video/mp4" />
 *   </video>
 *
 * Lo que el navegador NO hace solo, y tiene que hacer el componente: con "reducir
 * movimiento" no arranca (queda la portada, sin autoPlay: zuco-refinar), y se reproduce sólo
 * cuando está en pantalla (IntersectionObserver; preload="none" sólo evita bajarlo antes).
 *
 * PROVISORIO: render simple, sin luces de estudio. La versión final se hace en Blender con el
 * GLB de saluda y el mismo movimiento. Cuando llegue, va con nombre NUEVO (por ejemplo
 * zuko-orbita-v2-320.mp4): lo de public/ no lleva huella en el nombre y el CDN puede seguir
 * sirviendo el viejo.
 */
export const orbita = {
  /** Fondo crema. Anda en todos los navegadores, iPhone incluido: es el de por defecto. 320 px pesa 88 KB. */
  mp4: { 320: '/marca/video/zuko-orbita-320.mp4', 640: '/marca/video/zuko-orbita-640.mp4' },
  /**
   * Fondo transparente, para apoyarlo sobre cualquier color. Safari no muestra bien la
   * transparencia (para iPhone haría falta un MOV HEVC con alfa, que se exporta desde una Mac).
   */
  webmTransparente: { 320: '/marca/video/zuko-orbita-320-transparente.webm', 640: '/marca/video/zuko-orbita-640-transparente.webm' },
  /** Portada 640 × 640 sobre crema: se ve mientras carga y cuando se pidió menos movimiento. */
  poster: '/marca/video/zuko-orbita-poster.jpg',
} as const;
