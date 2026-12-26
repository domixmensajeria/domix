import { Hono } from 'hono';
import { dbRpc } from './supabaseRest';

/** Opiniones aprobadas y precio del puesto, para las páginas públicas. */
export const opinionesRoutes = new Hono<{ Bindings: Env }>();
opinionesRoutes.get('/opiniones', async (c) => {
  const { ok, data } = await dbRpc(c.env, 'opiniones_publicas', {});
  if (!ok || !data) return c.json({ total: 0, promedio: null, opiniones: [] });
  c.header('Cache-Control', 'public, max-age=300, s-maxage=600');
  return c.json(data);
});
opinionesRoutes.get('/cali/precio', async (c) => {
  const { ok, data } = await dbRpc(c.env, 'cali_config', {});
  const precio = (data as { tramos?: Array<{ precio: number }> } | null)?.tramos?.at(-1)?.precio;
  if (!ok || !precio) return c.json({ precio: null }, 503);
  c.header('Cache-Control', 'public, max-age=60');
  return c.json({ precio });
});
