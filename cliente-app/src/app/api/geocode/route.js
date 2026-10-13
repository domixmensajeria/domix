/* Búsqueda de direcciones de Buenaventura, con respuesta guardada en el borde de Cloudflare.

   Las búsquedas se repiten muchísimo ("terminal", "hospital", "calle 5"): la primera persona
   espera a Photon, la siguiente recibe la respuesta de inmediato. Además este dominio ya tiene
   la conexión abierta, y se evita que cada celular dependa de un servicio de terceros. */

const PHOTON = 'https://photon.komoot.io/api/';
const BBOX = '-77.20,3.78,-76.88,3.98'; // Buenaventura y alrededores

const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

export async function GET(request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) return Response.json({ features: [] });

  const cache = globalThis.caches?.default;
  const clave = new Request(new URL(`/api/geocode?q=${encodeURIComponent(sinTildes(q).toLowerCase())}`, request.url).toString());
  if (cache) {
    const guardada = await cache.match(clave);
    if (guardada) return guardada;
  }

  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 4500);
    const r = await fetch(`${PHOTON}?q=${encodeURIComponent(q)}&lat=3.88&lon=-77.03&limit=7&bbox=${BBOX}&lang=es`, {
      headers: { 'User-Agent': 'DomixBuscador/1.0 (https://domixmensajeria.com)' },
      signal: c.signal,
    });
    clearTimeout(t);
    if (!r.ok) return Response.json({ features: [], error: 'proveedor' }, { status: 502 });
    const data = await r.json();
    const res = Response.json({ features: data.features || [] }, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600' },
    });
    if (cache && (data.features || []).length) await cache.put(clave, res.clone());
    return res;
  } catch {
    return Response.json({ features: [], error: 'tiempo' }, { status: 504 });
  }
}
