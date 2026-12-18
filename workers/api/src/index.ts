import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { geoRoutes } from './geo';
import { integrationRoutes } from './integrations';
import { whatsappRoutes } from './whatsapp';

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', async (c, next) => {
  const allow = new Set(
    (c.env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean),
  );
  const corsMiddleware = cors({
    origin: (origin) => (allow.has(origin) ? origin : ''),
    allowHeaders: ['Content-Type', 'x-domix-token'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
  });
  return corsMiddleware(c, next);
});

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

app.get('/api/health', (c) => c.json({ ok: true, service: 'domix-api' }));
app.get('/api/openapi.json', (c) =>
  c.json({
    openapi: '3.0.3',
    info: { title: 'Domix API Worker', version: '0.1.0' },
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
      '/api/mandado/cotizar': {
        post: { summary: 'Official Mandado wait-time quote (15 min base + km + wait)' },
      },
      '/api/sms/enviar': { post: { summary: 'Send OTP SMS via Inalambria / Supabase' } },
      '/api/sms/verificar': { post: { summary: 'Verify OTP SMS and obtain annual device_token' } },
      '/api/email/enviar': {
        post: { summary: 'Send transactional email via Resend (staff only)' },
      },
      '/api/wompi/checkout': { post: { summary: 'Sign Wompi checkout URL (DX-, DXC-, DXS-)' } },
      '/api/wompi/webhook': { post: { summary: 'Receive and triple-verify Wompi events' } },
      '/api/auth/google': {
        post: { summary: 'Verify Google Auth (GIS or Easypanel Supabase) & link session' },
      },
      '/api/status': { get: { summary: 'Live integration connectivity check' } },
    },
  }),
);

app.route('/api', geoRoutes);
app.route('/api', integrationRoutes);
app.route('/api', whatsappRoutes);

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
