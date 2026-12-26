/**
 * Grabación de pantallas con Clarity. Solo corre con permiso y en pantallas sin datos de nadie: en
 * la app todo el texto viaja tapado, y los campos de escritura van tapados siempre.
 */
type Clarity = ((...a: unknown[]) => void) & { q?: unknown[]; v?: unknown; t?: unknown };
type ConClarity = { clarity?: Clarity };
const PROYECTO = 'zl90rqukfn';
const ventana = () => window as unknown as ConClarity;

/** Páginas de la app que se pueden grabar. Pedidos, cuenta, chat, tiquetes y paneles nunca. */
const APP =
  /^\/($|servicios$|bienvenida$|pedir($|\/)|mandados$|mensajeria$|cali$|cali\/encomienda$|masiva$|logistica$|registro($|\/)|legal($|\/)|terminos$|privacidad$)/;
const TRABAJO = /^\/($|registro($|\/))/;

export function sePuedeGrabar(href: string, privada: (h: string) => boolean): boolean {
  try {
    const { hostname, pathname } = new URL(href);
    if (privada(href)) return false;
    if (hostname === 'negocios.domixmensajeria.com') return true;
    if (hostname === 'app.domixmensajeria.com') return TRABAJO.test(pathname);
    return hostname === 'domixmensajeria.com' && APP.test(pathname);
  } catch {
    return false;
  }
}

let grabando = false;
let vigilado = false;

function arrancar(): void {
  const w = ventana();
  const abierto = !location.hostname.startsWith('negocios.');
  if (abierto) document.documentElement.setAttribute('data-clarity-mask', 'true');
  document.getElementById('domix-clarity-js')?.remove();
  const c: Clarity = function clarity() {
    // eslint-disable-next-line prefer-rest-params
    (c.q ??= []).push(arguments);
  };
  w.clarity = c;
  const s = document.createElement('script');
  s.id = 'domix-clarity-js';
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${PROYECTO}`;
  document.head.prepend(s);
  // Estadística sí; perfiles de publicidad de Microsoft no.
  c('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  c(
    'set',
    'sitio',
    location.hostname.split('.')[0] === 'domixmensajeria'
      ? 'cliente'
      : location.hostname.split('.')[0],
  );
  c('set', 'tema', document.documentElement.dataset.tema ?? 'negro');
  c('set', 'idioma', document.documentElement.lang || 'es');
  grabando = true;
}

/** Se detiene antes de que la dirección cambie: el grabador la lee apenas cambia. */
export function ajustarGrabacion(href: string, privada: (h: string) => boolean): void {
  const si = sePuedeGrabar(href, privada);
  if (!si && grabando) {
    grabando = false;
    ventana().clarity?.('stop');
  } else if (si && !grabando && href === location.href) arrancar();
  vigilar(privada);
}

function vigilar(privada: (h: string) => boolean): void {
  if (!vigilado) {
    vigilado = true;
    addEventListener(
      'popstate',
      () => {
        if (grabando && !sePuedeGrabar(location.href, privada))
          ajustarGrabacion(location.href, privada);
      },
      { capture: true },
    );
  }
  for (const k of ['pushState', 'replaceState'] as const) {
    const antes = history[k] as History['pushState'] & { domix?: boolean };
    if (antes.domix) continue;
    const nuevo: typeof antes = function (this: History, estado, titulo, url) {
      if (grabando && url != null) {
        const destino = new URL(String(url), location.href).href;
        if (!sePuedeGrabar(destino, privada)) ajustarGrabacion(destino, privada);
      }
      return antes.call(this, estado, titulo, url);
    };
    nuevo.domix = true;
    history[k] = nuevo;
  }
}

const IMPORTAN =
  /^(purchase|sign_up|login|generate_lead|begin_checkout|whatsapp_click|cta_click|error_app)$/;
/** Marca en la grabación lo que pasó, para buscar «quienes iniciaron un pago», por ejemplo. */
export function marcarGrabacion(evento: string, servicio?: unknown): void {
  if (!grabando || !IMPORTAN.test(evento)) return;
  const c = ventana().clarity;
  c?.('event', evento);
  if (typeof servicio === 'string') c?.('set', 'servicio', servicio);
  if (/^(purchase|begin_checkout|error_app)$/.test(evento)) c?.('upgrade', evento);
}
