export type AppId = 'cliente' | 'negocios' | 'operadores' | 'panel';

const DEFAULTS: Record<AppId, string> = {
  cliente: 'https://domixmensajeria.com',
  negocios: 'https://negocios.domixmensajeria.com',
  operadores: 'https://app.domixmensajeria.com',
  panel: 'https://panel.domixmensajeria.com',
};

type EnvBag = { env?: Record<string, string | undefined> };

/** URL absoluta de otra app del ecosistema. Sobrescribible con `VITE_URL_<APP>` (dev/staging). */
export function appUrl(app: AppId, path = '/'): string {
  const env = (import.meta as unknown as EnvBag).env;
  const base = env?.[`VITE_URL_${app.toUpperCase()}`] ?? DEFAULTS[app];
  return `${base.replace(/\/$/, '')}${path}`;
}

/** Referencias que Wompi usa para redirigir de vuelta (contrato con `wompi-firma`). */
export const WOMPI_REF = /^DX[CSV]?-[A-Z0-9]{16}$/;
export type WompiFlow = 'conductor' | 'cliente' | 'servicio' | 'viaje';
export function wompiFlow(ref: string): WompiFlow | null {
  if (!WOMPI_REF.test(ref)) return null;
  if (ref.startsWith('DXC-')) return 'cliente';
  if (ref.startsWith('DXS-')) return 'servicio';
  if (ref.startsWith('DXV-')) return 'viaje';
  return 'conductor';
}
