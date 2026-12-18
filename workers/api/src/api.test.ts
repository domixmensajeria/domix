import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiOrderDraftSchema } from './ai';
import app from './index';
import { sendNotificationCascade, sendOtpNotificationCascade } from './notifications';

const MOCK_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'srv',
  SITE_URL: 'https://domixmensajeria.com',
  APP_URL: 'https://app.domixmensajeria.com',
  ANTHROPIC_API_KEY: '',
  ANTHROPIC_MODEL: 'claude-sonnet-4-5',
  META_APP_ID: '2070877146950875',
  WHATSAPP_WABA_ID: '2748057355667871',
  WHATSAPP_PHONE_NUMBER_ID: '1423563494182012',
  WHATSAPP_ACCESS_TOKEN: 'tok',
  WHATSAPP_VERIFY_TOKEN: 'domix_wa_2026',
  WHATSAPP_APP_SECRET: 'secret_test',
  WEBHOOK_SECRET: 'hook_secret',
  RESEND_API_KEY: '',
  RESEND_FROM: 'Domix <onboarding@resend.dev>',
  EMAIL_OPERACIONES: 'domixmensajeriasas@gmail.com',
  INALAMBRIA_API_KEY: '',
  WOMPI_PUBLIC_KEY: 'pub_test_123',
  WOMPI_INTEGRITY_SECRET: '',
  WOMPI_EVENTS_SECRET: 'events_secret',
  GOOGLE_CLIENT_ID: '',
  ALLOWED_ORIGINS: 'https://domixmensajeria.com,https://panel.domixmensajeria.com',
} as unknown as Env;

const MOCK_CTX = {
  waitUntil: () => {},
  passThroughOnException: () => {},
  props: {},
} as unknown as ExecutionContext;

