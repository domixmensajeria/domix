/**
 * Motor avanzado de telemetría Domix (GTM + GA4 + Meta Pixel + Supabase / CAPI deduplicado).
 * Se inicializa una sola vez por sesión en `ScreenRouter`, sincroniza IDs dinámicos desde
 * `/api/tracking/config` (o Vite env), rastrea clics a WhatsApp, scroll por hitos (25/50/75/90%),
 * visibilidad de secciones y tiempo activo sin bloquear la navegación ni duplicar conversiones.
 */

import { ajustarGrabacion, marcarGrabacion } from './clarity';

export interface AttributionParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  gclid?: string;
  fbp?: string;
  fbc?: string;
}

export interface TrackEventOptions {
  eventName: string;
  eventId?: string;
  value?: number;
  currency?: string;
  metadata?: Record<string, unknown>;
  /** Nombre en Google Analytics cuando no es el de siempre: un clic nunca cuenta como registro o venta. */
  ga4?: string;
}

/** Nombres que GA4 reconoce en sus informes. */
const GA4_NOMBRES: Record<string, string> = {
  PageView: 'page_view',
  Purchase: 'purchase',
  CompleteRegistration: 'sign_up',
  Search: 'search',
  InitiateCheckout: 'begin_checkout',
  ViewContent: 'view_item',
  Lead: 'generate_lead',
  ClickWhatsApp: 'whatsapp_click',
  ClickCta: 'cta_click',
  ScrollDepth: 'scroll',
  SectionView: 'section_view',
  EngagedTime: 'engaged_time',
  Velocidad: 'web_vitals',
  ErrorApp: 'error_app',
  OnboardingStart: 'tutorial_begin',
};

/** Únicos datos que salen hacia Google; van siempre, para que uno viejo no se pegue al evento siguiente. */
const PARAMETROS = [
  'cta_label',
  'section',
  'intencion',
  'service',
  'method',
  'channel',
  'tipo',
  'percent_scrolled',
  'seconds',
  'lcp_ms',
  'inp_ms',
  'cls_mil',
  'error',
] as const;
const DE_CAMPANA = /^(utm_\w+|gclid|gbraid|wbraid|fbclid)$/;

/** Dirección sin códigos de pedidos, claves ni datos de nadie: solo la página y la campaña. */
export function urlLimpia(href: string): string {
  try {
    const u = new URL(href);
    const q = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      if (DE_CAMPANA.test(k)) q.set(k, v);
    });
    const cola = q.toString();
    return `${u.origin}${sanitizePathForAnalytics(u.pathname)}${cola ? `?${cola}` : ''}`;
  } catch {
    return '';
  }
}

/** Datos de la dirección que no dicen nada de nadie. */
const INOFENSIVO = /^(de|tipo|nicho|salida|puesto|servicio|tema)$/;

/**
 * Pantallas con el código de un pedido, una clave o un pago en la dirección. El medidor de Google
 * lee la dirección por su cuenta, así que ahí no se carga y, si ya estaba, se apaga.
 */
export function esPrivada(href: string): boolean {
  try {
    const u = new URL(href);
    if (sanitizePathForAnalytics(u.pathname) !== u.pathname) return true;
    return [...u.searchParams.keys()].some((k) => !DE_CAMPANA.test(k) && !INOFENSIVO.test(k));
  } catch {
    return true;
  }
}

/** Google mide las páginas públicas; el panel interno y las pruebas locales quedan por fuera. */
const sitioMedido = () =>
  /(^|\.)domixmensajeria\.com$/.test(location.hostname) && !location.hostname.startsWith('panel.');

const META_STANDARD_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'Purchase',
  'Lead',
  'CompleteRegistration',
  'Contact',
]);

let runtimeConfig: {
  meta_pixel_id: string;
  gtm_id: string;
  ga4_measurement_id: string;
  tracking_activo: boolean;
} = {
  meta_pixel_id: '',
  gtm_id: '',
  ga4_measurement_id: '',
  tracking_activo: true,
};

