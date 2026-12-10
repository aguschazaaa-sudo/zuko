'use client';

import { useEffect, useRef } from 'react';
import LogoEsquina from '../f34-comun/LogoEsquina';
import Estante from './Estante';
import Lampara from './Lampara';
import { mirarAlMouse } from './mirarAlMouse';
import Nota from './Nota';
import Potes from './Potes';
import Rastro from './Rastro';
import Taller from './Taller';
import Teclas from './Teclas';
import { usarJuguete } from './usarJuguete';
import ZukoJuguete from './ZukoJuguete';
import styles from './HeroJuguete.module.css';

/**
 * F4 · El juguete (ronda 3 del hero, 2026-12-10).
 *
 * Trabajo del visitante: jugar un momento con Zúko, entender la marca jugando y
 * terminar en una de las dos acciones (que se ven desde el primer cuadro).
 * La escena es el escritorio del taller: Zúko de juguete bajo una lámpara
 * colgante, con cuatro potes de pintura. Tocarlo cambia la pose según lo que dice
 * (saluda, recomienda, festeja); los potes lo pintan; la lámpara se prende y se
 * apaga. Cada jugada marca una huella (avanzar) hacia las teclas.
 * Es juego, no configurador: no promete colores de impresión (TODO(dato)).
 * Se juega con mouse, dedo y teclado; con "reducir movimiento", sin animación.
 */
export default function HeroJuguete() {
  const hero = useRef<HTMLElement>(null);
  const juego = usarJuguete();
  const { precargar } = juego;

  useEffect(() => {
    if (!hero.current) return;
    return mirarAlMouse(hero.current);
  }, []);

  return (
    <section
      ref={hero}
      className={styles.hero}
      aria-label="Bienvenida"
      onPointerEnter={precargar}
      onFocus={precargar}
    >
      <Taller luz={juego.luz} />
      <Lampara luz={juego.luz} alTocar={juego.tocarLuz} className={styles.lampara} />
      <div className={styles.marco}>
        <LogoEsquina color="marron" className={styles.logo} />
        <div className={styles.cabeza}>
          <h2 className={styles.titulo}>
            <span>Dale,</span> <span>tocalo.</span>
          </h2>
          <p className={styles.bajada}>Figuras impresas en 3D, con diseño a pedido.</p>
        </div>
        <div className={styles.lugarZuko}>
          <ZukoJuguete
            pose={juego.pose}
            color={juego.color}
            jugada={juego.jugadas}
            dice={juego.dice}
            luz={juego.luz}
            alTocar={juego.tocar}
          />
        </div>
        <Estante className={styles.estante} />
        <div className={styles.mesa}>
          <Nota className={styles.nota} />
          <Potes color={juego.color} alPintar={juego.pintar} />
        </div>
        <div className={styles.salida}>
          <Teclas llamando={juego.llamando} />
          <Rastro llenas={juego.jugadas} className={styles.rastro} />
        </div>
      </div>
      {/* Lo que dice Zúko, para los lectores de pantalla (el globo es visual). */}
      <p className={styles.oculto} aria-live="polite">
        {juego.dice}
      </p>
    </section>
  );
}
