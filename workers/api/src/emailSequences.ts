import { normTel } from '@domix/core/format';
import { Hono } from 'hono';
import { z } from 'zod';
import { sendOtpNotificationCascade } from './notifications';
import {
  dbInsert,
  dbRpc,
  dbSelect,
  dbUpdate,
  escapeHtml,
  numericCode,
  renderDomixEmail,
  sendResendEmail,
  sha256Hex,
  toE164,
  verifyStaffToken,
  verifyWebhookSecret,
} from './supabaseRest';

export type DomixRole = 'cliente' | 'repartidor' | 'placa_blanca' | 'negocio';

interface SequenceEmail {
  subject: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
}

export function buildWelcomeEmail(role: DomixRole, nombre?: string): SequenceEmail {
  const saludo = nombre?.trim() ? `Hola, ${escapeHtml(nombre.trim().split(' ')[0]!)}` : 'Hola';

  switch (role) {
    case 'repartidor':
      return {
        subject: 'Bienvenido a Domix Conductores · Gana el 60% en tu moto',
        eyebrow: 'Repartidor · Moto',
        title: `${saludo}, tu cuenta de repartidor está en camino`,
        bodyHtml: `
          <p>Gracias por postularte en <strong>Domix Mensajería</strong>. Con tu moto en Buenaventura puedes ganar el <strong>60%</strong> de cada domicilio, mandado o distribución masiva.</p>
          <p style="margin:14px 0 6px"><strong>Tus siguientes pasos (checklist):</strong></p>
          <ul style="margin:0;padding-left:18px;color:#334155">
            <li>Sube tu cédula, licencia, SOAT y tecnomecánica en la app.</li>
            <li>Espera la verificación del equipo de operaciones (te avisamos por WhatsApp y correo).</li>
            <li>Activa tu turno en <em>Mi Cabina</em> y empieza a recibir servicios al instante.</li>
          </ul>`,
        ctaLabel: 'Ir a Domix Conductores',
        ctaUrl: 'https://app.domixmensajeria.com',
      };

    case 'placa_blanca':
      return {
        subject: 'Bienvenido a Domix · Corredor Buenaventura ⇄ Cali (90/10)',
        eyebrow: 'Placa blanca',
        title: `${saludo}, gracias por unir tu vehículo a Domix`,
        bodyHtml: `
          <p>Los conductores de <strong>placa blanca</strong> en el corredor Buenaventura ⇄ Cali conservan el <strong>90%</strong> de cada viaje y encomienda.</p>
          <p style="margin:14px 0 6px"><strong>Para activar tu vehículo:</strong></p>
          <ul style="margin:0;padding-left:18px;color:#334155">
            <li>Carga tu tarjeta de operación, SOAT y revisión tecnomecánica vigente.</li>
            <li>Configura tu capacidad de puestos y espacio para encomiendas.</li>
            <li>Cuando seas aprobado, podrás publicar tus salidas programadas hacia Cali o Buenaventura.</li>
          </ul>`,
        ctaLabel: 'Completar mi perfil',
        ctaUrl: 'https://app.domixmensajeria.com',
      };

    case 'negocio':
      return {
        subject: 'Bienvenido a Domix para Negocios · Logística B2B',
        eyebrow: 'Negocios · B2B',
        title: `${saludo}, escala las entregas de tu empresa`,
        bodyHtml: `
          <p>Ya tienes acceso a la plataforma B2B de <strong>Domix Logística</strong> en Buenaventura y Cali:</p>
          <ul style="margin:8px 0 0;padding-left:18px;color:#334155">
            <li><strong>Distribución masiva:</strong> lotes de entregas programadas para hoy o mañana desde $4.000 por punto.</li>
            <li><strong>Bodega y almacenamiento:</strong> 3 niveles B2B adaptados a tu volumen.</li>
            <li><strong>Seguimiento GPS en vivo</strong> y control de recaudo desde tu panel.</li>
          </ul>`,
        ctaLabel: 'Abrir panel de negocios',
        ctaUrl: 'https://negocios.domixmensajeria.com',
      };

    case 'cliente':
    default:
      return {
        subject: 'Bienvenido a Domix · Buenaventura y Cali en un solo lugar',
        eyebrow: 'Bienvenido',
        title: `${saludo}, ¿qué llevamos hoy?`,
        bodyHtml: `
          <p>Gracias por crear tu cuenta en <strong>Domix</strong>. Ya puedes pedir:</p>
          <ul style="margin:8px 0 0;padding-left:18px;color:#334155">
            <li><strong>Domicilios y mandados</strong> rápidos en Buenaventura.</li>
            <li><strong>Viajes y encomiendas a Cali</strong> con reserva de puesto.</li>
            <li><strong>Distribución masiva</strong> para tu negocio.</li>
          </ul>
          <p style="margin-top:14px">Además, con cada servicio acumulas <strong>Puntos Domix</strong> (1% de cashback en tu billetera, vigentes por 60 días).</p>`,
        ctaLabel: 'Pedir mi primer servicio',
        ctaUrl: 'https://domixmensajeria.com',
      };
  }
}

