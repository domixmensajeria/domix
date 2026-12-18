import { describe, expect, it } from 'vitest';
import { AiOrderDraftSchema } from './ai';
import app from './index';

const MOCK_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'srv',
  SITE_URL: 'https://domixmensajeria.com',
  APP_URL: 'https://app.domixmensajeria.com',
  ANTHROPIC_API_KEY: '',
  ANTHROPIC_MODEL: 'claude-sonnet-4-5',
  WHATSAPP_PHONE_NUMBER_ID: '123',
  WHATSAPP_ACCESS_TOKEN: 'tok',
  WHATSAPP_VERIFY_TOKEN: 'domix_wa_2026',
  WHATSAPP_APP_SECRET: 'secret_test',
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
});
