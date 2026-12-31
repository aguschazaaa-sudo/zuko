/**
 * Le pregunta a `cotizarEnvio` cuánto sale mandar lo del carrito (ADR 021). Corre en el
 * NAVEGADOR y se baja recién con la primera cotización (app/tienda/PanelConEnvio.tsx): trae
 * el SDK de Firebase, que nadie más usa en la tienda.
 *
 * App Check demuestra que la llamada sale de esta tienda, con reCAPTCHA Enterprise sin
 * cartel: sin eso la function contesta 401. La clave sólo anda en los dominios de la tienda
 * y en localhost.
 */
import { getApp, getApps, initializeApp } from 'firebase/app';
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { respuestaCotizarEnvio, type SolicitudCotizarEnvio } from '../contratos/index.ts';
import { nombrar, type Cotizar } from './cuentas.ts';

// Públicos por diseño: viajan al navegador de cualquiera. Lo que protege la base son las
// reglas y App Check, no esconder esto.
const CONFIG = {
  projectId: 'zuko-3d',
  appId: '1:327553320820:web:16d9d3b51f05cc5f91ce21',
  apiKey: 'AIzaSyDPSElYu-6BGTEXcD6uQU1_A7sQx8OuBqY',
};
const CLAVE_RECAPTCHA = '6LeO81QuAAAAANnlRuetINavLx5Ek7VkGdQYb2yT';
/** La misma que las functions (functions/src/funciones/comun/llamada.ts). */
const REGION = 'us-east4';

function app() {
  if (getApps().length > 0) return getApp();
  const nueva = initializeApp(CONFIG);
  initializeAppCheck(nueva, { provider: new ReCaptchaEnterpriseProvider(CLAVE_RECAPTCHA), isTokenAutoRefreshEnabled: false });
  return nueva;
}

/** Lanza si no se pudo preguntar. Que no haya precio no es un error: vuelve con su motivo. */
export const cotizar: Cotizar = async (cp, lineas) => {
  // Le pregunta a Andreani en el momento: suelen ser unos 12 segundos; el servidor corta a los 30.
  const llamar = httpsCallable<SolicitudCotizarEnvio, unknown>(getFunctions(app(), REGION), 'cotizarEnvio', { timeout: 45_000 });
  const { data } = await llamar({ cp, lineas: [...lineas] });
  const { opciones, motivo } = respuestaCotizarEnvio.parse(data);
  if (opciones.length > 0) {
    return {
      tipo: 'opciones',
      domicilio: opciones.find((o) => o.modo === 'domicilio')?.costo ?? null,
      retiros: opciones.flatMap((o) => {
        if (o.modo !== 'sucursal') return [];
        const { tipo, id, nombre, direccion, horario } = o.puntoRetiro;
        return [{ id, adherido: tipo === 'hop', nombre: nombrar(nombre), direccion, horario, costo: o.costo }];
      }),
    };
  }
  return { tipo: 'sin-precio', motivo: motivo ?? 'No tenemos precio de envío para ese código postal.' };
};
