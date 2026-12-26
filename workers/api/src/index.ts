import { verifyWebhookSecret } from './supabaseRest';
import { enVivoRoutes } from './envivo';
import { trmRoutes } from './trm';
import { rpcPublica } from './borde';
import { caliRoutes } from './caliAvisos';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { edgeFunctionRoutes } from './edgeFunctions';
import { emailMarketingRoutes } from './emailMarketing';
import { emailSequenceRoutes } from './emailSequences';
import { geoRoutes } from './geo';
import { integrationRoutes } from './integrations';
import { notificationRoutes } from './notifications';
import { pushAvisoRoutes, pushRoutes } from './push';
import { avisoEquipoRoutes } from './avisoEquipo';
import { empresaApiRoutes } from './empresaApi';
import { opinionesRoutes } from './opiniones';
import { rateLimit } from './ratelimit';
import { telemetryRoutes } from './telemetry';
import { whatsappRoutes } from './whatsapp';

const app = new Hono<{ Bindings: Env }>();

const CORS_ALLOW_HEADERS = [
  'Content-Type',
  'x-domix-token',
  'x-domix-secret',
  'apikey',
  'authorization',
  'x-client-info',
  'prefer',
  'range',
  'accept-profile',
  'content-profile',
  'x-upsert',
];

const CORS_EXPOSE_HEADERS = ['content-range', 'range-unit', 'x-supabase-api-version'];

const corsMiddlewareFactory = (allowedOrigins: string | undefined) => {
  const allow = new Set(
    (allowedOrigins ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  return cors({
    origin: (origin) => (allow.has(origin) ? origin : ''),
    credentials: true,
    allowHeaders: CORS_ALLOW_HEADERS,
    exposeHeaders: CORS_EXPOSE_HEADERS,
    // El navegador pregunta el permiso una vez al día y no antes de cada consulta.
    maxAge: 86400,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  });
};

for (const prefix of ['/api/*', '/rest/*', '/auth/*', '/storage/*', '/functions/*', '/graphql/*']) {
  app.use(prefix, async (c, next) => corsMiddlewareFactory(c.env.ALLOWED_ORIGINS)(c, next));
}

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: 'unhandled error',
      error: err instanceof Error ? err.message : String(err),
      path: new URL(c.req.url).pathname,
    }),
  );
  return c.json({ error: 'Internal server error' }, 500);
});

app.get('/', (c) =>
  c.json({
    ok: true,
    service: 'domix-api',
    gateway: 'api.domixmensajeria.com',
    supabase_proxy: true,
  }),
);

// Postgres Meta & Studio never get exposed through public api.domixmensajeria.com
app.all('/pg', (c) => c.json({ ok: false, error: 'forbidden' }, 403));
app.all('/pg/*', (c) => c.json({ ok: false, error: 'forbidden' }, 403));

app.get('/api/health', (c) => c.json({ ok: true, service: 'domix-api' }));
app.get('/api/openapi.json', (c) =>
  c.json({
    openapi: '3.0.3',
    info: { title: 'Domix API & Self-Hosted Supabase Gateway', version: '0.2.0' },
    paths: {
      '/api/health': { get: { summary: 'Health check' } },
      '/api/geocode': { get: { summary: 'Photon geocode proxy (Buenaventura bbox)' } },
      '/api/ruta': { get: { summary: 'OSRM route proxy (Suroccidente)' } },
      '/api/tiles/{z}/{x}/{y}': { get: { summary: 'OSM tiles proxy (Colombia bounds)' } },
      '/api/whatsapp': {
        get: { summary: 'Meta Cloud webhook verification' },
        post: { summary: 'Meta Cloud webhook receiver + AI draft extraction' },
      },
      '/api/leer-chat': { post: { summary: 'Re-run AI extraction on WhatsApp conversation' } },
      '/api/responder': { post: { summary: 'Send WhatsApp reply via Meta Graph API v21.0' } },
      '/api/notificaciones/plantillas': {
        get: { summary: 'List official Meta WhatsApp UTILITY templates and channel status' },
      },
      '/api/notificaciones/enviar': {
        post: {
          summary:
            'Send WhatsApp UTILITY template with automatic SMS (Inalambria) and Email (Resend) cascade',
        },
      },
      '/api/mandado/cotizar': {
        post: { summary: 'Official Mandado wait-time quote (15 min base + km + wait)' },
      },
      '/api/sms/enviar': { post: { summary: 'Send OTP SMS via Inalambria' } },
      '/api/sms/verificar': { post: { summary: 'Verify OTP SMS and obtain annual device_token' } },
      '/api/email/enviar': {
        post: { summary: 'Send transactional email via Resend (staff only)' },
      },
      '/api/wompi/checkout': { post: { summary: 'Sign Wompi checkout URL (DX-, DXC-, DXS-)' } },
      '/api/wompi/webhook': { post: { summary: 'Receive and triple-verify Wompi events' } },
      '/api/wompi/merchant': { get: { summary: 'Fetch Wompi merchant acceptance tokens' } },
      '/api/wompi/transaccion/{reference}': {
        get: { summary: 'Reconcile live Wompi transaction by reference' },
      },
      '/api/tracking/config': {
        get: { summary: 'Get active Meta Pixel / GTM / GA4 public IDs' },
        post: { summary: 'Update Meta Pixel / GTM / GA4 IDs in Supabase (staff only)' },
      },
      '/api/capi/evento': {
        post: { summary: 'Ingest web events to Supabase + Meta CAPI + GA4 Measurement Protocol' },
      },
      '/api/auth/google': { post: { summary: 'Verify Google Auth & link profile session' } },
      '/api/status': { get: { summary: 'Live integration connectivity check' } },
      '/rest/v1/{path}': { post: { summary: 'EasyPanel PostgREST gateway proxy' } },
      '/auth/v1/{path}': { get: { summary: 'EasyPanel GoTrue gateway proxy' } },
      '/storage/v1/{path}': { post: { summary: 'EasyPanel Storage gateway proxy' } },
      '/realtime/v1/{path}': { get: { summary: 'EasyPanel Realtime WebSocket proxy' } },
      '/functions/v1/{name}': { post: { summary: 'Domix Edge Functions gateway' } },
    },
  }),
);

