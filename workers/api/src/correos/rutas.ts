import { Hono } from 'hono';
import { dbInsert, dbSelect, verifyStaffToken } from '../supabaseRest';
import { nombrePortada, ROLES, SECUENCIAS, type RolCorreo } from './contenido';
import { armarCorreo, enviarPaso } from './envio';

const esRol = (r: string): r is RolCorreo => Object.hasOwn(SECUENCIAS, r);
const existe = (rol: string, paso: string): rol is RolCorreo =>
  esRol(rol) && Object.hasOwn(SECUENCIAS[rol], paso);
const pagina = (titulo: string, cuerpo: string) =>
  `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${titulo} | Domix</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#0b0b0c;color:#f5f5f4;font-family:Manrope,system-ui,sans-serif;text-align:center"><main style="max-width:340px;padding:24px"><img src="https://domixmensajeria.com/correo/logo-blanco.png" width="104" alt="Domix"><h1 style="margin:26px 0 8px;font-size:32px;letter-spacing:-.04em">${titulo}</h1>${cuerpo}</main>`;

export const correosRoutes = new Hono<{ Bindings: Env }>();

/** Cualquiera puede abrir un correo en el navegador: es el modelo, sin datos de nadie. */
correosRoutes.get('/correos/ver/:rol/:paso', (c) => {
  const { rol, paso } = c.req.param();
  if (!existe(rol, paso)) return c.html(pagina('No existe', '<p>Ese correo no existe.</p>'), 404);
  c.header('X-Robots-Tag', 'noindex');
  c.header('Cache-Control', 'public, max-age=600');
  return c.html(armarCorreo(rol, paso)!.html);
});

/** Lista para el panel: qué correos hay, en qué orden y con qué portada. */
correosRoutes.get('/correos/lista', (c) =>
  c.json(
    (Object.keys(SECUENCIAS) as RolCorreo[]).map((rol) => ({
      rol,
      nombre: ROLES[rol].nombre,
      pasos: Object.keys(SECUENCIAS[rol]).map((paso) => ({
        paso,
        asunto: armarCorreo(rol, paso)!.subject,
        previa: SECUENCIAS[rol][paso]!.previa,
        portada: `https://domixmensajeria.com/correo/${nombrePortada(rol, paso)}.jpg`,
      })),
    })),
  ),
);

/** Prueba al buzón del equipo, nunca a otra dirección. */
correosRoutes.post('/correos/prueba', async (c) => {
  if (!(await verifyStaffToken(c.env, c.req.header('x-domix-token'))))
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const b = (await c.req.json().catch(() => ({}))) as { rol?: string; paso?: string };
  if (!b.rol || !b.paso || !existe(b.rol, b.paso))
    return c.json({ ok: false, error: 'no_existe' }, 400);
  const r = await enviarPaso(c.env, {
    a: c.env.EMAIL_OPERACIONES || 'domixmensajeriasas@gmail.com',
    rol: b.rol,
    paso: b.paso,
  });
  return c.json({ ok: r.ok }, r.ok ? 200 : 502);
});

async function correoDelToken(env: Env, token: string) {
  if (!/^[a-f0-9]{32,80}$/i.test(token)) return null;
  const [f] = await dbSelect<{ email?: string }>(
    env,
    'secuencia_correos',
    `baja_token=eq.${token}&select=email&limit=1`,
  );
  return f?.email?.toLowerCase() ?? null;
}
// Abrir el enlace no da de baja: los antivirus de correo abren todos los enlaces solos.
correosRoutes.get('/correos/baja', async (c) => {
  const t = c.req.query('t') ?? '';
  if (!(await correoDelToken(c.env, t)))
    return c.html(pagina('Enlace vencido', '<p>Escríbenos y lo hacemos por ti.</p>'), 404);
  return c.html(
    pagina(
      '¿Sin más correos?',
      `<p style="color:#b8b8bd;line-height:1.5">Dejas de recibir consejos y novedades. Tus tiquetes y recibos siguen llegando.</p><form method="post" action="/api/correos/baja?t=${t}"><button style="height:54px;padding:0 30px;border:0;border-radius:27px;background:#b9ee5c;color:#0b0b0c;font:700 16px Manrope,system-ui,sans-serif;cursor:pointer">Dejar de recibirlos</button></form><p style="margin-top:22px"><a href="https://domixmensajeria.com" style="color:#f5f5f4">Prefiero seguir</a></p>`,
    ),
  );
});
correosRoutes.post('/correos/baja', async (c) => {
  const correo = await correoDelToken(c.env, c.req.query('t') ?? '');
  if (!correo)
    return c.html(pagina('Enlace vencido', '<p>Escríbenos y lo hacemos por ti.</p>'), 404);
  await dbInsert(c.env, 'correos_baja', { email: correo }, 'email');
  return c.html(
    pagina(
      'Listo',
      '<p style="color:#b8b8bd;line-height:1.5">No te enviaremos más consejos ni novedades.</p><a href="https://domixmensajeria.com" style="color:#b9ee5c;font-weight:700">Volver a Domix</a>',
    ),
  );
});
