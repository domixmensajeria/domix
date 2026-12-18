import { cotizarMandado, normTel, wompiFlow } from '@domix/core';
import { Hono } from 'hono';
import { z } from 'zod';

const STAFF_ROLES = new Set(['admin', 'coordinador', 'despachador']);

const MandadoQuoteSchema = z.object({
  distanceKm: z.number().min(0).max(200),
  waitMinutes: z.number().min(0).max(1440).default(0),
  baseFare: z.number().min(0).optional(),
  includedWaitMinutes: z.number().min(0).optional(),
  perKm: z.number().min(0).optional(),
  waitPerMinute: z.number().min(0).optional(),
});

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyStaff(env: Env, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/validar_sesion`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-domix-token': token,
    },
    body: JSON.stringify({ p_token: token }),
  });
  if (!res.ok) return false;
  const raw = (await res.json()) as unknown;
  const d = (Array.isArray(raw) ? raw[0] : raw) as {
    ok?: boolean;
    rol?: string;
    role?: string;
    is_active?: boolean;
  } | null;
  const role = d?.rol ?? d?.role;
  return Boolean(d?.ok !== false && d?.is_active !== false && role && STAFF_ROLES.has(role));
}

async function supabaseRpc(
  env: Env,
  name: string,
  params: Record<string, unknown>,
  useServiceRole = true,
) {
  const key = useServiceRole ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;
  return fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
}

export const integrationRoutes = new Hono<{ Bindings: Env }>();

// ───────────── 1. Cotizador oficial de Mandado (Base 15 min + Km + Min Extra) ─────────────
integrationRoutes.post('/mandado/cotizar', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = MandadoQuoteSchema.safeParse(body);
  if (!parsed.success) return c.json({ ok: false, error: 'parametros_invalidos' }, 400);
  const q = cotizarMandado(parsed.data);
  return c.json({ ok: true, ...q });
});

// ───────────── 2. SMS OTP vía Supabase / Inalambría Express ─────────────
integrationRoutes.post('/sms/enviar', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { telefono?: string; phone?: string };
  const tel = normTel(body.telefono ?? body.phone ?? '');
  if (!/^3\d{9}$/.test(tel)) return c.json({ ok: false, error: 'celular_invalido' }, 400);

  const res = await fetch(`${c.env.SUPABASE_URL}/functions/v1/verificar-telefono`, {
    method: 'POST',
    headers: {
      apikey: c.env.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ accion: 'enviar', telefono: tel }),
  });
  const data = await res.json().catch(() => ({ ok: false }));
  return c.json(data, res.status as 200);
});

integrationRoutes.post('/sms/verificar', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    telefono?: string;
    phone?: string;
    codigo?: string;
    code?: string;
    dispositivo?: string;
  };
  const tel = normTel(body.telefono ?? body.phone ?? '');
  const code = String(body.codigo ?? body.code ?? '').replace(/\D/g, '');
  if (!/^3\d{9}$/.test(tel) || code.length < 4) {
    return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  }

  const res = await fetch(`${c.env.SUPABASE_URL}/functions/v1/verificar-telefono`, {
    method: 'POST',
    headers: {
      apikey: c.env.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      accion: 'comprobar',
      telefono: tel,
      codigo: code,
      ...(body.dispositivo ? { dispositivo: body.dispositivo } : {}),
    }),
  });
  const data = await res.json().catch(() => ({ ok: false }));
  return c.json(data, res.status as 200);
});

// ───────────── 3. Correo transaccional vía Resend (solo staff autenticado) ─────────────
integrationRoutes.post('/email/enviar', async (c) => {
  if (!(await verifyStaff(c.env, c.req.header('x-domix-token')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  if (!c.env.RESEND_API_KEY) {
    return c.json({ ok: false, error: 'resend_no_configurado' }, 503);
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

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${c.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: c.env.RESEND_FROM || 'Domix <onboarding@resend.dev>',
      to: [body.to],
      subject: body.subject,
      html: body.html,
      text: body.text,
      reply_to: c.env.EMAIL_OPERACIONES || 'domixmensajeriasas@gmail.com',
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) return c.json({ ok: false, error: data.message ?? 'resend_error' }, 502);
  return c.json({ ok: true, id: data.id });
});

// ───────────── 4. Wompi Checkout & Webhook (DX-, DXC-, DXS-) ─────────────
integrationRoutes.post('/wompi/checkout', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    reference?: string;
    tracking_code?: string;
  };
  const ref = String(body.reference ?? '').trim();
  const flow = wompiFlow(ref);
  if (!flow) return c.json({ ok: false, error: 'referencia_invalida' }, 400);

  if (c.env.WOMPI_INTEGRITY_SECRET && c.env.SUPABASE_SERVICE_ROLE_KEY) {
    const tabla =
      flow === 'cliente'
        ? 'recargas_wompi_cliente'
        : flow === 'servicio'
          ? 'pagos_servicio_wompi'
          : 'recargas_wompi';
    const rowRes = await fetch(
      `${c.env.SUPABASE_URL}/rest/v1/${tabla}?reference=eq.${encodeURIComponent(ref)}&select=monto,estado,created_at&limit=1`,
      {
        headers: {
          apikey: c.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${c.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );
    const rows = (await rowRes.json().catch(() => [])) as Array<{
      monto: number;
      estado: string;
      created_at: string;
    }>;
    const row = rows[0];
    if (!row || row.estado !== 'pendiente') {
      return c.json({ ok: false, error: 'recarga_no_disponible' }, 404);
    }
    const centavos = Math.round(Number(row.monto) * 100);
    const firma = await sha256Hex(`${ref}${centavos}COP${c.env.WOMPI_INTEGRITY_SECRET}`);
    const site = c.env.SITE_URL || 'https://domixmensajeria.com';
    const app = c.env.APP_URL || 'https://app.domixmensajeria.com';
    const redirect =
      flow === 'cliente'
        ? `${site}/cuenta?recarga=${ref}`
        : flow === 'servicio'
          ? `${site}/seguimiento/${encodeURIComponent(body.tracking_code || '')}?pago=${ref}`
          : `${app}/ganancias?recarga=${ref}`;
    const url =
      'https://checkout.wompi.co/p/?' +
      new URLSearchParams({
        'public-key': c.env.WOMPI_PUBLIC_KEY,
        currency: 'COP',
        'amount-in-cents': String(centavos),
        reference: ref,
        'signature:integrity': firma,
        'redirect-url': redirect,
      }).toString();
    return c.json({ ok: true, url });
  }

  // Fallback: delegar a Supabase Edge Function `wompi-firma`
  const edgeRes = await fetch(`${c.env.SUPABASE_URL}/functions/v1/wompi-firma`, {
    method: 'POST',
    headers: { apikey: c.env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference: ref, tracking_code: body.tracking_code }),
  });
  return c.json(await edgeRes.json().catch(() => ({ ok: false })), edgeRes.status as 200);
});

integrationRoutes.post('/wompi/webhook', async (c) => {
  const secreto = c.env.WOMPI_EVENTS_SECRET;
  if (!secreto) return c.json({ ok: false, error: 'wompi_no_configurado' }, 503);

  const ev = (await c.req.json().catch(() => null)) as {
    event?: string;
    data?: { transaction?: Record<string, unknown> };
    signature?: { properties?: string[]; checksum?: string };
    timestamp?: number;
  } | null;
  if (!ev) return c.json({ ok: false, error: 'json_invalido' }, 400);

  const leer = (obj: unknown, ruta: string) =>
    ruta.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);

  const props = ev.signature?.properties ?? [];
  const concat =
    props.map((p) => String(leer(ev.data, p) ?? '')).join('') +
    String(ev.timestamp ?? '') +
    secreto;
  const esperado = await sha256Hex(concat);
  const recibido = (ev.signature?.checksum ?? c.req.header('x-event-checksum') ?? '').toLowerCase();
  if (!props.length || esperado !== recibido) {
    return c.json({ ok: false, error: 'firma_invalida' }, 401);
  }

  if (ev.event !== 'transaction.updated') return c.json({ ok: true, omitido: 'evento' });
  const t = ev.data?.transaction ?? {};
  const id = String(t.id ?? '');
  const ref = String(t.reference ?? '');
  const flow = wompiFlow(ref);
  if (!id || !flow) return c.json({ ok: true, omitido: 'no_es_nuestra' });

  const wompiApi = c.env.WOMPI_PUBLIC_KEY?.startsWith('pub_test')
    ? 'https://sandbox.wompi.co/v1'
    : 'https://production.wompi.co/v1';
  const realRes = await fetch(`${wompiApi}/transactions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${c.env.WOMPI_PUBLIC_KEY}` },
  });
  if (!realRes.ok) return c.json({ ok: false, error: 'no_pude_confirmar' }, 502);
  const real = ((await realRes.json()) as { data?: Record<string, unknown> }).data;
  if (!real || String(real.reference) !== ref) {
    return c.json({ ok: false, error: 'referencia_no_coincide' }, 400);
  }

  const estado = String(real.status);
  if (estado === 'PENDING') return c.json({ ok: true, omitido: 'pendiente' });
  const aprobada = estado === 'APPROVED';
  if (!aprobada && !['DECLINED', 'VOIDED', 'ERROR'].includes(estado)) {
    return c.json({ ok: true, omitido: estado });
  }

  const rpcNombre =
    flow === 'cliente'
      ? 'wompi_acreditar_cliente'
      : flow === 'servicio'
        ? 'wompi_acreditar_servicio'
        : 'wompi_acreditar';
  const rpcRes = await supabaseRpc(c.env, rpcNombre, {
    p_reference: ref,
    p_tx: id,
    p_centavos: Number(real.amount_in_cents ?? 0),
    p_aprobada: aprobada,
  });
  const data = await rpcRes.json().catch(() => null);
  return c.json({ ok: rpcRes.ok, resultado: data }, rpcRes.ok ? 200 : 400);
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

  const rpcRes = await supabaseRpc(c.env, 'vincular_google_auth', {
    p_email: email,
    p_nombre: nombre,
    p_google_sub: sub,
    p_avatar_url: avatarUrl || null,
    p_phone: body.phone ? normTel(body.phone) : null,
  });
  const data = await rpcRes.json().catch(() => ({ ok: false }));
  return c.json(data, rpcRes.ok ? 200 : 500);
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
      reachable: supabaseOk,
      mandado_formula_live: mandadoFormulaOk,
    },
    integrations: {
      wompi_checkout: Boolean(c.env.WOMPI_PUBLIC_KEY),
      wompi_signed: Boolean(c.env.WOMPI_INTEGRITY_SECRET && c.env.WOMPI_EVENTS_SECRET),
      inalambria_sms: Boolean(c.env.INALAMBRIA_API_KEY),
      resend_email: Boolean(c.env.RESEND_API_KEY),
      whatsapp_cloud: Boolean(c.env.WHATSAPP_ACCESS_TOKEN && c.env.WHATSAPP_APP_SECRET),
      anthropic_ia: Boolean(c.env.ANTHROPIC_API_KEY),
      google_auth: Boolean(c.env.GOOGLE_CLIENT_ID || c.env.SUPABASE_URL),
    },
  });
});
