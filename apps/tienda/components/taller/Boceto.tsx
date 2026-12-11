import type { CSSProperties } from 'react';
import styles from './Boceto.module.css';

// El boceto a mano de F2: una perra sentada, cualquiera (la mascota de alguien
// que todavía no conocemos). Trazo de lápiz: tinta un poco transparente, puntas
// redondas, líneas de construcción tenues abajo y una segunda pasada que no
// coincide del todo, como cuando se repasa. Al entrar, se dibuja sola.

// Líneas de construcción: lo primero que se traza, finito y claro.
const guias = [
  'M152 38 V318',
  'M94 100 C94 64 122 42 152 42 C184 42 210 66 210 100 C210 134 184 158 152 158 C120 158 94 134 94 100',
  'M104 176 C100 230 102 274 110 300 L196 300 C204 274 206 230 200 176',
];

// El dibujo: cabeza, orejas caídas, hocico, cuerpo, patas, cola y collar.
const trazos = [
  'M106 92 C104 62 128 46 154 46 C182 46 202 66 200 96 C199 126 182 150 154 152 C126 154 108 132 106 104',
  'M112 72 C92 66 78 84 80 112 C82 132 94 142 106 128',
  'M194 70 C214 64 228 84 224 112 C221 131 209 138 199 125',
  'M134 124 C138 111 168 111 171 124 C173 137 161 143 152 143 C142 143 131 137 134 124',
  'M152 129 V136 M141 138 C146 143 150 141 152 136 C154 141 159 143 163 138',
  'M116 148 C132 161 174 161 189 148',
  'M120 154 C98 190 94 252 106 296',
  'M186 154 C208 190 214 252 202 296',
  'M134 204 C132 244 132 272 130 296',
  'M172 204 C174 244 174 272 176 296',
  'M106 296 C104 308 132 310 134 298 M168 298 C168 310 198 308 200 296',
  'M96 304 C124 309 186 309 214 302',
  'M206 278 C238 280 256 254 246 230 C242 220 232 224 236 236',
];

// Sombreado: rayitas en diagonal debajo y al costado.
const sombreado = 'M108 316 L120 306 M120 318 L134 306 M134 318 L148 306 M184 316 L198 306 M198 316 L210 306 M204 260 L212 250 M206 274 L214 264';

// El primer intento, borrado (sólo en la mesa usada): el mismo perro con orejas
// paradas y la cola del otro lado, corrido. Queda apenas, por debajo del de ahora.
const intento = [
  'M112 98 C110 72 132 56 154 56 C178 56 196 74 194 100 C192 124 176 142 154 144 C132 146 114 128 112 106',
  'M122 72 L112 38 L142 58 M184 72 L196 38 L166 58',
  'M140 120 C144 110 164 110 168 120',
  'M126 150 C108 196 106 250 114 296',
  'M182 150 C200 196 204 250 196 296',
  'M112 282 C84 284 74 254 86 228',
];

export default function Boceto({ className, intento: conIntento = false }: { className?: string; intento?: boolean }) {
  return (
    <svg className={[styles.boceto, className ?? ''].join(' ')} viewBox="70 30 200 300" aria-hidden focusable="false">
      {conIntento && (
        <g className={styles.intento}>
          <g transform="translate(-9 7)">
            {intento.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          {/* Donde pasó la goma: un frotado apenas más oscuro que el papel. */}
          <ellipse cx="104" cy="52" rx="24" ry="12" transform="rotate(-24 104 52)" />
          <ellipse cx="104" cy="52" rx="17" ry="8" transform="rotate(-24 104 52)" />
          <ellipse cx="82" cy="262" rx="16" ry="10" transform="rotate(32 82 262)" />
        </g>
      )}
      <g className={styles.guias}>
        {guias.map((d, i) => (
          <path key={i} d={d} pathLength={1} style={{ '--n': i } as CSSProperties} />
        ))}
      </g>
      <g className={styles.trazos}>
        {trazos.map((d, i) => (
          <path key={i} d={d} pathLength={1} style={{ '--n': i + 3 } as CSSProperties} />
        ))}
      </g>
      {/* La segunda pasada del lápiz, corrida un pelo. */}
      <g className={styles.repaso}>
        {trazos.slice(0, 4).map((d, i) => (
          <path key={i} d={d} pathLength={1} style={{ '--n': i + 14 } as CSSProperties} />
        ))}
      </g>
      <path className={styles.sombreado} d={sombreado} pathLength={1} style={{ '--n': 17 } as CSSProperties} />
      <ellipse cx="135" cy="99" rx="4.5" ry="5.5" className={styles.relleno} />
      <ellipse cx="170" cy="99" rx="4.5" ry="5.5" className={styles.relleno} />
      <ellipse cx="152" cy="121" rx="8" ry="5" className={styles.relleno} />
      <circle cx="152" cy="166" r="6" className={styles.medalla} pathLength={1} style={{ '--n': 18 } as CSSProperties} />
    </svg>
  );
}
