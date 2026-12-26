import { Hono } from 'hono';
import { buscarLugares, direccionCercana, plano, type Lugar } from './lugares';

/** Cobertura: Buenaventura y Cali (oeste, sur, este, norte). */
const CIUDADES = {
  buenaventura: {
    nombre: 'Buenaventura',
    lat: 3.8801,
    lon: -77.0267,
    bbox: [-77.2, 3.78, -76.88, 3.98],
  },
  cali: { nombre: 'Cali', lat: 3.4372, lon: -76.5225, bbox: [-76.62, 3.3, -76.45, 3.56] },
} as const;
type Ciudad = keyof typeof CIUDADES;

const VIAS: Array<[RegExp, string]> = [
  [/\b(cl|cll|clle)\b\.?/gi, 'Calle'],
  [/\b(cra|cr|kra|kr|crr)\b\.?/gi, 'Carrera'],
  [/\b(av|avda)\b\.?/gi, 'Avenida'],
  [/\b(dg|diag)\b\.?/gi, 'Diagonal'],
  [/\b(tv|transv)\b\.?/gi, 'Transversal'],
];
/** "cra 5 # 10-20" → { completa: "Carrera 5 # 10-20", via: "Carrera 5" }. */
export function normalizarDireccion(q: string): { completa: string; via: string | null } {
  let completa = q;
  for (const [re, v] of VIAS) completa = completa.replace(re, v);
  completa = completa.replace(/\s+/g, ' ').trim();
  const m = completa.match(
    /^((?:Calle|Carrera|Avenida|Diagonal|Transversal)\s+\d+\s?[a-z]?)\s*(?:#|No\.?\s|n[°º])/i,
  );
  return { completa, via: m?.[1]?.trim() ?? null };
}

const UA = 'DomixMaps/1.0 (+https://domixmensajeria.com; contacto operaciones)';
const TILE_HOSTS = [
  'tile.openstreetmap.org',
  'a.tile.openstreetmap.org',
  'b.tile.openstreetmap.org',
];

/** Pone en 0 los nombres de variables opcionales: se pueden apuntar a servidores propios. */
type GeoEnv = { GEOCODER_URL?: string; OSRM_URL?: string; SUPABASE_SERVICE_ROLE_KEY?: string };

function tileToBounds(z: number, x: number, y: number) {
  const n = 2 ** z;
  const lonWest = (x / n) * 360 - 180;
  const lonEast = ((x + 1) / n) * 360 - 180;
  const latNorth = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const latSouth = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / n))) * 180) / Math.PI;
  return { lonWest, lonEast, latSouth, latNorth };
}

function insideColombia(
  latSouth: number,
  latNorth: number,
  lonWest: number,
  lonEast: number,
): boolean {
  return latNorth >= -4.5 && latSouth <= 13.8 && lonEast >= -82.0 && lonWest <= -66.5;
}

