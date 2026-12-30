/**
 * Lee el catálogo de Firestore, en el servidor (ADR 022). Vive en lib/server/ porque usa
 * firebase-admin (regla `solo-servidor` de scripts/hooks/guardia.reglas.sh): al navegador
 * no le llega nada de Firebase, la página recibe el catálogo ya traducido.
 *
 * `firebase-admin` entra en App Hosting con la cuenta del servicio y en `next dev` con
 * `gcloud auth application-default login`: sin claves en el repo. Como se saltea las
 * reglas, acá se lee SÓLO `productos` (nunca `privado/`), con el mismo tope que las reglas
 * le piden a cualquiera, y `traducir` descarta lo apagado.
 *
 * LA CACHÉ dura menos de 5 minutos A PROPÓSITO: con 5 o más, Next lee Firestore al
 * compilar (cacheLife, "Prerendering behavior") y en el CI no hay credenciales. Con
 * menos, la lectura pasa cuando entra una visita, y la página la espera adentro de un
 * <Suspense>. El stock que se ve puede estar atrasado unos minutos; el que vale lo
 * decide `crearPedido` al comprar.
 */
import { cacheLife } from 'next/cache';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { vistas, type Angulo, type PoseFigura } from '@/marca';
import { leerClaveMarca, traducir, type ResolverFoto } from '../catalogo/traducir.ts';
import type { Catalogo } from '../catalogo/tipos.ts';

/** El mismo tope que las reglas le piden a una lista pública (firestore.rules). */
const TOPE = 100;

/** El orden de las vistas en la ficha: la de espaldas va última (PoseDeLaCaja la usa). */
const ANGULOS: readonly Angulo[] = ['frente', 'tres-cuartos', 'costado', 'espalda'];

const esPose = (pose: string): pose is PoseFigura => Object.prototype.hasOwnProperty.call(vistas, pose);
const esAngulo = (angulo: string): angulo is Angulo => (ANGULOS as readonly string[]).includes(angulo);

/** Una URL pasa como está; una clave de marca, al render de @/marca con sus otras vistas. */
const resolverFoto: ResolverFoto = (texto) => {
  if (texto.startsWith('https://')) return { foto: texto };
  const clave = leerClaveMarca(texto);
  if (!clave || !esPose(clave.pose) || !esAngulo(clave.angulo)) return null;
  const pose = vistas[clave.pose];
  const angulo = clave.angulo;
  return {
    foto: pose[angulo],
    otras: ANGULOS.filter((a) => a !== angulo).map((a) => pose[a]),
  };
};

function firestore() {
  // App Hosting define GOOGLE_CLOUD_PROJECT; en `next dev`, el proyecto de la tienda.
  if (getApps().length === 0) initializeApp({ projectId: process.env.GOOGLE_CLOUD_PROJECT ?? 'zuko-3d' });
  return getFirestore();
}

export async function leerCatalogo(): Promise<Catalogo> {
  'use cache';
  // Menos de 5 minutos de `expire`: ver arriba. Se refresca a los 4.
  cacheLife({ stale: 60, revalidate: 240, expire: 290 });

  // En el orden en que se cargaron: sin orden, Firestore los devuelve por id, que es al azar.
  const snap = await firestore().collection('productos').orderBy('creadoEn').limit(TOPE).get();
  const { catalogo, problemas } = traducir(
    snap.docs.map((d) => ({ id: d.id, data: d.data() })),
    resolverFoto,
  );
  for (const problema of problemas) console.warn(`catálogo: ${problema}`);
  return catalogo;
}
