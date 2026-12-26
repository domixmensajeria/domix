import { normTel } from '@domix/core/format';
import { Hono } from 'hono';
import { z } from 'zod';
import { enviarPaso } from './correos/envio';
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
} from './supabaseRest';

/** Bienvenida de repartidores y placas blancas, apenas confirman su correo. */
export const sendWelcomeEmailByRole = (
  env: Env,
  o: { email: string; role: 'repartidor' | 'placa_blanca'; nombre?: string | undefined },
) =>
  enviarPaso(env, {
    a: o.email,
    rol: o.role,
    paso: 'hola',
    nombre: o.nombre ?? null,
    clave: `hola-${o.role}-${o.email.toLowerCase()}`,
  });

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
      eyebrow: 'Tu código vence en 10 minutos',
      foto: null,
      title: `${saludo}, recupera tu contraseña`,
      bodyHtml:
        '<p>Recibimos una solicitud para restablecer tu clave en Domix. Usa este código dentro de la app (vence en 10 minutos):</p><p style="font-size:13px;color:#616E80">Si no fuiste tú, puedes ignorar este correo de forma segura.</p>',
      highlight: { label: 'Código de verificación', value: opts.codigo },
    }),
  });
}

export const emailSequenceRoutes = new Hono<{ Bindings: Env }>();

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
