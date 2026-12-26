/**
 * Respuestas públicas guardadas en Cloudflare, cerca de cada persona. Solo consultas iguales para
 * todos y sin sesión: nunca datos de una cuenta. Pasado `fresco` se entrega la copia y se renueva
 * por detrás; pasado `limite` se espera la respuesta nueva.
 */
const PUBLICAS: Record<string, { fresco: number; limite: number }> = {
  cali_config: { fresco: 60, limite: 600 },
  cali_salidas_publicas: { fresco: 5, limite: 25 },
  porcentajes_conductor: { fresco: 300, limite: 3600 },
};

interface Contexto {
  waitUntil(p: Promise<unknown>): void;
}

const bodega = () =>
  typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;

export async function conBorde(
  clave: string,
  reglas: { fresco: number; limite: number },
  ctx: Contexto,
  pedir: () => Promise<Response>,
): Promise<Response> {
  const cache = bodega();
  if (!cache) return pedir();
  const llave = new Request(`https://borde.domixmensajeria.com/${clave}`);
  const renovar = async () => {
    const r = await pedir();
    if (r.status !== 200) return r;
    const copia = new Response(r.clone().body, r);
    copia.headers.delete('set-cookie');
    copia.headers.set('cache-control', `public, max-age=${reglas.limite}`);
    copia.headers.set('x-guardado', String(Date.now()));
    ctx.waitUntil(cache.put(llave, copia));
    return r;
  };
  const hay = await cache.match(llave);
  if (!hay) return renovar();
  const edad = (Date.now() - Number(hay.headers.get('x-guardado') ?? 0)) / 1000;
  if (edad > reglas.fresco) ctx.waitUntil(renovar().catch(() => undefined));
  const r = new Response(hay.body, hay);
  // La copia vive en Cloudflare, no en el celular.
  r.headers.set('cache-control', 'no-store');
  r.headers.delete('x-guardado');
  return r;
}

/** Devuelve la respuesta guardada de una función pública, o `null` si esa petición no se guarda. */
export async function rpcPublica(
  req: Request,
  ctx: Contexto,
  pasar: (r: Request) => Promise<Response>,
): Promise<Response | null> {
  const nombre = new URL(req.url).pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
  const reglas = nombre ? PUBLICAS[nombre] : undefined;
  if (!reglas || req.method !== 'POST' || req.headers.get('x-domix-token')) return null;
  const cuerpo = await req.clone().text();
  if (cuerpo.length > 200) return null;
  return conBorde(`rpc/${nombre}?p=${encodeURIComponent(cuerpo)}`, reglas, ctx, () =>
    pasar(new Request(req.url, { method: 'POST', headers: req.headers, body: cuerpo })),
  );
}