export async function sendWelcomeEmailByRole(
  env: Env,
  opts: { email: string; role: DomixRole; nombre?: string },
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const tpl = buildWelcomeEmail(opts.role, opts.nombre);
  return sendResendEmail(env, {
    to: opts.email,
    subject: tpl.subject,
    html: renderDomixEmail({
      eyebrow: tpl.eyebrow,
      title: tpl.title,
      bodyHtml: tpl.bodyHtml,
      ctaLabel: tpl.ctaLabel,
      ctaUrl: tpl.ctaUrl,
    }),
  });
}

export async function sendRecoveryOtpEmail(
  env: Env,
  opts: { email: string; codigo: string; nombre?: string },
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const saludo = opts.nombre?.trim()
    ? `Hola, ${escapeHtml(opts.nombre.trim().split(' ')[0]!)}`
    : 'Hola';
  return sendResendEmail(env, {
    to: opts.email,
    subject: `Tu código para recuperar tu clave en Domix: ${opts.codigo}`,
    html: renderDomixEmail({
      eyebrow: 'Seguridad',
      title: `${saludo}, recupera tu contraseña`,
      bodyHtml:
        '<p>Recibimos una solicitud para restablecer tu clave en Domix. Usa este código dentro de la app (vence en 10 minutos):</p><p style="font-size:13px;color:#616E80">Si no fuiste tú, puedes ignorar este correo de forma segura.</p>',
      highlight: { label: 'Código de verificación', value: opts.codigo },
    }),
  });
}

const WelcomeSchema = z.object({
  email: z.string().email(),
  role: z.enum(['cliente', 'repartidor', 'placa_blanca', 'negocio']),
  nombre: z.string().max(120).optional(),
});

/** Los correos con la marca solo los dispara el personal o la propia base de datos. */
export const puedeEnviarCorreos = async (env: Env, h: Headers): Promise<boolean> =>
  (await verifyWebhookSecret(env, h.get('x-domix-secret') ?? undefined)) ||
  (await verifyStaffToken(env, h.get('x-domix-token') ?? undefined));

export const emailSequenceRoutes = new Hono<{ Bindings: Env }>();

emailSequenceRoutes.post('/api/emails/welcome-sequence', async (c) => {
  if (!(await puedeEnviarCorreos(c.env, c.req.raw.headers))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = WelcomeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  }
  const res = await sendWelcomeEmailByRole(c.env, parsed.data);
  return c.json(res, res.ok ? 200 : 502);
});

const RecuperarEnviarSchema = z.object({
  usuario: z.string().min(5).max(160),
});

const RecuperarConfirmarSchema = z.object({
  usuario: z.string().min(5).max(160),
  codigo: z.string().regex(/^\d{6}$/),
  nuevaClave: z.string().min(6).max(120),
});

interface ProfileLookup {
  id: string;
  first_name?: string | null;
  email?: string | null;
  phone_number?: string | null;
}

async function lookupProfileByUsuario(env: Env, usuarioRaw: string): Promise<ProfileLookup | null> {
  const u = usuarioRaw.trim().toLowerCase();
  if (u.includes('@')) {
    const rows = await dbSelect<ProfileLookup>(
      env,
      'profiles',
      `email=ilike.${encodeURIComponent(u.replace(/[*%_\\]/g, '\\$&'))}&select=id,first_name,email,phone_number&limit=1`,
    );
    return rows[0] ?? null;
  }
  const digits = normTel(u);
  if (digits.length < 10) return null;
  const rows = await dbSelect<ProfileLookup>(
    env,
    'profiles',
    `phone_number=ilike.*${encodeURIComponent(digits)}&select=id,first_name,email,phone_number&limit=1`,
  );
  return rows[0] ?? null;
}

