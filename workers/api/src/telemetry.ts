import { conBorde } from './borde';
import { normTel } from '@domix/core';
import { Hono } from 'hono';
import { z } from 'zod';
import { dbConfigValue, dbInsert, sha256Hex, verifyStaffToken } from './supabaseRest';
import { META_GRAPH_VERSION } from './whatsappTemplates';

const META_STANDARD_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'Purchase',
  'Lead',
  'CompleteRegistration',
  'Contact',
]);

const ClientEventSchema = z.object({
  event_name: z.string().min(1).max(64),
  event_id: z.string().min(4).max(128).optional(),
  app_host: z.string().max(120).optional(),
  page_path: z.string().max(300).optional(),
  page_url: z.string().max(500).optional(),
  value: z.number().min(0).optional(),
  currency: z.string().max(8).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(32).optional(),
  fbclid: z.string().max(200).optional(),
  gclid: z.string().max(200).optional(),
  fbp: z.string().max(200).optional(),
  fbc: z.string().max(200).optional(),
  utm_source: z.string().max(120).optional(),
  utm_medium: z.string().max(120).optional(),
  utm_campaign: z.string().max(120).optional(),
  utm_content: z.string().max(120).optional(),
  utm_term: z.string().max(120).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const TrackingConfigPatchSchema = z.object({
  meta_pixel_id: z.string().max(64).optional(),
  gtm_id: z.string().max(64).optional(),
  ga4_measurement_id: z.string().max(64).optional(),
  tracking_activo: z.boolean().optional(),
});

export interface PublicTrackingConfig {
  meta_pixel_id: string;
  gtm_id: string;
  ga4_measurement_id: string;
  tracking_activo: boolean;
  capi_configured: boolean;
  ga4_mp_configured: boolean;
}

export async function resolvePublicTrackingConfig(env: Env): Promise<PublicTrackingConfig> {
  const [dbPixel, dbGtm, dbGa4, dbActivo] = await Promise.all([
    env.META_PIXEL_ID ? Promise.resolve(env.META_PIXEL_ID) : dbConfigValue(env, 'meta_pixel_id'),
    env.GTM_ID ? Promise.resolve(env.GTM_ID) : dbConfigValue(env, 'gtm_id'),
    env.GA4_MEASUREMENT_ID
      ? Promise.resolve(env.GA4_MEASUREMENT_ID)
      : dbConfigValue(env, 'ga4_measurement_id'),
    dbConfigValue(env, 'tracking_activo'),
  ]);

  const pixelId = (dbPixel ?? '').trim();
  const gtmId = (dbGtm ?? '').trim();
  const ga4Id = (dbGa4 ?? '').trim();
  const capiToken = (env.META_CAPI_TOKEN || env.WHATSAPP_ACCESS_TOKEN || '').trim();

  return {
    meta_pixel_id: pixelId,
    gtm_id: gtmId,
    ga4_measurement_id: ga4Id,
    tracking_activo: dbActivo !== 'off',
    capi_configured: Boolean(pixelId && capiToken),
    ga4_mp_configured: Boolean(ga4Id && env.GA4_API_SECRET),
  };
}

export interface ServerConversionInput {
  eventName: string;
  eventId?: string;
  source?: 'web' | 'wompi_webhook' | 'whatsapp_cloud' | 'api_server';
  appHost?: string;
  pagePath?: string;
  pageUrl?: string;
  value?: number;
  currency?: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  city?: string | null;
  fbclid?: string;
  gclid?: string;
  fbp?: string;
  fbc?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  clientIp?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Registra el evento en Supabase (`analytics_eventos`) y lo despacha en tiempo real
 * hacia Meta Conversions API (CAPI) + Google Analytics 4 Measurement Protocol cuando están configurados.
 */
export async function dispatchServerConversion(
  env: Env,
  input: ServerConversionInput,
): Promise<{
  ok: boolean;
  event_id: string;
  supabase_ok: boolean;
  capi_status: string;
  ga4_status: string;
}> {
  const eventId = input.eventId || `dx_${crypto.randomUUID()}`;
  const source = input.source ?? 'api_server';
  const cfg = await resolvePublicTrackingConfig(env);

  let capiStatus = 'sin_configurar';
  let ga4Status = 'sin_configurar';

  const capiToken = (env.META_CAPI_TOKEN || env.WHATSAPP_ACCESS_TOKEN || '').trim();
  if (cfg.meta_pixel_id && capiToken) {
    try {
      const userData: Record<string, unknown> = {
        country: [await sha256Hex('co')],
      };
      if (input.email) {
        userData.em = [await sha256Hex(input.email.trim().toLowerCase())];
      }
      if (input.phone) {
        const clean10 = normTel(input.phone);
        const e164Digits = clean10.length === 10 ? `57${clean10}` : input.phone.replace(/\D/g, '');
        if (e164Digits.length >= 10) userData.ph = [await sha256Hex(e164Digits)];
      }
      if (input.firstName) {
        userData.fn = [await sha256Hex(input.firstName.trim().toLowerCase())];
      }
      if (input.city) {
        userData.ct = [await sha256Hex(input.city.trim().toLowerCase().replace(/\s+/g, ''))];
      }
      if (input.clientIp) userData.client_ip_address = input.clientIp;
      if (input.userAgent) userData.client_user_agent = input.userAgent;
      if (input.fbp) userData.fbp = input.fbp;
      if (input.fbc) userData.fbc = input.fbc;

      const metaEventName = META_STANDARD_EVENTS.has(input.eventName)
        ? input.eventName
        : input.eventName === 'ClickWhatsApp'
          ? 'Contact'
          : input.eventName;

      const customData: Record<string, unknown> = { ...(input.metadata ?? {}) };
      if (typeof input.value === 'number' && Number.isFinite(input.value)) {
        customData.value = input.value;
        customData.currency = input.currency || 'COP';
      }

      const capiRes = await fetch(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${cfg.meta_pixel_id}/events?access_token=${encodeURIComponent(capiToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            data: [
              {
                event_name: metaEventName,
                event_time: Math.floor(Date.now() / 1000),
                event_id: eventId,
                action_source: source === 'web' ? 'website' : 'system_generated',
                event_source_url:
                  input.pageUrl ||
                  `https://${input.appHost || 'domixmensajeria.com'}${input.pagePath || '/'}`,
                user_data: userData,
                custom_data: customData,
              },
            ],
          }),
          signal: AbortSignal.timeout(3000),
        },
      );
      capiStatus = capiRes.ok ? 'enviado' : `error_${capiRes.status}`;
    } catch {
      capiStatus = 'error';
    }
  }

  if (cfg.ga4_measurement_id && env.GA4_API_SECRET) {
    try {
      const gaName = input.eventName
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 40);
      const gaRes = await fetch(
        `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(cfg.ga4_measurement_id)}&api_secret=${encodeURIComponent(env.GA4_API_SECRET)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id: input.fbp || eventId,
            events: [
              {
                name: gaName,
                params: {
                  page_location:
                    input.pageUrl ||
                    `https://${input.appHost || 'domixmensajeria.com'}${input.pagePath || '/'}`,
                  currency: input.currency || 'COP',
                  ...(typeof input.value === 'number' ? { value: input.value } : {}),
                  ...(input.metadata ?? {}),
                },
              },
            ],
          }),
          signal: AbortSignal.timeout(3000),
        },
      );
      ga4Status = gaRes.ok ? 'enviado' : `error_${gaRes.status}`;
    } catch {
      ga4Status = 'error';
    }
  }

  let supabaseOk = false;
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const ins = await dbInsert(
        env,
        'analytics_eventos',
        {
          event_id: eventId,
          event_name: input.eventName,
          source,
          app_host: input.appHost ?? null,
          page_path: input.pagePath ?? null,
          value: typeof input.value === 'number' ? input.value : null,
          currency: input.currency || 'COP',
          fbclid: input.fbclid ?? null,
          gclid: input.gclid ?? null,
          fbp: input.fbp ?? null,
          fbc: input.fbc ?? null,
          utm_source: input.utmSource ?? null,
          utm_medium: input.utmMedium ?? null,
          utm_campaign: input.utmCampaign ?? null,
          utm_content: input.utmContent ?? null,
          utm_term: input.utmTerm ?? null,
          metadata: input.metadata ?? {},
          capi_status: capiStatus,
          ga4_status: ga4Status,
        },
        'event_id,event_name,source',
      );
      supabaseOk = ins.ok;
    } catch {
      supabaseOk = false;
    }
  }

  return {
    ok: true,
    event_id: eventId,
    supabase_ok: supabaseOk,
    capi_status: capiStatus,
    ga4_status: ga4Status,
  };
}

