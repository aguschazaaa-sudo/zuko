'use client';

import { useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/** Lo que dura el decantado, en ms. Tiene que coincidir con `--dura` de Decantado.module.css. */
export const DURA_DECANTADO = 620;

type Props = {
  href: string;
  /** La mitad que se decanta y cubre la pantalla. */
  lado: 'tienda' | 'pedido';
  className?: string;
  children: React.ReactNode;
};

/**
 * Un enlace de verdad (`<a href>`, con su prefetch) que, en lugar de navegar de
 * golpe, primero **decanta** la pantalla de la home hacia su lado y recién
 * después navega. Cómo:
 *
 * - `onNavigate` de Next sólo corre en la navegación del lado del cliente: con
 *   Ctrl/Cmd/Shift + clic, clic del medio o "abrir en pestaña nueva", el
 *   navegador hace lo suyo y esto no se entera.
 * - Con "reducir movimiento" no se intercepta nada: navegación directa.
 * - Si no, pone `data-decanta` en el escenario (`[data-escenario]`, la sección
 *   del hero). El CSS hace todo el movimiento (Decantado.module.css) y al
 *   terminar se navega con `router.push`. La pantalla termina del color de la
 *   página que viene, y esa página arranca de ese mismo color: si la carga
 *   tarda, se espera sobre el color, sin hueco blanco.
 * - Al volver con "atrás", Next muestra la home que tenía guardada (Activity):
 *   el efecto limpia `data-decanta` al esconderla y al mostrarla, así no vuelve
 *   tapada.
 */
export default function EnlaceQueDecanta({ href, lado, className, children }: Props) {
  const router = useRouter();
  const enlace = useRef<HTMLAnchorElement>(null);
  const reloj = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const escenario = enlace.current?.closest<HTMLElement>('[data-escenario]');
    escenario?.removeAttribute('data-decanta');
    return () => {
      window.clearTimeout(reloj.current);
      escenario?.removeAttribute('data-decanta');
    };
  }, []);

  const alNavegar = (e: { preventDefault: () => void }) => {
    const escenario = enlace.current?.closest<HTMLElement>('[data-escenario]');
    if (!escenario || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    if (escenario.hasAttribute('data-decanta')) return; // ya se está decantando
    escenario.setAttribute('data-decanta', lado);
    router.prefetch(href);
    reloj.current = window.setTimeout(() => router.push(href), DURA_DECANTADO);
  };

  return (
    <Link ref={enlace} href={href} prefetch className={className} onNavigate={alNavegar}>
      {children}
    </Link>
  );
}
