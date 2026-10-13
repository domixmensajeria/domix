// Mapa del recorrido para el recibo: se arma aquí con mosaicos de OpenStreetMap y se adjunta
// al correo (así no depende de ningún servicio externo de mapas estáticos, que fallan).
// Si algo sale mal devuelve null y el correo simplemente va sin mapa.
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

type Punto = { lat: number; lon: number };

const TILE = 256;
const UA = 'DomixRecibos/1.0 (domixmensajeriasas@gmail.com)';

const aPixel = (p: Punto, z: number) => {
  const n = TILE * 2 ** z;
  const x = ((p.lon + 180) / 360) * n;
  const s = Math.sin((p.lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
  return { x, y };
};

async function bajar(url: string): Promise<Uint8Array | null> {
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 4500);
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: c.signal });
    clearTimeout(t);
    return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
  } catch { return null; }
}

export async function mapaRecorrido(a: Punto, b: Punto, w = 1064, h = 440): Promise<Uint8Array | null> {
  try {
    // Zoom más alto en el que ambos puntos caben con margen
    let z = 16;
    for (; z > 9; z--) {
      const pa = aPixel(a, z), pb = aPixel(b, z);
      if (Math.abs(pa.x - pb.x) < w * 0.62 && Math.abs(pa.y - pb.y) < h * 0.62) break;
    }
    const pa = aPixel(a, z), pb = aPixel(b, z);
    const cx = (pa.x + pb.x) / 2, cy = (pa.y + pb.y) / 2;
    const x0 = cx - w / 2, y0 = cy - h / 2;

    const tx0 = Math.floor(x0 / TILE), tx1 = Math.floor((x0 + w) / TILE);
    const ty0 = Math.floor(y0 / TILE), ty1 = Math.floor((y0 + h) / TILE);
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 12) return null;

    const lienzo = new Image(w, h);
    lienzo.fill(0xe8eaeeff);

    const pedidos: Promise<void>[] = [];
    for (let tx = tx0; tx <= tx1; tx++) {
      for (let ty = ty0; ty <= ty1; ty++) {
        pedidos.push((async () => {
          const bytes = await bajar(`https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`);
          if (!bytes) return;
          const tile = await Image.decode(bytes);
          lienzo.composite(tile, Math.round(tx * TILE - x0), Math.round(ty * TILE - y0));
        })());
      }
    }
    await Promise.all(pedidos);

    // Línea del recorrido (recta entre origen y destino) con borde blanco para que se lea sobre el mapa
    const A = { x: pa.x - x0, y: pa.y - y0 }, B = { x: pb.x - x0, y: pb.y - y0 };
    const largo = Math.hypot(B.x - A.x, B.y - A.y);
    const pasos = Math.max(2, Math.ceil(largo / 2));
    for (const [r, color] of [[7, 0xffffffff], [4.5, 0x0b0b0cff]] as const) {
      for (let i = 0; i <= pasos; i++) {
        const t = i / pasos;
        lienzo.drawCircle(Math.round(A.x + (B.x - A.x) * t), Math.round(A.y + (B.y - A.y) * t), r, color);
      }
    }
    // Marcadores: origen (anillo oscuro) y destino (verde)
    lienzo.drawCircle(Math.round(A.x), Math.round(A.y), 17, 0xffffffff);
    lienzo.drawCircle(Math.round(A.x), Math.round(A.y), 12, 0x0b0b0cff);
    lienzo.drawCircle(Math.round(A.x), Math.round(A.y), 5, 0xffffffff);
    lienzo.drawCircle(Math.round(B.x), Math.round(B.y), 17, 0xffffffff);
    lienzo.drawCircle(Math.round(B.x), Math.round(B.y), 12, 0x5fbf45ff);

    return await lienzo.encode();
  } catch (e) {
    console.warn('[mapa] no se pudo generar', e?.message);
    return null;
  }
}