export const telemetryRoutes = new Hono<{ Bindings: Env }>();

telemetryRoutes.get('/tracking/config', async (c) => {
  return conBorde('tracking-config', { fresco: 300, limite: 86400 }, c.executionCtx, async () =>
    c.json({ ok: true, ...(await resolvePublicTrackingConfig(c.env)) }),
  );
});

telemetryRoutes.post('/tracking/config', async (c) => {
  if (!(await verifyStaffToken(c.env, c.req.header('x-domix-token')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const raw = await c.req.json().catch(() => null);
  const parsed = TrackingConfigPatchSchema.safeParse(raw);
  if (!parsed.success) return c.json({ ok: false, error: 'parametros_invalidos' }, 400);

  const pairs: Array<{ key: string; value: string }> = [];
  if (parsed.data.meta_pixel_id !== undefined) {
    pairs.push({ key: 'meta_pixel_id', value: parsed.data.meta_pixel_id.trim() });
  }
  if (parsed.data.gtm_id !== undefined) {
    pairs.push({ key: 'gtm_id', value: parsed.data.gtm_id.trim() });
  }
  if (parsed.data.ga4_measurement_id !== undefined) {
    pairs.push({ key: 'ga4_measurement_id', value: parsed.data.ga4_measurement_id.trim() });
  }
  if (parsed.data.tracking_activo !== undefined) {
    pairs.push({ key: 'tracking_activo', value: parsed.data.tracking_activo ? 'on' : 'off' });
  }
  if (pairs.length) {
    await dbInsert(c.env, 'app_config', pairs, 'key');
  }
  const updated = await resolvePublicTrackingConfig(c.env);
  return c.json({ ok: true, ...updated });
});

telemetryRoutes.post('/capi/evento', async (c) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = ClientEventSchema.safeParse(raw);
  if (!parsed.success) return c.json({ ok: false, error: 'evento_invalido' }, 400);
  const d = parsed.data;
  const res = await dispatchServerConversion(c.env, {
    eventName: d.event_name,
    eventId: d.event_id,
    source: 'web',
    appHost: d.app_host,
    pagePath: d.page_path,
    pageUrl: d.page_url,
    value: d.value,
    currency: d.currency,
    email: d.email,
    phone: d.phone,
    fbclid: d.fbclid,
    gclid: d.gclid,
    fbp: d.fbp,
    fbc: d.fbc,
    utmSource: d.utm_source,
    utmMedium: d.utm_medium,
    utmCampaign: d.utm_campaign,
    utmContent: d.utm_content,
    utmTerm: d.utm_term,
    clientIp: c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || null,
    userAgent: c.req.header('user-agent') || null,
    metadata: d.metadata,
  });
  return c.json(res);
});
