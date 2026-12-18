import { cotizarMandado, normTel } from '@domix/core';
import { Hono } from 'hono';
import { z } from 'zod';
import { handleVerificarTelefono } from './edgeFunctions';
import { dbRpc, sendResendEmail, verifyStaffToken } from './supabaseRest';
import { WHATSAPP_TEMPLATE_LIST } from './whatsappTemplates';
import {
  getWompiMerchantSummary,
  processWompiCheckout,
  processWompiWebhook,
  syncWompiTransactionByReference,
} from './wompi';

const MandadoQuoteSchema = z.object({
  distanceKm: z.number().min(0).max(200),
  waitMinutes: z.number().min(0).max(1440).default(0),
  baseFare: z.number().min(0).optional(),
  includedWaitMinutes: z.number().min(0).optional(),
  perKm: z.number().min(0).optional(),
  waitPerMinute: z.number().min(0).optional(),
});

export const integrationRoutes = new Hono<{ Bindings: Env }>();

// ───────────── 1. Cotizador oficial de Mandado (Base 15 min + Km + Min Extra) ─────────────
integrationRoutes.post('/mandado/cotizar', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = MandadoQuoteSchema.safeParse(body);
  if (!parsed.success) return c.json({ ok: false, error: 'parametros_invalidos' }, 400);
  const q = cotizarMandado(parsed.data);
  return c.json({ ok: true, ...q });
});

// ───────────── 2. SMS OTP vía Inalambría Express + Postgres Self-Hosted ─────────────
integrationRoutes.post('/sms/enviar', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const res = await handleVerificarTelefono(c.env, { ...body, accion: 'enviar' });
  return c.json(res.body, res.status as 200);
});

integrationRoutes.post('/sms/verificar', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const res = await handleVerificarTelefono(c.env, { ...body, accion: 'comprobar' });
  return c.json(res.body, res.status as 200);
});

// ───────────── 3. Correo transaccional vía Resend (solo staff autenticado) ─────────────
integrationRoutes.post('/email/enviar', async (c) => {
  if (!(await verifyStaffToken(c.env, c.req.header('x-domix-token')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    to?: string;
    subject?: string;
    html?: string;
    text?: string;
  };
  if (!body.to || !body.subject || (!body.html && !body.text)) {
    return c.json({ ok: false, error: 'campos_requeridos' }, 400);
  }
  const res = await sendResendEmail(c.env, {
    to: body.to,
    subject: body.subject,
    html: body.html,
    text: body.text,
  });
  if (!res.ok) return c.json({ ok: false, error: res.error }, (res.status ?? 502) as 502);
  return c.json({ ok: true, id: res.id });
});

// ───────────── 4. Wompi Checkout & Webhook (DX-, DXC-, DXS-) ─────────────
integrationRoutes.post('/wompi/checkout', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    reference?: string;
    tracking_code?: string;
  };
  const res = await processWompiCheckout(c.env, body);
  return c.json(res.body, res.status as 200);
});

integrationRoutes.post('/wompi/webhook', async (c) => {
  const ev = await c.req.json().catch(() => null);
  const res = await processWompiWebhook(c.env, ev, c.req.header('x-event-checksum'));
  return c.json(res.body, res.status as 200);
});

integrationRoutes.get('/wompi/merchant', async (c) => {
  const res = await getWompiMerchantSummary(c.env);
  return c.json(res.body, res.status as 200);
});

integrationRoutes.get('/wompi/transaccion/:reference', async (c) => {
  const res = await syncWompiTransactionByReference(c.env, c.req.param('reference'));
  return c.json(res.body, res.status as 200);
});