/** Propiedad de Google Analytics a la que envía el contenedor. */
const GA4 = 'G-37GYY1LHL3';
/** Página en la que se cargó Google: esa primera visita la cuenta él solo. */
let vistaDeGoogle: string | null = null;

let initialized = false;
let currentRoute = '/';
const scrollMilestonesFired = new Set<string>();
const observedSectionsFired = new Set<string>();

function readEnv(key: string): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.[key] ?? '').trim();
}

function getApiBase(): string {
  return (readEnv('VITE_API_URL') || 'https://api.domixmensajeria.com').replace(/\/$/, '');
}

/** Limpia códigos de seguimiento y referencias Wompi antes de enviar rutas a GTM/GA4/CAPI. */
export function sanitizePathForAnalytics(pathname: string): string {
  return pathname
    .replace(/\/seguimiento\/[^/]+/g, '/seguimiento/[code]')
    .replace(/\/cali\/ticket\/[^/]+/g, '/cali/ticket/[code]')
    .replace(/\/chat\/[^/]+/g, '/chat/[code]')
    .replace(/\/empresa\/cajas\/[^/]+/g, '/empresa/cajas/[code]');
}

export function isMeasurementAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('domix_medicion') === 'si' && runtimeConfig.tracking_activo;
  } catch {
    return false;
  }
}

/** Lo que se acepta: 2 suma la grabación de pantallas. */
const PERMISO = '2';

/** `null` mientras la persona no haya decidido. */
export function permisoMedicion(): 'si' | 'no' | null {
  try {
    const v = window.localStorage.getItem('domix_medicion');
    // Quien aceptó antes de que se grabaran pantallas decide de nuevo.
    if (v === 'si' && window.localStorage.getItem('domix_medicion_v') !== PERMISO) return null;
    return v === 'si' || v === 'no' ? v : null;
  } catch {
    return 'no';
  }
}

/** Guarda la decisión de cookies. Al aceptar, la medición arranca en ese momento. */
export function decidirMedicion(si: boolean | null): void {
  try {
    if (si === null) window.localStorage.removeItem('domix_medicion');
    else {
      window.localStorage.setItem('domix_medicion', si ? 'si' : 'no');
      window.localStorage.setItem('domix_medicion_v', PERMISO);
    }
  } catch {
    /* sin almacenamiento no se mide */
  }
  if (si) {
    cargarMedidores();
    trackPageView(window.location.pathname);
  } else {
    const raiz = window.location.hostname.split('.').slice(-2).join('.');
    for (const c of document.cookie.split(';').map((x) => x.split('=')[0]!.trim()))
      if (/^_(ga|gcl|fb|cl)/.test(c))
        for (const d of [window.location.hostname, raiz])
          document.cookie = `${c}=; Max-Age=0; path=/; domain=.${d}`;
    sessionStorage.removeItem('domix_utm_attr');
    (window as unknown as { clarity?: (x: string) => void }).clarity?.('stop');
  }
  window.dispatchEvent(new Event('domix-cookies'));
}

