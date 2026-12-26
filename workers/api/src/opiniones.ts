import { Hono } from 'hono';
import { dbRpc } from './supabaseRest';

/** Opiniones aprobadas, para las páginas públicas. */
export const opinionesRoutes = new Hono<{ Bindings: Env }>();
opinionesRoutes.get('/opiniones', async (c) => {
  const { ok, data } = await dbRpc(c.env, 'opiniones_publicas', {});
  if (!ok || !data) return c.json({ total: 0, promedio: null, opiniones: [] });
  c.header('Cache-Control', 'public, max-age=300, s-maxage=600');
  return c.json(data);
});