function parseCoords(raw: string | undefined): [number, number] | null {
  if (!raw) return null;
  const parts = raw.split(',').map((s) => Number(s.trim()));
  if (parts.length !== 2) return null;
  const [lat, lon] = parts;
  if (lat === undefined || lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon))
    return null;
  if (lat < 2.0 || lat > 5.5 || lon < -78.2 || lon > -75.0) return null;
  return [Number(lat.toFixed(5)), Number(lon.toFixed(5))];
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** fetch con tiempo límite y User-Agent identificable (los servidores públicos lo exigen). */
async function fetchJson(
  url: string,
  timeoutMs = 6000,
  extra: Record<string, string> = {},
): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': UA, ...extra },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function withEdgeCache(
  c: { executionCtx: { waitUntil(p: Promise<unknown>): void } },
  cacheKeyUrl: string,
  maxAgeSeconds: number,
  producer: () => Promise<Response>,
): Promise<Response> {
  // En el shim local de Node no existe `caches`: se omite el caché y se sirve directo.
  const cache =
    typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;
  if (!cache) return producer();
  const cacheKey = new Request(cacheKeyUrl, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const fresh = await producer();
  if (fresh.ok) {
    const res = new Response(fresh.body, fresh);
    res.headers.set('Cache-Control', `public, max-age=${maxAgeSeconds}`);
    try {
      c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
    } catch {
      /* sin executionCtx (pruebas) */
    }
    return res;
  }
  return fresh;
}

export type GeoFeature = {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: {
    name: string;
    label: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    source: string;
    /** barrio, lugar, direccion o via: la app escoge el ícono. */
    tipo?: string;
    aproximada?: boolean;
  };
};

const CIUDAD_NOMBRE = { buenaventura: 'Buenaventura', cali: 'Cali' } as const;
function propia(l: Lugar, ciudad: Ciudad): GeoFeature {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [l.lon, l.lat] },
    properties: {
      name: l.nombre,
      label: [l.nombre, l.zona && l.zona !== l.nombre ? l.zona : '', CIUDAD_NOMBRE[ciudad]]
        .filter(Boolean)
        .join(', '),
      district: l.zona,
      city: CIUDAD_NOMBRE[ciudad],
      source: 'domix',
      tipo: l.tipo,
      ...(l.aproximada ? { aproximada: true } : {}),
    },
  };
}

/** OSM a veces junta nombres con `;`: se queda con el primero. */
const limpio = (t?: string) => t?.split(';')[0]?.trim();

function label(p: {
  name?: string;
  street?: string;
  housenumber?: string;
  district?: string;
  city?: string;
}) {
  const via = [p.street, p.housenumber].filter(Boolean).join(' ');
  const nombre = limpio(p.name);
  return [nombre && nombre !== via ? nombre : '', via, p.district, p.city]
    .filter((s, i, a) => s && a.indexOf(s) === i)
    .join(', ');
}

type PhotonRes = {
  features?: Array<{
    geometry?: { coordinates?: [number, number] };
    properties?: Record<string, string | undefined>;
  }>;
};

function fromPhoton(json: unknown): GeoFeature[] {
  const out: GeoFeature[] = [];
  for (const f of (json as PhotonRes | null)?.features ?? []) {
    const co = f.geometry?.coordinates;
    const p = f.properties ?? {};
    if (!co) continue;
    const base = {
      name: p.name ?? p.street ?? '',
      street: p.street,
      housenumber: p.housenumber,
      district: p.district ?? p.locality ?? p.suburb,
      city: p.city ?? p.county,
    };
    out.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [co[0], co[1]] },
      properties: { ...base, label: label(base), source: 'photon' },
    });
  }
  return out;
}

type NominatimItem = {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string | undefined>;
};

function fromNominatim(json: unknown): GeoFeature[] {
  const out: GeoFeature[] = [];
  for (const it of Array.isArray(json) ? (json as NominatimItem[]) : []) {
    const lat = Number(it.lat);
    const lon = Number(it.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const a = it.address ?? {};
    const base = {
      name: it.name || a.road || '',
      street: a.road,
      housenumber: a.house_number,
      district: a.neighbourhood ?? a.suburb ?? a.quarter,
      city: a.city ?? a.town ?? a.municipality ?? a.county,
    };
    out.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: {
        ...base,
        label: label(base) || (it.display_name ?? '').split(',').slice(0, 3).join(','),
        source: 'nominatim',
      },
    });
  }
  return out;
}

