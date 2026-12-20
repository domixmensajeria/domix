import type { Context, Next } from 'hono';

/**
 * Límite de peticiones por IP y por ventana, en memoria del isolate.
 * Es "mejor esfuerzo": cada isolate de Cloudflare cuenta por separado, así que frena abuso
 * evidente (scripts, bucles) pero NO reemplaza una regla de Rate Limiting en el WAF de
 * Cloudflare para tráfico distribuido. Ver docs/AUDITORIA_SALIDA_AL_AIRE.md.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
}

export function rateLimit(name: string, max: number, windowMs = 60_000) {
  return async (c: Context, next: Next) => {
    // Las pre-peticiones CORS no cuentan.
    if (c.req.method === 'OPTIONS') return next();
    const now = Date.now();
    sweep(now);
    const ip = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for') ?? 'local';
    const key = `${name}:${ip}`;
    const cur = buckets.get(key);
    if (!cur || cur.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    cur.count += 1;
    if (cur.count > max) {
      const retry = Math.max(1, Math.ceil((cur.resetAt - now) / 1000));
      c.header('Retry-After', String(retry));
      return c.json({ error: 'Demasiadas solicitudes, intenta en unos segundos' }, 429);
    }
    return next();
  };
}

/** Solo para pruebas. */
export function resetRateLimits() {
  buckets.clear();
}
