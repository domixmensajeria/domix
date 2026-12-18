import { Hono } from 'hono';

const PHOTON_BBOX = '-77.20,3.78,-76.88,3.98';
const TILE_HOSTS = [
  'tile.openstreetmap.org',
  'a.tile.openstreetmap.org',
  'b.tile.openstreetmap.org',
];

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
  return [Number(lat.toFixed(4)), Number(lon.toFixed(4))];
}

async function withEdgeCache(
  c: { req: { url: string }; executionCtx: { waitUntil(p: Promise<unknown>): void } },
  cacheKeyUrl: string,
  maxAgeSeconds: number,
  producer: () => Promise<Response>,
): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(cacheKeyUrl, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const fresh = await producer();
  if (fresh.ok) {
    const res = new Response(fresh.body, fresh);
    res.headers.set('Cache-Control', `public, max-age=${maxAgeSeconds}`);
    c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }
  return fresh;
}

export const geoRoutes = new Hono();

geoRoutes.get('/geocode', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 2) return c.json({ features: [] });

  const key = `https://cache.domixmensajeria.com/geocode?q=${encodeURIComponent(q.toLowerCase())}`;
  return withEdgeCache(c, key, 86_400, async () => {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=3.8801&lon=-77.0267&bbox=${PHOTON_BBOX}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return c.json({ error: 'Geocode upstream error' }, 502);
    return new Response(res.body, {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  });
});

geoRoutes.get('/ruta', async (c) => {
  const a = parseCoords(c.req.query('a'));
  const b = parseCoords(c.req.query('b'));
  if (!a || !b) return c.json({ error: 'Coordenadas fuera de cobertura o inválidas' }, 400);

  const key = `https://cache.domixmensajeria.com/ruta?a=${a[0]},${a[1]}&b=${b[0]},${b[1]}`;
  return withEdgeCache(c, key, 86_400, async () => {
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return c.json({ error: 'Routing upstream error' }, 502);
    return new Response(res.body, {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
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
      headers: { 'User-Agent': 'DomixMaps/1.0 (+https://domixmensajeria.com)' },
    });
    if (!res.ok) return new Response('Tile unavailable', { status: 502 });
    return new Response(res.body, {
      status: 200,
      headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'image/png' },
    });
  });
});