// ───────────── 5. Google Auth Gateway (Easypanel Self-Hosted + Google GIS) ─────────────
integrationRoutes.post('/auth/google', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    id_token?: string;
    access_token?: string;
    phone?: string;
  };
  let email: string;
  let nombre: string;
  let sub: string;
  let avatarUrl: string;

  if (body.id_token) {
    const infoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.id_token)}`,
    );
    if (!infoRes.ok) return c.json({ ok: false, error: 'google_token_invalido' }, 401);
    const info = (await infoRes.json()) as {
      email?: string;
      email_verified?: string;
      name?: string;
      sub?: string;
      picture?: string;
      aud?: string;
    };
    if (info.email_verified !== 'true' || !info.email || !info.sub) {
      return c.json({ ok: false, error: 'correo_no_verificado' }, 401);
    }
    if (c.env.GOOGLE_CLIENT_ID && info.aud !== c.env.GOOGLE_CLIENT_ID) {
      return c.json({ ok: false, error: 'audiencia_google_invalida' }, 401);
    }
    email = info.email;
    nombre = info.name ?? '';
    sub = info.sub;
    avatarUrl = info.picture ?? '';
  } else if (body.access_token) {
    const userRes = await fetch(`${c.env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: c.env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${body.access_token}`,
      },
    });
    if (!userRes.ok) return c.json({ ok: false, error: 'sesion_supabase_invalida' }, 401);
    const u = (await userRes.json()) as {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
    };
    if (!u.email || !u.id) return c.json({ ok: false, error: 'usuario_sin_correo' }, 401);
    email = u.email;
    nombre = u.user_metadata?.full_name ?? u.user_metadata?.name ?? '';
    sub = u.id;
    avatarUrl = u.user_metadata?.avatar_url ?? '';
  } else {
    return c.json({ ok: false, error: 'token_requerido' }, 400);
  }

  const rpcRes = await dbRpc(c.env, 'vincular_google_auth', {
    p_email: email,
    p_nombre: nombre,
    p_google_sub: sub,
    p_avatar_url: avatarUrl || null,
    p_phone: body.phone ? normTel(body.phone) : null,
  });
  return c.json(rpcRes.data ?? { ok: false }, rpcRes.ok ? 200 : 500);
});

// ───────────── 6. Diagnóstico en vivo de integraciones (sin exponer secretos) ─────────────
integrationRoutes.get('/status', async (c) => {
  const t0 = Date.now();
  let supabaseOk = false;
  let mandadoFormulaOk = false;
  if (c.env.SUPABASE_URL && c.env.SUPABASE_ANON_KEY) {
    try {
      const r = await fetch(`${c.env.SUPABASE_URL}/rest/v1/rpc/calcular_tarifa_mandado`, {
        method: 'POST',
        headers: {
          apikey: c.env.SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_distance_km: 3, p_wait_minutes: 35 }),
      });
      supabaseOk = r.ok;
      if (r.ok) {
        const j = (await r.json()) as { total?: number };
        mandadoFormulaOk = j?.total === 13600;
      }
    } catch {
      supabaseOk = false;
    }
  }

  return c.json({
    ok: true,
    gateway: 'api.domixmensajeria.com',
    latency_ms: Date.now() - t0,
    supabase: {
      configured: Boolean(c.env.SUPABASE_URL && c.env.SUPABASE_ANON_KEY),
      self_hosted_easypanel: String(c.env.SUPABASE_URL).includes('supabase.domixmensajeria.com'),
      gateway_proxy: true,
      reachable: supabaseOk,
      mandado_formula_live: mandadoFormulaOk,
    },
    integrations: {
      wompi_checkout: Boolean(c.env.WOMPI_PUBLIC_KEY),
      wompi_private: Boolean(c.env.WOMPI_PRIVATE_KEY),
      wompi_signed: Boolean(c.env.WOMPI_INTEGRITY_SECRET && c.env.WOMPI_EVENTS_SECRET),
      capi_ready: Boolean(
        c.env.META_PIXEL_ID && (c.env.META_CAPI_TOKEN || c.env.WHATSAPP_ACCESS_TOKEN),
      ),
      inalambria_sms: Boolean(c.env.INALAMBRIA_API_KEY),
      resend_email: Boolean(c.env.RESEND_API_KEY),
      whatsapp_cloud: Boolean(c.env.WHATSAPP_ACCESS_TOKEN && c.env.WHATSAPP_PHONE_NUMBER_ID),
      whatsapp_waba_id: c.env.WHATSAPP_WABA_ID || '2748057355667871',
      whatsapp_phone_number_id: c.env.WHATSAPP_PHONE_NUMBER_ID || '1423563494182012',
      whatsapp_templates_total: WHATSAPP_TEMPLATE_LIST.length,
      notification_cascade: true,
      anthropic_ia: Boolean(c.env.ANTHROPIC_API_KEY),
      google_auth: Boolean(c.env.GOOGLE_CLIENT_ID || c.env.SUPABASE_URL),
    },
  });
});