// Límites por IP (mejor esfuerzo) en rutas públicas que consumen terceros o disparan envíos.
app.use('/api/push/*', rateLimit('push', 30));
app.use('/api/geocode', rateLimit('geocode', 150));
app.use('/api/geocode/*', rateLimit('reverso', 40));
app.use('/api/ruta', rateLimit('ruta', 40));
app.use('/api/tiles/*', rateLimit('tiles', 900));
app.use('/api/capi/evento', rateLimit('capi', 60));
app.use('/api/emails/*', rateLimit('emails', 15));
app.use('/api/auth/recuperar/*', rateLimit('recuperar', 10));
// El webhook de Wompi llega desde sus servidores: no se limita para no perder eventos.
app.use('/api/wompi/checkout', rateLimit('wompi', 30));
app.use('/api/wompi/merchant', rateLimit('wompi', 30));
app.use('/api/wompi/transaccion/*', rateLimit('wompi', 60));
app.use('/api/sms/*', rateLimit('sms', 8));
app.use('/api/email/*', rateLimit('email', 10));
app.use('/api/mandado/*', rateLimit('mandado', 60));
// La base avisa cada cambio desde una sola dirección: con su secreto no tiene límite.
const limiteFunciones = rateLimit('functions', 60);
app.use('/functions/v1/*', async (c, next) => {
  const s = c.req.header('x-domix-secret');
  if (s && (await verifyWebhookSecret(c.env, s))) return next();
  return limiteFunciones(c, next);
});

app.use('/empresas/v1/*', rateLimit('empresas', 240));
app.route('/empresas/v1', empresaApiRoutes);
app.route('/api', opinionesRoutes);
app.route('/api', geoRoutes);
app.route('/api', trmRoutes);
app.route('/api', caliRoutes);
app.route('/api', integrationRoutes);
app.route('/api', notificationRoutes);
app.route('/', emailSequenceRoutes);
app.route('/', emailMarketingRoutes);
app.route('/api', telemetryRoutes);
app.route('/api', whatsappRoutes);
app.route('/functions/v1', edgeFunctionRoutes);
app.route('/api', pushRoutes);
app.route('/functions/v1', pushAvisoRoutes);
app.route('/functions/v1', enVivoRoutes);
app.route('/functions/v1', avisoEquipoRoutes);

async function proxyToSupabase(rawReq: Request, env: Env): Promise<Response> {
  if (!env.SUPABASE_URL) {
    return new Response(JSON.stringify({ ok: false, error: 'supabase_no_configurado' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const incomingUrl = new URL(rawReq.url);
  const upstreamBase = env.SUPABASE_URL.replace(/\/$/, '');
  const targetUrl = `${upstreamBase}${incomingUrl.pathname}${incomingUrl.search}`;

  const fwdHeaders = new Headers(rawReq.headers);
  fwdHeaders.delete('host');
  fwdHeaders.delete('cf-connecting-ip');
  fwdHeaders.delete('cf-ray');
  fwdHeaders.delete('cf-visitor');
  fwdHeaders.set('x-forwarded-host', incomingUrl.host);
  fwdHeaders.set('x-forwarded-proto', incomingUrl.protocol.replace(':', ''));

  const isUpgrade = rawReq.headers.get('upgrade')?.toLowerCase() === 'websocket';
  const init: RequestInit = {
    method: rawReq.method,
    headers: fwdHeaders,
    redirect: 'manual',
    ...(rawReq.method !== 'GET' && rawReq.method !== 'HEAD' ? { body: rawReq.body } : {}),
  };

  const upstreamRes = await fetch(targetUrl, init);
  if (isUpgrade) return upstreamRes;

  const resHeaders = new Headers(upstreamRes.headers);
  for (const h of Array.from(resHeaders.keys())) {
    if (h.toLowerCase().startsWith('access-control-')) {
      resHeaders.delete(h);
    }
  }
  const loc = resHeaders.get('location');
  if (loc && loc.startsWith(upstreamBase)) {
    resHeaders.set('location', incomingUrl.origin + loc.slice(upstreamBase.length));
  }

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: resHeaders,
  });
}

for (const path of [
  '/rest/*',
  '/auth/*',
  '/storage/*',
  '/realtime/*',
  '/graphql/*',
  '/functions/*',
]) {
  app.all(path, async (c) => {
    const pasar = (r: Request) => proxyToSupabase(r, c.env);
    return (await rpcPublica(c.req.raw, c.executionCtx, pasar)) ?? pasar(c.req.raw);
  });
}

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
