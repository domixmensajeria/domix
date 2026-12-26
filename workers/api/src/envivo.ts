import { Hono } from 'hono';
import { verifyWebhookSecret } from './supabaseRest';

/** Avisa «algo cambió» a las apps abiertas. No lleva datos: cada app vuelve a consultar con su permiso. */
export async function emitir(env: Env, refs: string[]): Promise<boolean> {
  const temas = [...new Set(refs)].filter((r) => /^[\w:-]{3,60}$/.test(r)).slice(0, 40);
  if (!temas.length) return false;
  const llave = env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(`${env.SUPABASE_URL}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: {
      apikey: llave,
      Authorization: `Bearer ${llave}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: temas.map((t) => ({
        topic: `vivo:${t}`,
        event: 'cambio',
        payload: { t: Date.now() },
      })),
    }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  return Boolean(r?.ok);
}

export const enVivoRoutes = new Hono<{ Bindings: Env }>();
enVivoRoutes.post('/en-vivo', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret'))))
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const b = (await c.req.json().catch(() => null)) as { refs?: unknown } | null;
  const refs = (Array.isArray(b?.refs) ? b.refs : []).filter(
    (r): r is string => typeof r === 'string',
  );
  return c.json({ ok: await emitir(c.env, refs) });
});
