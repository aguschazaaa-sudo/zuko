import Image, { type StaticImageData } from 'next/image';

// Una foto del catálogo simulado: si es propia (@/marca) va con next/image; si es de
// Commons (una URL), con <img> común, para no tocar next.config con dominios
// remotos por una prueba que se borra (TODO(dato): fotos reales).
export default function Foto({
  src,
  alt,
  className,
  sizes = '(max-width: 760px) 80vw, 360px',
  prioridad = false,
}: {
  src: string | StaticImageData;
  alt: string;
  className?: string;
  sizes?: string;
  prioridad?: boolean;
}) {
  if (typeof src === 'string') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={className}
        loading={prioridad ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
      />
    );
  }
  return <Image src={src} alt={alt} className={className} sizes={sizes} loading={prioridad ? 'eager' : 'lazy'} />;
}
