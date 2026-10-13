/* Ruta por calles entre dos puntos, con la respuesta guardada en el borde de Cloudflare.
   Los trayectos de Buenaventura se repiten (terminal, centro, hospital…): la primera persona
   espera al servidor público de rutas y las siguientes la reciben al instante. */

const OSRM = 'https://router.project-osrm.org';

function punto(txt) {
  const [lat, lon] = String(txt || '').split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export async function GET(request) {
  const url = new URL(request.url);
  const a = punto(url.searchParams.get('a'));
  const b = punto(url.searchParams.get('b'));
  // Solo trayectos en el suroccidente de Colombia: no es un proxy abierto de rutas del mundo
  const ok = (p) => p && p.lat > 2.5 && p.lat < 5.5 && p.lon > -78 && p.lon < -75.5;
  if (!ok(a) || !ok(b)) return Response.json({ error: 'fuera de cobertura' }, { status: 400 });

  // Se redondea a ~11 m para que dos personas en el mismo punto compartan respuesta
  const r4 = (n) => n.toFixed(4);
  const clave = new Request(new URL(`/api/ruta?a=${r4(a.lat)},${r4(a.lon)}&b=${r4(b.lat)},${r4(b.lon)}`, request.url).toString());
  const cache = globalThis.caches?.default;
  if (cache) {
    const guardada = await cache.match(clave);
    if (guardada) return guardada;
  }

  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 4000);
    const r = await fetch(`${OSRM}/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`, {
      headers: { 'User-Agent': 'DomixRutas/1.0 (https://domixmensajeria.com)' },
      signal: c.signal,
    });
    clearTimeout(t);
    if (!r.ok) return Response.json({ error: 'proveedor' }, { status: 502 });
    const data = await r.json();
    const ruta = data.routes?.[0];
    if (!ruta) return Response.json({ error: 'sin ruta' }, { status: 404 });
    const res = Response.json(
      { distanceKm: +(ruta.distance / 1000).toFixed(2), durationMin: Math.max(1, Math.round(ruta.duration / 60)), coords: ruta.geometry.coordinates },
      { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600' } },
    );
    if (cache) await cache.put(clave, res.clone());
    return res;
  } catch {
    return Response.json({ error: 'tiempo' }, { status: 504 });
  }
}
