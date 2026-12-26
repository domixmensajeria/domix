/**
 * Lightweight PostgREST, Storage & Messaging helpers for EasyPanel Self-Hosted Supabase.
 */

import { renderCorreo } from './correos/plantilla';

export type FotoAncha = 'entrega-sol' | 'camioneta-via' | 'domi-moto' | 'paga-facil' | 'bodega';
const STAFF_ROLES = new Set(['admin', 'coordinador', 'despachador']);

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function timingSafeStrEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ua = new Uint8Array(ha);
  const ub = new Uint8Array(hb);
  let diff = ua.length ^ ub.length;
  for (let i = 0; i < ua.length; i++) diff |= ua[i]! ^ (ub[i] ?? 0);
  return diff === 0;
}

export function randomTokenHex(bytes = 32): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function numericCode(length = 6): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 10 ** length;
  return String(n).padStart(length, '0');
}

export function toE164(raw: string): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (String(raw).trim().startsWith('+') && digits.length >= 10) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith('57')) return `+${digits}`;
  if (digits.length === 10) return `+57${digits}`;
  // Claves de otros países: ya traen su indicativo.
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function escapeHtml(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatCop(n: number): string {
  return '$' + Math.round(n || 0).toLocaleString('es-CO');
}

function serviceHeaders(env: Env, extra: Record<string, string> = {}): HeadersInit {
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function dbRpc<T = unknown>(
  env: Env,
  name: string,
  params: Record<string, unknown>,
  useServiceRole = true,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const key = useServiceRole ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => null)) as T | null;
  return { ok: res.ok, status: res.status, data };
}

export async function dbSelect<T = Record<string, unknown>>(
  env: Env,
  table: string,
  queryString: string,
): Promise<T[]> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?${queryString}`, {
    headers: serviceHeaders(env),
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => [])) as T[];
  return Array.isArray(data) ? data : [];
}

export async function dbCount(env: Env, table: string, queryString: string): Promise<number> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?${queryString}`, {
    method: 'HEAD',
    headers: serviceHeaders(env, { Prefer: 'count=exact' }),
  });
  const range = res.headers.get('content-range');
  if (!range) return 0;
  const total = Number(range.split('/')[1]);
  return Number.isFinite(total) ? total : 0;
}

export async function dbInsert<T = Record<string, unknown>>(
  env: Env,
  table: string,
  rows: Record<string, unknown> | Record<string, unknown>[],
  upsertConflict?: string,
): Promise<{ ok: boolean; rows: T[] }> {
  const prefer = upsertConflict
    ? 'return=representation,resolution=merge-duplicates'
    : 'return=representation';
  const qs = upsertConflict ? `?on_conflict=${encodeURIComponent(upsertConflict)}` : '';
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}${qs}`, {
    method: 'POST',
    headers: serviceHeaders(env, { Prefer: prefer }),
    body: JSON.stringify(rows),
  });
  const data = (await res.json().catch(() => [])) as T[];
  return { ok: res.ok, rows: Array.isArray(data) ? data : [] };
}

export async function dbUpdate(
  env: Env,
  table: string,
  filterQuery: string,
  patch: Record<string, unknown>,
): Promise<boolean> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?${filterQuery}`, {
    method: 'PATCH',
    headers: serviceHeaders(env, { Prefer: 'return=minimal' }),
    body: JSON.stringify(patch),
  });
  return res.ok;
}

