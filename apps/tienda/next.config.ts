import type { NextConfig } from "next";

// Cabeceras de seguridad de toda la tienda (ADR 018). ZAP las mira cada vez
// que cambia la tienda (job `zap` de cd.yml). La Content-Security-Policy no está: va aparte, porque puede
// bloquear los scripts de Next y las fotos que vienen de otro sitio.
const cabecerasDeSeguridad = [
  // El navegador entra siempre por https durante un año. Sin includeSubDomains
  // ni preload: alcanzarían a subdominios que todavía no existen, y no se
  // deshacen rápido.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  // Un archivo se usa como lo que dice ser, no como lo que el navegador adivine.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Nadie mete la tienda adentro de otra página para robar clics.
  { key: "X-Frame-Options", value: "DENY" },
  // A otros sitios les llega el dominio, no la página en la que estabas.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // La tienda no usa nada de esto: si algún script lo pide, el navegador se niega.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Sin "X-Powered-By: Next.js": no hace falta contar con qué está hecha.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabecerasDeSeguridad }];
  },
};

export default nextConfig;