describe('Domix API Worker', () => {
  it('GET /api/health returns ok', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/health'),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, service: 'domix-api' });
  });

  it('GET /api/whatsapp verifies matching token and rejects wrong token', async () => {
    const ok = await app.fetch(
      new Request(
        'https://api.domixmensajeria.com/api/whatsapp?hub.mode=subscribe&hub.verify_token=domix_wa_2026&hub.challenge=12345',
      ),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe('12345');

    const bad = await app.fetch(
      new Request(
        'https://api.domixmensajeria.com/api/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345',
      ),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(bad.status).toBe(403);
  });

  it('POST /api/whatsapp rejects unsigned requests', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/whatsapp', {
        method: 'POST',
        body: '{}',
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(401);
  });

  it('GET /api/tiles rejects tiles outside Colombia', async () => {
    // tile (10, 512, 340) is in Europe
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/tiles/10/512/340'),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(403);
  });

  it('GET /api/ruta rejects coordinates outside southwest Colombia', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/ruta?a=40.7,-74.0&b=40.8,-73.9'),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(400);
  });

  it('AiOrderDraftSchema validates structured drafts', () => {
    const parsed = AiOrderDraftSchema.safeParse({
      servicio: 'domicilio',
      cliente_nombre: 'Leidy',
      direccion_recogida: 'Centro, Cra 3',
      direccion_entrega: 'Pueblo Nuevo',
      turbo: true,
      datos_faltantes: [],
      respuesta_sugerida: 'Con gusto te enviamos un domiciliario.',
      confianza: 0.92,
    });
    expect(parsed.success).toBe(true);
  });

  it('POST /api/mandado/cotizar aplica fórmula oficial 3 km + 35 min = $13.600', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/mandado/cotizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ distanceKm: 3, waitMinutes: 35 }),
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      total: number;
      extraWaitMinutes: number;
      waitFee: number;
    };
    expect(data.ok).toBe(true);
    expect(data.extraWaitMinutes).toBe(20);
    expect(data.waitFee).toBe(5000);
    expect(data.total).toBe(13600);
  });

  it('POST /api/email/enviar exige sesión staff', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/email/enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: 'a@b.co', subject: 'Hola', text: 'Test' }),
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(401);
  });

  it('POST /api/wompi/webhook rechaza eventos sin firma válida', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/wompi/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'transaction.updated', data: {} }),
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/google rechaza payload vacío', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(400);
  });

  it('bloquea /pg y /pg/* en el gateway público', async () => {
    const r1 = await app.fetch(
      new Request('https://api.domixmensajeria.com/pg/query', { method: 'POST', body: '{}' }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(r1.status).toBe(403);
    const r2 = await app.fetch(
      new Request('https://api.domixmensajeria.com/pg'),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(r2.status).toBe(403);
  });

  it('responde CORS completo en rutas proxeadas de Supabase', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/rest/v1/rpc/calcular_tarifa_mandado', {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://domixmensajeria.com',
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'x-domix-token,apikey,authorization,content-type',
        },
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://domixmensajeria.com');
    expect(res.headers.get('Access-Control-Allow-Headers')?.toLowerCase()).toContain(
      'x-domix-token',
    );
  });

  it('/functions/v1/notificar-conductor y wompi-webhook exigen secretos', async () => {
    const n = await app.fetch(
      new Request('https://api.domixmensajeria.com/functions/v1/notificar-conductor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(n.status).toBe(401);

    const w = await app.fetch(
      new Request('https://api.domixmensajeria.com/functions/v1/wompi-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'transaction.updated' }),
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(w.status).toBe(401);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/notificaciones/plantillas devuelve las 17 plantillas (1 AUTH + 16 UTILITY)', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/notificaciones/plantillas'),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      waba_id: string;
      phone_number_id: string;
      meta_app_id: string;
      total_templates: number;
      templates: Array<{
        name: string;
        category: string;
        language: string;
        meta_payload: {
          components: Array<{
            type: string;
            text?: string;
            add_security_recommendation?: boolean;
            example?: { body_text: string[][] };
          }>;
        };
      }>;
    };
    expect(data.ok).toBe(true);
    expect(data.waba_id).toBe('2748057355667871');
    expect(data.phone_number_id).toBe('1423563494182012');
    expect(data.meta_app_id).toBe('2070877146950875');
    expect(data.total_templates).toBe(17);
    expect(data.templates).toHaveLength(17);

    const otp = data.templates.find((t) => t.name === 'domix_otp_verificacion');
    expect(otp?.category).toBe('AUTHENTICATION');
    expect(
      otp?.meta_payload.components.find((c) => c.type === 'BODY')?.add_security_recommendation,
    ).toBe(true);

    const utilities = data.templates.filter((t) => t.category === 'UTILITY');
    expect(utilities).toHaveLength(16);
    for (const tpl of utilities) {
      expect(tpl.language).toBe('es');
      const body = tpl.meta_payload.components.find((comp) => comp.type === 'BODY');
      expect(body?.text).toBeTruthy();
      expect(body!.text!.startsWith('{{')).toBe(false);
      expect(body!.text!.endsWith('}}')).toBe(false);
      expect(body!.example?.body_text[0]?.length).toBeGreaterThan(0);
    }
  });

  it('POST /api/notificaciones/enviar exige autenticación staff o webhook secret', async () => {
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/notificaciones/enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template: 'domix_pedido_confirmado_pin',
          phone: '3106329144',
          params: { tracking_code: 'DX-1001', total_cop: '$13.600', pin_entrega: '4829' },
        }),
      }),
      MOCK_ENV,
      MOCK_CTX,
    );
    expect(res.status).toBe(401);
  });

  it('sendNotificationCascade envía plantilla UTILITY a Meta cuando está configurado', async () => {
    const calls: Array<{ url: string; body?: string }> = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      calls.push({ url, body: typeof init?.body === 'string' ? init.body : undefined });
      if (url.includes('graph.facebook.com')) {
        return new Response(JSON.stringify({ messages: [{ id: 'wamid.12345' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([{ id: 'conv-1' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const out = await sendNotificationCascade(MOCK_ENV, {
      templateName: 'domix_pedido_confirmado_pin',
      phone: '3106329144',
      email: 'cliente@example.com',
      params: {
        tracking_code: 'DX-4821',
        total_cop: '$13.600',
        pin_entrega: '4829',
        tracking_url: 'https://domixmensajeria.com/seguimiento/DX-4821',
      },
    });

    expect(out.ok).toBe(true);
    expect(out.canal).toBe('whatsapp');
    expect(out.attempts).toHaveLength(1);
    const metaCall = calls.find((c) => c.url.includes('graph.facebook.com'));
    expect(metaCall?.url).toBe('https://graph.facebook.com/v21.0/1423563494182012/messages');
    const parsedBody = JSON.parse(metaCall!.body!) as {
      type: string;
      to: string;
      template: { name: string };
    };
    expect(parsedBody.type).toBe('template');
    expect(parsedBody.to).toBe('573106329144');
    expect(parsedBody.template.name).toBe('domix_pedido_confirmado_pin');
  });

  it('sendNotificationCascade hace respaldo WhatsApp -> SMS -> Email si WhatsApp y SMS fallan', async () => {
    const order: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('api.inalambria.express')) {
        order.push('sms');
        return new Response('down', { status: 502 });
      }
      if (url.includes('api.resend.com')) {
        order.push('email');
        return new Response(JSON.stringify({ id: 're_ok_1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 500 });
    });

    const fallbackEnv = {
      ...MOCK_ENV,
      WHATSAPP_ACCESS_TOKEN: '',
      INALAMBRIA_API_KEY: 'sms_key',
      RESEND_API_KEY: 're_key',
    } as unknown as Env;

    const out = await sendNotificationCascade(fallbackEnv, {
      templateName: 'domix_servicio_entregado',
      phone: '3106329144',
      email: 'cliente@example.com',
      params: {
        tracking_code: 'DX-4821',
        total_cop: '$13.600',
        receipt_url: 'https://domixmensajeria.com/seguimiento/DX-4821',
      },
    });

    expect(out.ok).toBe(true);
    expect(out.canal).toBe('email');
    expect(order).toEqual(['sms', 'email']);
    expect(out.attempts.map((a) => `${a.channel}:${a.ok}`)).toEqual([
      'whatsapp:false',
      'sms:false',
      'email:true',
    ]);
  });

  it('sendOtpNotificationCascade intenta WhatsApp AUTHENTICATION y cae a SMS Inalambria si falla', async () => {
    const calls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      calls.push(url);
      if (url.includes('graph.facebook.com')) {
        return new Response(JSON.stringify({ error: { message: 'template pending' } }), {
          status: 400,
        });
      }
      if (url.includes('api.inalambria.express')) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      return new Response('{}', { status: 500 });
    });

    const otpEnv = { ...MOCK_ENV, INALAMBRIA_API_KEY: 'sms_ok' } as unknown as Env;
    const res = await sendOtpNotificationCascade(otpEnv, {
      e164Phone: '+573106329144',
      codigo: '482910',
    });

    expect(res.ok).toBe(true);
    expect(res.canal).toBe('sms');
    expect(
      calls.some((u) => u.includes('graph.facebook.com/v21.0/1423563494182012/messages')),
    ).toBe(true);
    expect(calls.some((u) => u.includes('api.inalambria.express'))).toBe(true);
  });

  it('GET /api/tracking/config devuelve ids públicos sin exponer tokens secretos', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{ value: '1234567890' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const capiEnv = {
      ...MOCK_ENV,
      META_PIXEL_ID: '998877665544',
      GTM_ID: 'GTM-TEST99',
      GA4_MEASUREMENT_ID: 'G-TEST99',
      META_CAPI_TOKEN: 'capi_secret_tok',
      GA4_API_SECRET: 'ga4_secret',
    } as unknown as Env;

    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/tracking/config'),
      capiEnv,
      MOCK_CTX,
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as Record<string, unknown>;
    expect(data.meta_pixel_id).toBe('998877665544');
    expect(data.gtm_id).toBe('GTM-TEST99');
    expect(data.capi_configured).toBe(true);
    expect(data.ga4_mp_configured).toBe(true);
    expect(JSON.stringify(data)).not.toContain('capi_secret_tok');
    expect(JSON.stringify(data)).not.toContain('ga4_secret');
  });

  it('POST /api/capi/evento envía evento deduplicado a Meta CAPI, GA4 y Supabase', async () => {
    const calledUrls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      calledUrls.push(url);
      return new Response(JSON.stringify({ events_received: 1 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const capiEnv = {
      ...MOCK_ENV,
      META_PIXEL_ID: '998877665544',
      META_CAPI_TOKEN: 'capi_tok',
      GA4_MEASUREMENT_ID: 'G-TEST99',
      GA4_API_SECRET: 'ga4_sec',
    } as unknown as Env;

    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/capi/evento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_name: 'ClickWhatsApp',
          event_id: 'dx_evt_001',
          app_host: 'negocios.domixmensajeria.com',
          page_path: '/',
          fbclid: 'IwAR_click_123',
          phone: '3157924906',
          metadata: { section: 'comercios' },
        }),
      }),
      capiEnv,
      MOCK_CTX,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      capi_status: string;
      ga4_status: string;
      supabase_ok: boolean;
    };
    expect(body.capi_status).toBe('enviado');
    expect(body.ga4_status).toBe('enviado');
    expect(body.supabase_ok).toBe(true);
    expect(calledUrls.some((u) => u.includes('/998877665544/events'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('google-analytics.com/mp/collect'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('/rest/v1/analytics_eventos'))).toBe(true);
  });
});