export async function dbDelete(env: Env, table: string, filterQuery: string): Promise<boolean> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?${filterQuery}`, {
    method: 'DELETE',
    headers: serviceHeaders(env),
  });
  return res.ok;
}

export async function dbConfigValue(env: Env, key: string): Promise<string | null> {
  const rows = await dbSelect<{ value?: string }>(
    env,
    'app_config',
    `key=eq.${encodeURIComponent(key)}&select=value&limit=1`,
  );
  return rows[0]?.value ?? null;
}

export async function storageCreateSignedUploadUrl(
  env: Env,
  bucket: string,
  objectPath: string,
): Promise<{ path: string; token: string } | null> {
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  const res = await fetch(
    `${env.SUPABASE_URL}/storage/v1/object/upload/sign/${bucket}/${encodedPath}`,
    {
      method: 'POST',
      headers: serviceHeaders(env, { 'x-upsert': 'true' }),
      body: JSON.stringify({}),
    },
  );
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { url?: string; token?: string } | null;
  if (!data?.url) return null;
  const token =
    data.token || new URL(data.url, 'https://placeholder.local').searchParams.get('token') || '';
  if (!token) return null;
  return { path: objectPath, token };
}

export async function storageListObjects(
  env: Env,
  bucket: string,
  prefix: string,
): Promise<Array<{ name: string; created_at?: string }>> {
  const res = await fetch(`${env.SUPABASE_URL}/storage/v1/object/list/${bucket}`, {
    method: 'POST',
    headers: serviceHeaders(env),
    body: JSON.stringify({ prefix, limit: 100 }),
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => [])) as Array<{ name: string; created_at?: string }>;
  return Array.isArray(data) ? data : [];
}

export async function sendResendEmail(
  env: Env,
  opts: {
    to: string;
    subject: string;
    html?: string;
    text?: string;
    /** Enlace para dejar de recibirlos: Gmail lo muestra junto al remitente. */
    baja?: string;
    /** Evita que un reintento mande el mismo correo dos veces. */
    clave?: string;
  },
): Promise<{ ok: boolean; id?: string; error?: string; status?: number }> {
  const apiKey = (env.RESEND_API_KEY ?? '').trim();
  if (!apiKey) {
    return { ok: false, error: 'resend_no_configurado', status: 503 };
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(opts.clave ? { 'Idempotency-Key': opts.clave } : {}),
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || 'Domix <no-reply@domixmensajeria.com>',
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      reply_to: env.EMAIL_OPERACIONES || 'domixmensajeriasas@gmail.com',
      ...(opts.baja
        ? {
            headers: {
              'List-Unsubscribe': `<${opts.baja}>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
          }
        : {}),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) return { ok: false, error: data.message ?? 'resend_error', status: 502 };
  return { ok: true, id: data.id };
}

/** Correos de servicio (códigos, recibos, avisos): la misma plantilla de las secuencias. */
export function renderDomixEmail(opts: {
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  /** Foto ancha de `/correo/a/`. Con `null` va sin foto. */
  foto?: FotoAncha | null;
  highlight?: { label: string; value: string };
}): string {
  const foto = opts.foto === undefined ? 'entrega-sol' : opts.foto;
  return renderCorreo({
    previa: opts.eyebrow,
    titulo: opts.title,
    html: opts.bodyHtml,
    ...(foto ? { portada: { img: `a/${foto}`, alt: 'Domix' } } : {}),
    ...(opts.ctaLabel && opts.ctaUrl ? { cta: [opts.ctaLabel, opts.ctaUrl] } : {}),
    ...(opts.highlight
      ? { bloques: [{ t: 'codigo', etiqueta: opts.highlight.label, valor: opts.highlight.value }] }
      : {}),
  });
}

export async function sendInalambriaSms(
  env: Env,
  e164: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!env.INALAMBRIA_API_KEY) return { ok: false, error: 'inalambria_no_configurado' };
  try {
    const res = await fetch('https://api.inalambria.express/v1/messages/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.INALAMBRIA_API_KEY}`,
      },
      body: JSON.stringify({ content: text, recipients: [e164], async: false }),
    });
    if (res.ok) return { ok: true };
    return { ok: false, error: res.status === 402 ? 'sin_saldo_sms' : 'sms_fallo' };
  } catch {
    return { ok: false, error: 'sms_fallo' };
  }
}

export async function verifyStaffToken(env: Env, token: string | undefined): Promise<boolean> {
  if (!token || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return false;
  try {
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
    const data = (Array.isArray(raw) ? raw[0] : raw) as {
      ok?: boolean;
      rol?: string;
      role?: string;
      is_active?: boolean;
    } | null;
    const role = data?.rol ?? data?.role;
    return Boolean(
      data?.ok !== false && data?.is_active !== false && role && STAFF_ROLES.has(role),
    );
  } catch {
    return false;
  }
}

export async function verifyWebhookSecret(
  env: Env,
  secretHeader: string | undefined,
): Promise<boolean> {
  if (!env.WEBHOOK_SECRET || !secretHeader) return false;
  return timingSafeStrEqual(env.WEBHOOK_SECRET, secretHeader);
}

/** El token de Meta suele pegarse con comillas, "Bearer " o el nombre de la variable: se extrae solo el token. */
export function tokenMeta(valor: string | undefined): string {
  const texto = String(valor ?? '');
  return texto.match(/EAA[A-Za-z0-9]{20,}/)?.[0] ?? texto.trim();
}
