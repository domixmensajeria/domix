/** Limpia códigos de seguimiento y referencias Wompi antes de enviar rutas a GTM/GA4 (doc 02, sec. 12). */
export function sanitizePathForAnalytics(pathname: string): string {
  return pathname
    .replace(/\/seguimiento\/[^/]+/g, '/seguimiento/[code]')
    .replace(/\/cali\/ticket\/[^/]+/g, '/cali/ticket/[code]');
}

export function isMeasurementAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('domix_medicion') === 'si';
  } catch {
    return false;
  }
}

export function trackPageView(pathname: string): void {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const gtmId = env?.VITE_GTM_ID;
  if (!gtmId || !isMeasurementAllowed() || typeof window === 'undefined') return;
  const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push({
    event: 'domix_pageview',
    page_path: sanitizePathForAnalytics(pathname),
  });
}