function cargarMedidores(): void {
  if (!isMeasurementAllowed()) return;
  // Una sola vía hacia Google: con las dos, cada evento se contaría doble.
  const privada = esPrivada(window.location.href);
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA4}`] = privada;
  if (sitioMedido() && !privada) {
    if (runtimeConfig.gtm_id) injectGtm(runtimeConfig.gtm_id);
    else if (runtimeConfig.ga4_measurement_id) injectGa4(runtimeConfig.ga4_measurement_id);
  }
  if (sitioMedido() && permisoMedicion() === 'si')
    ajustarGrabacion(window.location.href, esPrivada);
  if (runtimeConfig.meta_pixel_id) injectMetaPixel(runtimeConfig.meta_pixel_id);
  getPersistedAttribution();
  if (!privada) soltarCompras();
}

export function buildFbc(fbclid: string, timestampMs = Date.now()): string {
  const clean = fbclid.trim();
  return clean ? `fb.1.${Math.floor(timestampMs / 1000)}.${clean}` : '';
}

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const hit = document.cookie
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : '';
}

export function extractAttributionParams(
  search: string,
  existingFbp = '',
  existingFbc = '',
): AttributionParams {
  const q = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const out: AttributionParams = {};
  const keys = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'fbclid',
    'gclid',
  ] as const;
  for (const k of keys) {
    const val = q.get(k)?.trim();
    if (val) out[k] = val;
  }
  if (existingFbp) out.fbp = existingFbp;
  if (existingFbc) out.fbc = existingFbc;
  else if (out.fbclid) out.fbc = buildFbc(out.fbclid);
  return out;
}

function getPersistedAttribution(): AttributionParams {
  if (typeof window === 'undefined') return {};
  const fbp = readCookie('_fbp');
  const fbc = readCookie('_fbc');
  const fresh = extractAttributionParams(window.location.search, fbp, fbc);
  try {
    const saved = JSON.parse(sessionStorage.getItem('domix_utm_attr') || '{}') as AttributionParams;
    const merged: AttributionParams = { ...saved, ...fresh };
    sessionStorage.setItem('domix_utm_attr', JSON.stringify(merged));
    return merged;
  } catch {
    return fresh;
  }
}

export function newEventId(prefix = 'dx'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function injectGtm(gtmId: string): void {
  if (!gtmId || typeof document === 'undefined' || document.getElementById('domix-gtm-js')) return;
  const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
  w.dataLayer = w.dataLayer ?? [];
  // Al principio de la fila: la primera visita ya pudo quedar anotada antes de cargar.
  w.dataLayer.unshift({ 'gtm.start': Date.now(), event: 'gtm.js' });
  vistaDeGoogle = location.pathname;
  const s = document.createElement('script');
  s.id = 'domix-gtm-js';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(s);
}

function injectGa4(ga4Id: string): void {
  if (!ga4Id || typeof document === 'undefined' || document.getElementById('domix-ga4-js')) return;
  const w = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };
  w.dataLayer = w.dataLayer ?? [];
  if (!w.gtag) {
    // Google solo atiende el objeto `arguments`; una lista común la ignora.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer?.push(arguments);
    };
  }
  const s = document.createElement('script');
  s.id = 'domix-ga4-js';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
  document.head.appendChild(s);
  w.gtag('js', new Date());
  w.gtag('config', ga4Id);
  vistaDeGoogle = location.pathname;
}

function injectMetaPixel(pixelId: string): void {
  if (!pixelId || typeof document === 'undefined' || document.getElementById('domix-fbq-js')) {
    return;
  }
  type FbqFunction = ((...args: unknown[]) => void) & {
    callMethod?: (...args: unknown[]) => void;
    queue?: unknown[][];
    loaded?: boolean;
    version?: string;
    push?: unknown;
  };
  const w = window as unknown as {
    fbq?: FbqFunction;
    _fbq?: unknown;
  };
  if (!w.fbq) {
    const queue: unknown[][] = [];
    const fbqFn: FbqFunction = function fbq(...args: unknown[]) {
      if (typeof fbqFn.callMethod === 'function') {
        fbqFn.callMethod(...args);
      } else {
        queue.push(args);
      }
    };
    fbqFn.push = fbqFn;
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.queue = queue;
    w.fbq = fbqFn;
    if (!w._fbq) w._fbq = fbqFn;
  }
  const s = document.createElement('script');
  s.id = 'domix-fbq-js';
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  w.fbq('init', pixelId);
}

function sendCapiEvent(opts: TrackEventOptions, eventId: string, pagePath: string): void {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname;
  // Evita contaminar optimización de pauta con acciones internas del panel administrativo.
  if (host.startsWith('panel.')) return;

  const attr = getPersistedAttribution();
  const payload = JSON.stringify({
    event_name: opts.eventName,
    event_id: eventId,
    app_host: host,
    page_path: pagePath,
    page_url: urlLimpia(window.location.href),
    ...(typeof opts.value === 'number'
      ? { value: opts.value, currency: opts.currency || 'COP' }
      : {}),
    ...attr,
    metadata: opts.metadata ?? {},
  });

  const url = `${getApiBase()}/api/capi/evento`;
  try {
    if (typeof fetch === 'function') {
      void fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        credentials: 'omit',
      }).catch(() => undefined);
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
      navigator.sendBeacon(url, blob);
    }
  } catch {
    // Nunca interrumpir flujo UI si un bloqueador impide telemetría.
  }
}

export function trackDomixEvent(opts: TrackEventOptions): string {
  const eventId = opts.eventId || newEventId();
  if (!isMeasurementAllowed() || typeof window === 'undefined') return eventId;

  const pagePath = sanitizePathForAnalytics(window.location.pathname || currentRoute);
  const w = window as unknown as {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  };
  const ga4 = opts.ga4 ?? GA4_NOMBRES[opts.eventName] ?? opts.eventName.toLowerCase();

  // La visita con la que carga Google ya la cuenta él; las siguientes las cuenta la app.
  const repetida =
    opts.eventName === 'PageView' &&
    (vistaDeGoogle === null || vistaDeGoogle === window.location.pathname);
  if (opts.eventName === 'PageView' && vistaDeGoogle !== null && !repetida) vistaDeGoogle = '';
  const paraGoogle = !repetida && !esPrivada(window.location.href);
  w.dataLayer = w.dataLayer ?? [];
  if (paraGoogle)
    w.dataLayer.push({
      event: `domix_${opts.eventName.toLowerCase()}`,
      domix_event_name: opts.eventName,
      ga4_event: ga4,
      event_id: eventId,
      // Google descarta las compras sin identificador y une las repetidas.
      transaction_id: opts.eventName === 'Purchase' ? eventId : undefined,
      page_path: pagePath,
      page_location: urlLimpia(window.location.href),
      value: opts.value,
      currency: typeof opts.value === 'number' ? opts.currency || 'COP' : undefined,
      ...Object.fromEntries(PARAMETROS.map((k) => [k, opts.metadata?.[k]])),
    });

  if (paraGoogle && typeof w.gtag === 'function') {
    w.gtag('event', ga4, {
      event_id: eventId,
      // GA4 descarta las compras sin identificador de transacción.
      ...(opts.eventName === 'Purchase' ? { transaction_id: eventId } : {}),
      page_location: urlLimpia(window.location.href),
      ...(typeof opts.value === 'number'
        ? { value: opts.value, currency: opts.currency || 'COP' }
        : {}),
      ...Object.fromEntries(PARAMETROS.map((k) => [k, opts.metadata?.[k]])),
    });
  }

  if (typeof w.fbq === 'function' && !window.location.hostname.startsWith('panel.')) {
    const fbMethod = META_STANDARD_EVENTS.has(opts.eventName) ? 'track' : 'trackCustom';
    const fbEvent = opts.eventName === 'ClickWhatsApp' ? 'Contact' : opts.eventName;
    const fbPayload: Record<string, unknown> = {
      content_category: opts.metadata?.section ?? 'domix',
      ...(typeof opts.value === 'number'
        ? { value: opts.value, currency: opts.currency || 'COP' }
        : {}),
      ...(opts.metadata ?? {}),
    };
    w.fbq(fbMethod, fbEvent, fbPayload, { eventID: eventId });
  }

  marcarGrabacion(ga4, opts.metadata?.service);
  sendCapiEvent(opts, eventId, pagePath);
  return eventId;
}

export function trackWhatsAppClick(details: {
  href: string;
  label?: string;
  section?: string;
}): void {
  trackDomixEvent({
    eventName: 'ClickWhatsApp',
    metadata: {
      channel: 'whatsapp',
      href: details.href,
      cta_label: (details.label || 'WhatsApp').slice(0, 80),
      section: details.section || 'general',
    },
  });
}

export function trackPageView(pathname: string): void {
  currentRoute = pathname || '/';
  scrollMilestonesFired.clear();
  cargarMedidores();
  trackDomixEvent({
    eventName: 'PageView',
    metadata: { route: sanitizePathForAnalytics(pathname) },
  });
}

/** Velocidad que vivió la persona: cuándo vio la página, cuánto tardó en responder y si algo saltó. */
function medirVelocidad(): void {
  if (!('PerformanceObserver' in window)) return;
  let lcp = 0;
  let inp = 0;
  let cls = 0;
  const mirar = (type: string, f: (e: PerformanceEntry) => void) => {
    try {
      new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({
        type,
        buffered: true,
        ...(type === 'event' ? { durationThreshold: 40 } : {}),
      } as PerformanceObserverInit);
    } catch {
      /* este navegador no lo mide */
    }
  };
  mirar('largest-contentful-paint', (e) => (lcp = e.startTime));
  mirar('event', (e) => (inp = Math.max(inp, e.duration)));
  mirar('layout-shift', (e) => {
    const x = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
    if (!x.hadRecentInput) cls += x.value;
  });
  let enviado = false;
  document.addEventListener('visibilitychange', () => {
    if (enviado || document.visibilityState !== 'hidden' || !lcp) return;
    enviado = true;
    trackDomixEvent({
      eventName: 'Velocidad',
      metadata: {
        lcp_ms: Math.round(lcp),
        inp_ms: Math.round(inp),
        cls_mil: Math.round(cls * 1000),
      },
    });
  });
}

function attachGlobalListeners(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  // 1. Seguimiento global de clics a WhatsApp (a[href*="wa.me"]) + CTAs marcados
  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target as HTMLElement | null;
      const anchor = target?.closest(
        'a[href*="wa.me"], a[href*="api.whatsapp.com"]',
      ) as HTMLAnchorElement | null;
      if (anchor) {
        const sec = anchor.closest('section[id], footer, main, header');
        trackWhatsAppClick({
          href: anchor.href,
          label: anchor.textContent?.trim() || anchor.getAttribute('aria-label') || 'WhatsApp',
          section: sec?.id || sec?.tagName.toLowerCase() || 'general',
        });
        return;
      }

      const cta = target?.closest('[data-track-event]') as HTMLElement | null;
      if (cta?.dataset.trackEvent) {
        trackDomixEvent({
          eventName: cta.dataset.trackEvent,
          ga4: 'cta_click',
          metadata: {
            intencion: cta.dataset.trackEvent,
            cta_label: cta.textContent?.trim().slice(0, 80) || cta.dataset.trackLabel || 'cta',
            section: cta.closest('section[id]')?.id || 'general',
          },
        });
      }
    },
    { capture: true, passive: true },
  );

  // 2. Scroll depth tracking (25%, 50%, 75%, 90%) compatible con window y PhoneViewport
  const checkScrollDepth = (el?: HTMLElement) => {
    const docEl = el && el.scrollHeight > el.clientHeight ? el : document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - docEl.clientHeight);
    const current = el && el.scrollHeight > el.clientHeight ? el.scrollTop : window.scrollY;
    const pct = Math.min(100, Math.round((current / maxScroll) * 100));
    const cleanPath = sanitizePathForAnalytics(window.location.pathname || currentRoute);

    for (const milestone of [25, 50, 75, 90]) {
      const key = `${cleanPath}:${milestone}`;
      if (pct >= milestone && !scrollMilestonesFired.has(key)) {
        scrollMilestonesFired.add(key);
        trackDomixEvent({
          eventName: 'ScrollDepth',
          metadata: { percent_scrolled: milestone, route: cleanPath },
        });
      }
    }
  };

  let scrollTimer: ReturnType<typeof setTimeout> | undefined;
  const onAnyScroll = (ev: Event) => {
    if (scrollTimer) clearTimeout(scrollTimer);
    const el = ev.target instanceof HTMLElement ? ev.target : undefined;
    scrollTimer = setTimeout(() => checkScrollDepth(el), 160);
  };
  window.addEventListener('scroll', onAnyScroll, { passive: true });
  document.addEventListener('scroll', onAnyScroll, { capture: true, passive: true });

  // 3. Visibilidad de secciones (#servicios, #cali, #comercios, #conductores)
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).id;
          const cleanPath = sanitizePathForAnalytics(window.location.pathname);
          const key = `${cleanPath}#${id}`;
          if (id && !observedSectionsFired.has(key)) {
            observedSectionsFired.add(key);
            trackDomixEvent({
              eventName: 'SectionView',
              metadata: { section: id, route: cleanPath },
            });
          }
        }
      },
      { threshold: 0.35 },
    );

    const scanSections = () => {
      document.querySelectorAll('section[id]').forEach((el) => io.observe(el));
    };
    scanSections();
    setTimeout(scanSections, 1200);
  }

  medirVelocidad();
  // Un error por tipo y visita, sin cifras: solo sirve para saber qué arreglar.
  const vistos = new Set<string>();
  const alFallar = (m: unknown) => {
    const error = String(m ?? '')
      .replace(/https?:\S+/g, '')
      .replace(/\d+/g, '#')
      .slice(0, 90)
      .trim();
    if (!error || error === 'Script error.' || vistos.has(error) || vistos.size > 4) return;
    vistos.add(error);
    trackDomixEvent({ eventName: 'ErrorApp', metadata: { error } });
  };
  window.addEventListener('error', (e) => alFallar(e.message));
  window.addEventListener('unhandledrejection', (e) =>
    alFallar(e.reason instanceof Error ? e.reason.message : ''),
  );

  // 4. Tiempo comprometido en página (15s, 30s, 60s)
  for (const seconds of [15, 30, 60]) {
    setTimeout(() => {
      if (document.visibilityState === 'visible') {
        trackDomixEvent({
          eventName: 'EngagedTime',
          metadata: { seconds },
        });
      }
    }, seconds * 1000);
  }
}