/** Busca primero en Photon (propio si hay GEOCODER_URL, si no el público) y luego en Nominatim. */
async function consultar(texto: string, ciudad: Ciudad, env: GeoEnv): Promise<GeoFeature[]> {
  const c = CIUDADES[ciudad];
  const [oeste, sur, este, norte] = c.bbox;
  const photonBase = env.GEOCODER_URL?.replace(/\/$/, '') ?? 'https://photon.komoot.io';
  const p = fromPhoton(
    await fetchJson(
      `${photonBase}/api/?q=${encodeURIComponent(texto)}&limit=10&lat=${c.lat}&lon=${c.lon}&bbox=${c.bbox.join(',')}`,
    ),
  );
  if (p.length) return p;
  return fromNominatim(
    await fetchJson(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&countrycodes=co&bounded=1&viewbox=${oeste},${norte},${este},${sur}&q=${encodeURIComponent(`${texto}, ${c.nombre}`)}`,
    ),
  );
}

/** Primero el buscador propio (al instante); la red solo completa cuando faltan opciones. */
async function buscarDirecciones(q: string, ciudad: Ciudad, env: GeoEnv): Promise<GeoFeature[]> {
  const propias = buscarLugares(q, ciudad).map((l) => propia(l, ciudad));
  if (propias.length >= 3 || q.trim().length < 4) return propias;
  const vistas = new Set(propias.map((f) => plano(f.properties.name)));
  const otras = (await buscarFuera(q, ciudad, env)).filter(
    (f) => !vistas.has(plano(f.properties.name)),
  );
  return [...propias, ...otras].slice(0, 7);
}

async function buscarFuera(q: string, ciudad: Ciudad, env: GeoEnv): Promise<GeoFeature[]> {
  const { completa, via } = normalizarDireccion(q);
  const exactas = await consultar(completa, ciudad, env);
  if (exactas.length || !via) return exactas;
  // OSM casi no tiene la numeración colombiana: se ofrece la vía y la persona ajusta el pin.
  return (await consultar(via, ciudad, env)).map((f) => ({
    ...f,
    properties: {
      ...f.properties,
      label: [completa, f.properties.district, CIUDADES[ciudad].nombre, 'aproximada']
        .filter(Boolean)
        .join(', '),
    },
  }));
}

async function direccionDesde(lat: number, lon: number, env: GeoEnv): Promise<GeoFeature | null> {
  const cerca = lon < -76.75 ? direccionCercana(lat, lon) : null;
  if (cerca) return propia(cerca, 'buenaventura');
  const photonBase = env.GEOCODER_URL?.replace(/\/$/, '') ?? 'https://photon.komoot.io';
  const p = fromPhoton(await fetchJson(`${photonBase}/reverse?lat=${lat}&lon=${lon}&limit=1`));
  if (p[0]) return p[0];
  const n = fromNominatim([
    await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lon}`,
    ),
  ]);
  return n[0] ?? null;
}

export const geoRoutes = new Hono<{ Bindings: GeoEnv }>();

geoRoutes.get('/geocode', async (c) => {
  const q = (c.req.query('q') ?? '').trim().slice(0, 120);
  if (!q) return c.json({ features: [] });

  const ciudad: Ciudad =
    c.req.query('ciudad') === 'cali' || /\bcali\b/i.test(q) ? 'cali' : 'buenaventura';
  const key = `https://cache.domixmensajeria.com/geocode4?c=${ciudad}&q=${encodeURIComponent(q.toLowerCase())}`;
  return withEdgeCache(c, key, 86_400, async () => {
    const features = await buscarDirecciones(q, ciudad, c.env ?? {});
    // Sin resultados NO se cachea (status 404 lógico) para reintentar pronto.
    if (!features.length) {
      return c.json({ features: [], aviso: 'sin_resultados' }, 200, {
        'Cache-Control': 'no-store',
      });
    }
    return c.json({ type: 'FeatureCollection', features });
  });
});

geoRoutes.get('/geocode/reverse', async (c) => {
  const p = parseCoords(`${c.req.query('lat')},${c.req.query('lon')}`);
  if (!p) return c.json({ error: 'Coordenadas fuera de cobertura o inválidas' }, 400);
  const key = `https://cache.domixmensajeria.com/reverse4?p=${p[0]},${p[1]}`;
  return withEdgeCache(c, key, 86_400, async () => {
    const f = await direccionDesde(p[0], p[1], c.env ?? {});
    if (!f) return c.json({ features: [] }, 200, { 'Cache-Control': 'no-store' });
    return c.json({ type: 'FeatureCollection', features: [f] });
  });
});

type OsrmRes = {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: { type: 'LineString'; coordinates: [number, number][] };
  }>;
};

