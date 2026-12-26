import { Hono } from 'hono';
import { renderDomixEmail, sendResendEmail, verifyWebhookSecret } from './supabaseRest';

const limpio = (t: unknown) =>
  String(t ?? '')
    .slice(0, 400)
    .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Correo al equipo por cada formulario. Lo llaman los disparadores de la base. */
export const avisoEquipoRoutes = new Hono<{ Bindings: Env }>();
avisoEquipoRoutes.post('/aviso-equipo', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret'))))
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const b = (await c.req.json().catch(() => null)) as {
    titulo?: string;
    datos?: Array<[string, string | null]>;
    ruta?: string;
  } | null;
  if (!b?.titulo) return c.json({ ok: false, error: 'faltan_datos' }, 400);
  const filas = (Array.isArray(b.datos) ? b.datos : [])
    .filter((f) => Array.isArray(f) && f[1])
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 16px 8px 0;color:#5f5f63;vertical-align:top;white-space:nowrap">${limpio(k)}</td><td style="padding:8px 0;font-weight:700">${limpio(v)}</td></tr>`,
    )
    .join('');
  const ruta = /^\/[\w/-]*$/.test(b.ruta ?? '') ? b.ruta! : '/';
  const r = await sendResendEmail(c.env, {
    to: c.env.EMAIL_OPERACIONES || 'domixmensajeriasas@gmail.com',
    subject: b.titulo.replace(/\s+/g, ' ').slice(0, 140),
    html: renderDomixEmail({
      eyebrow: 'Necesita tu atención',
      title: limpio(b.titulo),
      bodyHtml: `<table style="border-collapse:collapse;font-size:15px">${filas}</table>`,
      foto: 'bodega',
      ctaLabel: 'Abrir en el panel',
      ctaUrl: `https://panel.domixmensajeria.com${ruta}`,
    }),
  });
  return c.json({ ok: r.ok }, r.ok ? 200 : 502);
});