export function initDomixTracking(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  runtimeConfig = {
    meta_pixel_id: readEnv('VITE_META_PIXEL_ID'),
    gtm_id: readEnv('VITE_GTM_ID'),
    ga4_measurement_id: readEnv('VITE_GA4_ID'),
    tracking_activo: true,
  };

  cargarMedidores();
  attachGlobalListeners();

  // Sincronización dinámica con Supabase / API (sin reconstruir frontends al cargar Pixel/GTM/GA4)
  void fetch(`${getApiBase()}/api/tracking/config`)
    .then((r) => (r.ok ? r.json() : null))
    .then((cfg: Partial<typeof runtimeConfig> | null) => {
      if (!cfg) return;
      runtimeConfig = {
        meta_pixel_id: cfg.meta_pixel_id || runtimeConfig.meta_pixel_id,
        gtm_id: cfg.gtm_id || runtimeConfig.gtm_id,
        ga4_measurement_id: cfg.ga4_measurement_id || runtimeConfig.ga4_measurement_id,
        tracking_activo: cfg.tracking_activo !== false,
      };
      cargarMedidores();
    })
    .catch(() => undefined);
}

const COMPRAS = 'domix_compras';
type Compra = { referencia: string; valor: number; servicio: string; enviada?: boolean };
const leerCompras = (): Compra[] => {
  try {
    return JSON.parse(window.localStorage.getItem(COMPRAS) ?? '[]') as Compra[];
  } catch {
    return [];
  }
};

/** Cuenta las ventas que esperaban una página pública. */
function soltarCompras(): void {
  const lista = leerCompras();
  if (!lista.some((c) => !c.enviada)) return;
  window.localStorage.setItem(
    COMPRAS,
    JSON.stringify(lista.map((c) => ({ ...c, enviada: true })).slice(-20)),
  );
  for (const c of lista)
    if (!c.enviada)
      trackDomixEvent({
        eventName: 'Purchase',
        eventId: c.referencia,
        value: c.valor,
        metadata: { service: c.servicio, method: 'card' },
      });
}

/**
 * Venta pagada en línea, una sola vez por pago aunque se vuelva a abrir la página. Al volver del
 * pago la dirección lleva el código: la venta se anota y sale en la siguiente página pública.
 */
export function medirCompra(referencia: string, valor: number, servicio: string): void {
  if (!isMeasurementAllowed()) return;
  const lista = leerCompras();
  if (lista.some((c) => c.referencia === referencia)) return;
  try {
    window.localStorage.setItem(
      COMPRAS,
      JSON.stringify([...lista, { referencia, valor, servicio }]),
    );
  } catch {
    return;
  }
  if (!esPrivada(window.location.href)) soltarCompras();
}