async function recoveryKey(usuarioRaw: string, profileId: string): Promise<string> {
  const u = usuarioRaw.trim().toLowerCase();
  const h = await sha256Hex(`rec:${u}:${profileId}`);
  return `R${h.slice(0, 14)}`;
}

/** Envía OTP de recuperación por Email (Resend) o por WhatsApp/SMS según el usuario ingresado. */
emailSequenceRoutes.post('/api/auth/recuperar/enviar', async (c) => {
  const parsed = RecuperarEnviarSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  }
  const usuario = parsed.data.usuario.trim();
  const esCorreo = usuario.includes('@');
  const profile = await lookupProfileByUsuario(c.env, usuario);
  if (!profile) {
    // Respuesta neutra para no revelar cuentas existentes.
    return c.json({
      ok: true,
      canal: esCorreo ? 'email' : 'whatsapp',
      mensaje: esCorreo
        ? 'Si ese correo está registrado, te enviamos un código de 6 dígitos.'
        : 'Si ese celular está registrado, te enviamos un código de 6 dígitos.',
    });
  }

  const codigo = numericCode(6);
  const key = await recoveryKey(usuario, profile.id);
  const sent = esCorreo
    ? await sendRecoveryOtpEmail(c.env, {
        email: profile.email || usuario,
        codigo,
        nombre: profile.first_name ?? undefined,
      })
    : (() => {
        const e164 = toE164(profile.phone_number || usuario);
        if (!e164) return Promise.resolve({ ok: false, canal: 'ninguno' as const });
        return sendOtpNotificationCascade(c.env, {
          e164Phone: e164,
          codigo,
          preferredChannel: 'auto',
        });
      })();

  const res = await sent;
  if (!res.ok) {
    return c.json({ ok: false, error: 'no_se_pudo_enviar' }, 502);
  }

  await dbInsert(c.env, 'codigos_sms', {
    phone10: key,
    code_hash: await sha256Hex(`${codigo}:${key}`),
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  });

  const canal = esCorreo ? 'email' : 'canal' in res ? res.canal : 'whatsapp';
  return c.json({
    ok: true,
    canal,
    mensaje:
      canal === 'email'
        ? 'Te enviamos un código de 6 dígitos a tu correo.'
        : canal === 'whatsapp'
          ? 'Te enviamos un código de 6 dígitos a tu WhatsApp.'
          : 'Te enviamos un código de 6 dígitos por SMS.',
  });
});

/** Confirma el código OTP y actualiza la clave real en Supabase (`asignar_clave`). */
emailSequenceRoutes.post('/api/auth/recuperar/confirmar', async (c) => {
  const parsed = RecuperarConfirmarSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  }
  const { usuario, codigo, nuevaClave } = parsed.data;
  const profile = await lookupProfileByUsuario(c.env, usuario);
  if (!profile) {
    return c.json({ ok: false, error: 'codigo_invalido' }, 400);
  }

  const key = await recoveryKey(usuario, profile.id);
  const nowIso = encodeURIComponent(new Date().toISOString());
  const rows = await dbSelect<{ id: number; code_hash: string; intentos: number }>(
    c.env,
    'codigos_sms',
    `phone10=eq.${encodeURIComponent(key)}&usado=eq.false&expires_at=gt.${nowIso}&order=created_at.desc&select=id,code_hash,intentos&limit=1`,
  );
  const row = rows[0];
  if (!row) return c.json({ ok: false, error: 'codigo_vencido' }, 400);
  if (row.intentos >= 5) return c.json({ ok: false, error: 'demasiados_intentos' }, 429);

  const expectedHash = await sha256Hex(`${codigo}:${key}`);
  if (row.code_hash !== expectedHash) {
    await dbUpdate(c.env, 'codigos_sms', `id=eq.${row.id}`, { intentos: row.intentos + 1 });
    return c.json({ ok: false, error: 'codigo_incorrecto' }, 400);
  }

  const rpc = await dbRpc(c.env, 'asignar_clave', {
    p_profile_id: profile.id,
    p_clave: nuevaClave,
  });
  if (!rpc.ok) {
    return c.json({ ok: false, error: 'no_se_pudo_actualizar' }, 502);
  }
  await dbUpdate(c.env, 'codigos_sms', `id=eq.${row.id}`, { usado: true });
  return c.json({ ok: true, mensaje: 'Tu clave se actualizó. Ya puedes iniciar sesión.' });
});
