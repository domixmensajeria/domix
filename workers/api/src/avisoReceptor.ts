import { Hono } from 'hono';
import { sendNotificationCascade } from './notifications';
import { verifyWebhookSecret } from './supabaseRest';

/** Quien recibe no tiene la app: le llega un enlace que abre su conversación con el repartidor. */
export const avisoReceptorRoutes = new Hono<{ Bindings: Env }>();
avisoReceptorRoutes.post('/aviso-receptor', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret'))))
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const b = (await c.req.json().catch(() => ({}))) as Record<string, string | undefined>;
  if (
    !b.telefono ||
    !/^R:e?[a-z0-9]{1,20}$/.test(b.hilo ?? '') ||
    !/^[a-f0-9]{64}$/.test(b.clave ?? '')
  )
    return c.json({ ok: false, error: 'faltan_datos' }, 400);
  const r = await sendNotificationCascade(c.env, {
    templateName: 'domix_tracking_estado',
    phone: b.telefono,
    params: {
      tracking_code: b.codigo ?? '',
      status_label: 'Te buscan',
      status_detail: `${b.de || 'Tu repartidor'} te escribe por Domix para entregarte`,
      // La clave va después de #: el navegador no se la manda a ningún servidor.
      tracking_url: `https://domixmensajeria.com/chat/${b.hilo}#k=${b.clave}`,
    },
  });
  return c.json({ ok: r.ok, canal: r.canal }, r.ok ? 200 : 502);
});
