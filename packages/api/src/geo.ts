import { API_BASE_URL, apiGatewayFetch } from './functions';

export interface PuntoMapa {
  label: string;
  tipo?: 'barrio' | 'lugar' | 'direccion' | 'via';
  /** La vía o el barrio están bien, pero conviene revisar el punto en el mapa. */
  aproximada?: boolean;
  lat: number;
  lon: number;
}

export interface RutaCalculada {
  km: number;
  minutos: number;
  /** Coordenadas [lat, lon] listas para pintar en el mapa. */
  linea: Array<[number, number]>;
  /** true cuando el ruteador no respondió y el servidor estimó en línea recta × 1.3. */
  aproximada: boolean;
}

/** Plantilla de teselas OSM servidas (y cacheadas) por el Worker de Domix. */
export const TILE_URL = `${API_BASE_URL}/api/tiles/{z}/{x}/{y}.png`;

/** Centro de Buenaventura y caja de cobertura (SO, NE). */
export const BUENAVENTURA = { lat: 3.8801, lon: -77.0267 } as const;
export const CALI = { lat: 3.4372, lon: -76.5225 } as const;
export type CiudadDomix = 'buenaventura' | 'cali';
export const COBERTURA_BOUNDS: [[number, number], [number, number]] = [
  [3.3, -77.2],
  [3.98, -76.45],
];
/** Ciudad de un punto cubierto (los pedidos urbanos no cruzan de una a otra). */
export const ciudadDe = (p: { lon: number }): CiudadDomix =>
  p.lon > -76.75 ? 'cali' : 'buenaventura';

type FeatureCollection = {
  features?: Array<{
    geometry?: { coordinates?: [number, number] };
    properties?: {
      label?: string;
      name?: string;
      tipo?: PuntoMapa['tipo'];
      aproximada?: boolean;
    };
  }>;
};

function aPuntos(fc: FeatureCollection | null): PuntoMapa[] {
  return (fc?.features ?? []).flatMap((f) => {
    const co = f.geometry?.coordinates;
    if (!co) return [];
    return [
      {
        label: (f.properties?.label || f.properties?.name || 'Punto en el mapa').replace(
          /;[^,]*/g,
          '',
        ),
        lat: co[1],
        lon: co[0],
        ...(f.properties?.tipo ? { tipo: f.properties.tipo } : {}),
        ...(f.properties?.aproximada ? { aproximada: true } : {}),
      },
    ];
  });
}

export async function buscarDirecciones(
  q: string,
  signal?: AbortSignal,
  ciudad: CiudadDomix = 'buenaventura',
): Promise<PuntoMapa[]> {
  const texto = q.trim();
  if (!texto) return [];
  const { data } = await apiGatewayFetch<FeatureCollection>(
    `/api/geocode?q=${encodeURIComponent(texto)}&ciudad=${ciudad}`,
    signal ? { signal } : {},
  );
  return aPuntos(data);
}

export async function direccionDesdePunto(lat: number, lon: number): Promise<PuntoMapa | null> {
  const { data } = await apiGatewayFetch<FeatureCollection>(
    `/api/geocode/reverse?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}`,
  );
  const p = aPuntos(data)[0];
  return p ? { ...p, lat, lon } : null;
}

export async function calcularRuta(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
  paradas: Array<{ lat: number; lon: number }> = [],
): Promise<RutaCalculada | null> {
  const p = (x: { lat: number; lon: number }) => `${x.lat.toFixed(5)},${x.lon.toFixed(5)}`;
  const v = paradas.length ? `&v=${encodeURIComponent(paradas.map(p).join('|'))}` : '';
  const { data } = await apiGatewayFetch<{
    aproximada?: boolean;
    routes?: Array<{
      distance: number;
      duration: number;
      geometry: { coordinates: Array<[number, number]> };
    }>;
  }>(`/api/ruta?a=${p(a)}&b=${p(b)}${v}`);
  const r = data?.routes?.[0];
  if (!r) return null;
  return {
    km: Math.round((r.distance / 1000) * 10) / 10,
    minutos: Math.max(1, Math.round(r.duration / 60)),
    linea: r.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]),
    aproximada: Boolean(data?.aproximada),
  };
}
