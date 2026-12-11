import type { ReactNode } from 'react';
import Aclaraciones from './Aclaraciones';
import { Archivos, DibujoDeGata, EtiquetaDeEnvio, Muestras, ParaImprimir } from './Asomes';
import ComoPedir from './ComoPedir';
import ExisteODisena from './ExisteODisena';
import PediTuDiseno from './PediTuDiseno';
import QueSeImprime from './QueSeImprime';

/**
 * El contenido de las estaciones 2 a 6 del recorrido (ADR 012, tarea 3), por el
 * `id` de camino.ts: lo que hay en la estación y lo que va en su hoja que asoma
 * hacia la anterior. La llegada (estación 1) la arma Recorrido.
 */
export const contenidos: Record<string, { cuerpo: ReactNode; asoma: ReactNode }> = {
  'que-se-imprime': { cuerpo: <QueSeImprime />, asoma: <ParaImprimir /> },
  'existe-o-se-disena': { cuerpo: <ExisteODisena />, asoma: <Archivos /> },
  'como-pedir': { cuerpo: <ComoPedir />, asoma: <EtiquetaDeEnvio /> },
  aclaraciones: { cuerpo: <Aclaraciones />, asoma: <Muestras /> },
  'pedi-tu-diseno': { cuerpo: <PediTuDiseno />, asoma: <DibujoDeGata /> },
};
