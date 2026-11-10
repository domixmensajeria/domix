/* Teselas del mapa servidas desde el borde de Cloudflare.

   El navegador pide cada cuadro del mapa a ESTE dominio (una sola conexión, ya abierta) y
   Cloudflare lo guarda: la segunda persona que mira Buenaventura recibe cada cuadro al
   instante y OpenStreetMap recibe una sola petición por cuadro cada semana, con la
   identificación que pide su política de uso. Antes cada celular iba directo a OSM. */

const COLOMBIA = { minLon: -79.2, maxLon: -66.8, minLat: -4.4, maxLat: 13.6 };

function tileALon(x, z) { return (x / 2 ** z) * 360 - 180; }
function tileALat(y, z) {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

/** Solo cuadros que tocan Colombia: no se convierte en un proxy abierto de todo el planeta. */
function dentroDeColombia(z, x, y) {
  const lon0 = tileALon(x, z), lon1 = tileALon(x + 1, z);
  const lat0 = tileALat(y, z), lat1 = tileALat(y + 1, z);
  return lon1 >= COLOMBIA.minLon && lon0 <= COLOMBIA.maxLon && lat0 >= COLOMBIA.minLat && lat1 <= COLOMBIA.maxLat + 30;
}

const TRANSPARENTE = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));

export async function GET(request, { params }) {
  const p = await params;
  const z = Number(p.z), x = Number(p.x), y = Number(String(p.y).replace(/\.png$/, ''));
  if (![z, x, y].every(Number.isInteger) || z < 6 || z > 19 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) {
    return new Response('tesela inválida', { status: 400 });
  }
  if (!dentroDeColombia(z, x, y)) return new Response('fuera de cobertura', { status: 404 });

  const cache = globalThis.caches?.default;
  const clave = new Request(new URL(`/api/tiles/${z}/${x}/${y}`, request.url).toString());
  if (cache) {
    const guardada = await cache.match(clave);
    if (guardada) return guardada;
  }

  try {
    // Si el primer servidor de teselas rechaza (límite de uso), se prueba con otro antes de rendirse
    const servidores = ['tile', 'a.tile', 'b.tile'];
    let r = null;
    for (const s of servidores) {
      r = await fetch(`https://${s}.openstreetmap.org/${z}/${x}/${y}.png`, {
        headers: { 'User-Agent': 'DomixMapas/1.0 (https://domixmensajeria.com; domixmensajeriasas@gmail.com)' },
        cf: { cacheTtl: 604800, cacheEverything: true },
      }).catch(() => null);
      if (r?.ok) break;
    }
    if (!r?.ok) throw new Error(`osm ${r?.status}`);
    const bytes = await r.arrayBuffer();
    const res = new Response(bytes, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });
    if (cache) await cache.put(clave, res.clone());
    return res;
  } catch {
    // Se responde con error y sin guardar: el mapa lo detecta y vuelve a pedir el cuadro.
    return new Response(TRANSPARENTE, { status: 503, headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } });
  }
}
