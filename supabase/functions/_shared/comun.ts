// Utilidades compartidas por las Edge Functions de Domix.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

export const SITE_URL = Deno.env.get('SITE_URL') ?? 'https://domixmensajeria.com';

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

export function admin() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Últimos 10 dígitos: igual que public.norm_tel() en la base. */
export function norm10(t: string) {
  return String(t ?? '').replace(/\D/g, '').slice(-10);
}

/** Celular colombiano a E.164. Acepta "315 792 4906", "573157924906" o "+573157924906". */
export function aE164(t: string) {
  const d = String(t ?? '').replace(/\D/g, '');
  if (String(t).trim().startsWith('+') && d.length >= 10) return `+${d}`;
  if (d.length === 12 && d.startsWith('57')) return `+${d}`;
  if (d.length === 10) return `+57${d}`;
  return null;
}

export async function sha256Hex(texto: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function tokenAleatorio() {
  const a = crypto.getRandomValues(new Uint8Array(32));
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------------- Twilio ---------------- */

function basicAuth() {
  const sid = Deno.env.get('TWILIO_API_KEY_SID') ?? Deno.env.get('TWILIO_ACCOUNT_SID');
  const secret = Deno.env.get('TWILIO_API_KEY_SECRET') ?? Deno.env.get('TWILIO_AUTH_TOKEN');
  if (!sid || !secret) return null;
  return 'Basic ' + btoa(`${sid}:${secret}`);
}

export const twilioListo = () => !!basicAuth() && !!Deno.env.get('TWILIO_ACCOUNT_SID');

export async function verifyEnviar(telefono: string) {
  const svc = Deno.env.get('TWILIO_VERIFY_SERVICE_SID');
  const auth = basicAuth();
  if (!svc || !auth) return { ok: false, error: 'twilio_no_configurado' };
  const res = await fetch(`https://verify.twilio.com/v2/Services/${svc}/Verifications`, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: telefono, Channel: 'sms', Locale: 'es' }),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true } : { ok: false, error: d?.message ?? 'twilio_error', status: res.status };
}

export async function verifyComprobar(telefono: string, codigo: string) {
  const svc = Deno.env.get('TWILIO_VERIFY_SERVICE_SID');
  const auth = basicAuth();
  if (!svc || !auth) return { ok: false, error: 'twilio_no_configurado' };
  const res = await fetch(`https://verify.twilio.com/v2/Services/${svc}/VerificationCheck`, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: telefono, Code: codigo }),
  });
  const d = await res.json().catch(() => ({}));
  if (res.status === 404) return { ok: false, error: 'codigo_vencido' };
  return { ok: res.ok && d?.status === 'approved', error: res.ok ? undefined : d?.message };
}

/** SMS libre (agradecimiento / recibo). Usa un Messaging Service o un número emisor. */
export async function enviarSms(telefono: string, cuerpo: string) {
  const auth = basicAuth();
  const cuenta = Deno.env.get('TWILIO_ACCOUNT_SID');
  const msgSvc = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
  const from = Deno.env.get('TWILIO_SMS_FROM');
  if (!auth || !cuenta || (!msgSvc && !from)) return { ok: false, error: 'twilio_sms_no_configurado' };
  const body = new URLSearchParams({ To: telefono, Body: cuerpo });
  if (msgSvc) body.set('MessagingServiceSid', msgSvc);
  else body.set('From', from!);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${cuenta}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, sid: d.sid } : { ok: false, error: d?.message ?? 'twilio_error' };
}

/* ---------------- Resend ---------------- */

export type Adjunto = { filename: string; content: string; content_id: string; content_type?: string };

export async function enviarCorreo(to: string, subject: string, html: string, text: string, adjuntos?: Adjunto[]) {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return { ok: false, error: 'resend_no_configurado' };
  const from = Deno.env.get('RESEND_FROM') ?? 'Domix <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, reply_to: Deno.env.get('EMAIL_OPERACIONES'), ...(adjuntos?.length ? { attachments: adjuntos } : {}) }),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, id: d.id } : { ok: false, error: d?.message ?? 'resend_error' };
}

/* ---------- SMS por Inalambria (código propio, sin Twilio Verify) ---------- */
export async function inalambriaEnviar(e164: string, texto: string): Promise<{ ok: boolean; error?: string }> {
  const key = Deno.env.get('INALAMBRIA_API_KEY');
  if (!key) return { ok: false, error: 'inalambria_no_configurado' };
  try {
    const r = await fetch('https://api.inalambria.express/v1/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ content: texto, recipients: [e164], async: false }),
    });
    if (r.ok) return { ok: true };
    console.warn('[inalambria] http', r.status, (await r.text()).slice(0, 200));
    return { ok: false, error: r.status === 402 ? 'sin_saldo_sms' : 'sms_fallo' };
  } catch (e) {
    console.warn('[inalambria] red', e);
    return { ok: false, error: 'sms_fallo' };
  }
}

export function codigoNumerico(largo = 6): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** largo;
  return String(n).padStart(largo, '0');
}