geoRoutes.get('/ruta', async (c) => {
  const a = parseCoords(c.req.query('a'));
  const b = parseCoords(c.req.query('b'));
  if (!a || !b) return c.json({ error: 'Coordenadas fuera de cobertura o inválidas' }, 400);

  // Paradas del camino, en orden: v=lat,lon|lat,lon (máximo dos).
  const paradas = (c.req.query('v') ?? '').split('|').filter(Boolean).slice(0, 2).map(parseCoords);
  if (paradas.some((p) => !p)) return c.json({ error: 'Parada fuera de cobertura' }, 400);
  const puntos = [a, ...(paradas as [number, number][]), b];

  const key = `https://cache.domixmensajeria.com/ruta3?p=${puntos.map((p) => p.join(',')).join('|')}`;
  return withEdgeCache(c, key, 86_400, async () => {
    const consulta = `/route/v1/driving/${puntos.map((p) => `${p[1]},${p[0]}`).join(';')}?overview=full&geometries=geojson`;
    const pedir = async (base: string, espera: number, extra?: Record<string, string>) => {
      const j = (await fetchJson(base + consulta, espera, extra)) as OsrmRes | null;
      return j?.code === 'Ok' && j.routes?.[0] ? j : null;
    };
    // Primero el servicio de Domix; si no responde, el público, para no frenar un pedido.
    const propio = c.env?.OSRM_URL?.replace(/\/$/, '');
    const llave = c.env?.SUPABASE_SERVICE_ROLE_KEY;
    const json =
      (propio ? await pedir(propio, 3500, llave ? { apikey: llave } : {}) : null) ??
      (await pedir('https://router.project-osrm.org', 6000));
    if (json) return c.json(json);

    // Plan B: sin ruteador disponible se estima en línea recta × 1.3 (calle real ≈ 30 % más),
    // marcado `aproximada` para que la app lo muestre y NO bloquee el pedido.
    const km = puntos.slice(1).reduce((t, p, i) => t + haversineKm(puntos[i]!, p), 0) * 1.3;
    const fallback: OsrmRes & { aproximada: true } = {
      code: 'Ok',
      aproximada: true,
      routes: [
        {
          distance: Math.round(km * 1000),
          duration: Math.round((km / 22) * 3600), // ~22 km/h promedio urbano en moto
          geometry: {
            type: 'LineString',
            coordinates: puntos.map((p) => [p[1], p[0]] as [number, number]),
          },
        },
      ],
    };
    return c.json(fallback, 200, { 'Cache-Control': 'no-store' });
  });
});

geoRoutes.get('/tiles/:z/:x/:y', async (c) => {
  const z = Number(c.req.param('z'));
  const x = Number(c.req.param('x'));
  const y = Number(c.req.param('y').replace(/\.png$/, ''));
  if (!Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 0 || z > 19) {
    return c.json({ error: 'Invalid tile coordinate' }, 400);
  }
  const max = 2 ** z;
  if (x < 0 || y < 0 || x >= max || y >= max) return c.json({ error: 'Out of range' }, 400);

  const b = tileToBounds(z, x, y);
  if (!insideColombia(b.latSouth, b.latNorth, b.lonWest, b.lonEast)) {
    return c.json({ error: 'Tile outside Colombia bounds' }, 403);
  }

  const host = TILE_HOSTS[(x + y) % TILE_HOSTS.length] ?? TILE_HOSTS[0];
  const key = `https://cache.domixmensajeria.com/tiles/${z}/${x}/${y}.png`;
  return withEdgeCache(c, key, 604_800, async () => {
    const res = await fetch(`https://${host}/${z}/${x}/${y}.png`, {
      headers: { 'User-Agent': UA },
    });
    if (!res.ok) return new Response('Tile unavailable', { status: 502 });
    return new Response(res.body, {
      status: 200,
      headers: {
        'Content-Type': res.headers.get('Content-Type') ?? 'image/png',
        'Cache-Control': 'public, max-age=604800',
      },
    });
  });
});
