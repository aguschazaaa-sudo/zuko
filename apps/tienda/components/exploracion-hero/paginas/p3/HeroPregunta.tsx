'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import Marca from '../compartido/Marca';
import ZukoSaluda from '../compartido/ZukoSaluda';
import { conMovimiento } from '../compartido/conMovimiento';
import entradas from '../compartido/entradas.module.css';
import PuertaGrande from './PuertaGrande';
import styles from './HeroPregunta.module.css';

// TODO(ruta): /tienda y /a-pedido todavía no existen.
const respuestas = [
  {
    tipo: 'tienda',
    respuesta: 'Una que ya existe',
    linea: 'Figuras impresas en 3D, para elegir la tuya.',
    accion: 'Ver la tienda',
    href: '/tienda',
    lado: -1,
  },
  {
    tipo: 'pedido',
    respuesta: 'Una que todavía no existe',
    linea: 'Contanos qué figura querés y la diseñamos.',
    accion: 'Pedir un diseño',
    href: '/a-pedido',
    lado: 1,
  },
] as const;

/**
 * P3 · ¿Qué figura buscás? Zúko pregunta y las dos mitades son las respuestas:
 * cada una entera es el enlace. Entrada en CSS (las puertas suben, Zúko salta al
 * borde). Con GSAP, y sólo con mouse y movimiento: Zúko se inclina hacia la puerta
 * que estás mirando, como señalándola, y vuelve al centro cuando salís.
 */
export default function HeroPregunta() {
  const raiz = useRef<HTMLElement>(null);
  const inclinar = useRef<(lado: number) => void>(() => {});

  useLayoutEffect(() => {
    if (!raiz.current) return;
    return conMovimiento(
      raiz.current,
      () => {
        const zuko = `.${styles.inclina}`;
        inclinar.current = (lado) =>
          gsap.to(zuko, {
            rotation: lado * 9,
            xPercent: lado * 14,
            duration: lado ? 0.7 : 0.5,
            ease: lado ? 'back.out(2.2)' : 'power2.out',
            overwrite: true,
          });
        return () => {
          inclinar.current = () => {};
        };
      },
      '(hover: hover)',
    );
  }, []);

  return (
    <section ref={raiz} className={styles.hero} aria-label="Bienvenida">
      <div className={styles.arriba}>
        <Marca color="naranja" />
        <h2 className={`${styles.pregunta} ${entradas.sube}`} style={{ animationDelay: '0.15s' }}>
          ¡Hola! ¿Qué figura buscás?
        </h2>
      </div>
      {respuestas.map(({ lado, ...r }, i) => (
        <PuertaGrande
          key={r.tipo}
          {...r}
          className={`${styles.puerta} ${styles[r.tipo]}`}
          style={{ animationDelay: `${0.3 + i * 0.12}s` }}
          onPointerEnter={() => inclinar.current(lado)}
          onPointerLeave={() => inclinar.current(0)}
        />
      ))}
      <div className={styles.lugarZuko}>
        <div className={entradas.salta} style={{ animationDelay: '0.6s' }}>
          <div className={styles.inclina}>
            <div className={entradas.flota}>
              <ZukoSaluda sizes="(max-width: 760px) 38vw, 19vw" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
