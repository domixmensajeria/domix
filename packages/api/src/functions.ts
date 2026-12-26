import { normTel } from '@domix/core/format';
import { getSupabaseClient, SUPABASE_ANON_KEY, SUPABASE_URL } from './client';
import {
  caliWompiCrearPago,
  clienteWompiCrearPagoServicio,
  clienteWompiCrearRecarga,
  vincularGoogleSesion,
  wompiCrearRecarga,
} from './rpcs';
import {
  getSession,
  setDeviceToken,
  setSession,
  type DomixSession,
  type UserRole,
} from './storage';

type EnvMeta = { env?: Record<string, string | undefined> };

export const API_BASE_URL = (
  (import.meta as unknown as EnvMeta).env?.VITE_API_URL || 'https://api.domixmensajeria.com'
).replace(/\/$/, '');

export async function apiGatewayFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<{ data: T | null; error: Error | null }> {
  const headers = new Headers(init.headers);
  const sesion = getSession();
  if (sesion?.token && !headers.has('x-domix-token')) {
    headers.set('x-domix-token', sesion.token);
  }
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
    const body = (await res.json().catch(() => null)) as T | { error?: string } | null;
    if (!res.ok) {
      const msg = (body as { error?: string } | null)?.error ?? `HTTP ${res.status}`;
      return { data: null, error: new Error(msg) };
    }
    return { data: body as T, error: null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err : new Error(String(err)) };
  }
}

async function invokeFn<T = unknown>(
  name: string,
  body: Record<string, unknown>,
): Promise<{ data: T | null; error: Error | null }> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.functions.invoke(name, { body });
  if (error) return { data: null, error: new Error(error.message) };
  return { data: data as T, error: null };
}

/** Edge Function `verificar-telefono`: usa `{ accion: 'enviar' | 'comprobar', telefono, ... }`. */
export const verificarTelefonoEnviar = (phone: string, canal?: 'whatsapp' | 'sms') =>
  invokeFn<{ ok: boolean; provisional?: boolean; omitido?: boolean }>('verificar-telefono', {
    accion: 'enviar',
    telefono: normTel(phone),
    ...(canal ? { canal } : {}),
  });

export async function verificarTelefonoConfirmar(
  phone: string,
  code: string,
  dispositivo?: string,
) {
  const phone10 = normTel(phone);
  const res = await invokeFn<{ ok: boolean; token?: string; dias?: number; pedidos?: string[] }>(
    'verificar-telefono',
    {
      accion: 'comprobar',
      telefono: phone10,
      codigo: code,
      ...(dispositivo ? { dispositivo } : {}),
    },
  );
  if (res.data?.token) {
    setDeviceToken({
      token: res.data.token,
      phone: phone10,
      desde: new Date().toISOString(),
    });
  }
  return res;
}

export const registroConductor = (
  action:
    | 'config'
    | 'iniciar'
    | 'iniciar_rapido'
    | 'actualizar'
    | 'retomar'
    | 'confirmar_correo'
    | 'enviar'
    | 'estado',
  payload: Record<string, unknown> = {},
) => invokeFn('registro-conductor', { accion: action, ...payload });

/** Edge Function `wompi-firma`: recibe `{ reference, tracking_code? }` y devuelve `{ ok, url }`. */
export const wompiFirmar = (reference: string, trackingCode?: string) =>
  invokeFn<{ ok: boolean; url: string }>('wompi-firma', {
    reference,
    ...(trackingCode ? { tracking_code: trackingCode } : {}),
  });

function extractWompiRef(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (raw && typeof raw === 'object' && 'reference' in raw) {
    const ref = (raw as { reference?: unknown }).reference;
    return typeof ref === 'string' && ref.trim() ? ref.trim() : null;
  }
  return null;
}

/** Abono de un puesto a Cali (`DXV-...`) -> checkout firmado de Wompi. */
export async function iniciarPagoCaliWompi(codigo: string, telefono: string) {
  const created = await caliWompiCrearPago(codigo, normTel(telefono));
  const ref = extractWompiRef(created.data);
  if (created.error || !ref)
    return { data: null as { ok: boolean; url: string } | null, error: created.error };
  return wompiFirmar(ref);
}

/** Recarga de billetera de cliente (`DXC-...`) -> checkout firmado de Wompi. */
export async function iniciarRecargaClienteWompi(phone: string, nombre: string, monto: number) {
  const created = await clienteWompiCrearRecarga(normTel(phone), nombre, monto);
  const ref = extractWompiRef(created.data);
  if (created.error || !ref)
    return { data: null as { ok: boolean; url: string } | null, error: created.error };
  return wompiFirmar(ref);
}

/** Pago directo de un pedido urbano (`DXS-...`) -> checkout firmado de Wompi. */
export async function iniciarPagoServicioWompi(
  phone: string,
  requestId: string,
  monto: number,
  trackingCode?: string,
) {
  const created = await clienteWompiCrearPagoServicio(normTel(phone), requestId, monto);
  const ref = extractWompiRef(created.data);
  if (created.error || !ref)
    return { data: null as { ok: boolean; url: string } | null, error: created.error };
  return wompiFirmar(ref, trackingCode);
}

/** Recarga de billetera de conductor (`DX-...`) -> checkout Wompi. */
export async function iniciarRecargaConductorWompi(courierId: string, monto: number) {
  const created = await wompiCrearRecarga(courierId, monto);
  const ref = extractWompiRef(created.data);
  if (created.error || !ref)
    return { data: null as { ok: boolean; url: string } | null, error: created.error };
  return wompiFirmar(ref);
}

export const obtenerWompiMerchant = () =>
  apiGatewayFetch<{
    ok: boolean;
    id: number | null;
    name: string;
    active: boolean;
    accepted_payment_methods: string[];
    acceptance_token: string | null;
    acceptance_permalink: string | null;
  }>('/api/wompi/merchant');

// ───────────── Correos por rol (panel) ─────────────
export interface RolCorreos {
  rol: string;
  nombre: string;
  pasos: Array<{ paso: string; asunto: string; previa: string; portada: string }>;
}
export const correosLista = () => apiGatewayFetch<RolCorreos[]>('/api/correos/lista');
export const correoPrueba = (rol: string, paso: string) =>
  apiGatewayFetch<{ ok: boolean }>('/api/correos/prueba', {
    method: 'POST',
    body: JSON.stringify({ rol, paso }),
  });
export const verCorreo = (rol: string, paso: string) =>
  `${API_BASE_URL}/api/correos/ver/${rol}/${paso}`;

export const wompiReconciliarTransaccion = (reference: string) =>
  apiGatewayFetch<{ ok: boolean; estado?: string }>(
    `/api/wompi/transaccion/${encodeURIComponent(reference)}`,
  );

// ───────────── Google Auth (Supabase Self-Hosted Easypanel + Google One-Tap) ─────────────

export async function signInWithGoogleOAuth(redirectTo?: string) {
  const sb = getSupabaseClient();
  const target = redirectTo ?? (typeof window !== 'undefined' ? window.location.origin : undefined);
  return sb.auth.signInWithOAuth({
    provider: 'google',
    options: target ? { redirectTo: target } : undefined,
  });
}

/** ¿El servidor ya tiene Google encendido? Evita mostrar un botón que falla. */
export async function googleHabilitado(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    const j = (await res.json()) as { external?: { google?: boolean } };
    return j.external?.google === true;
  } catch {
    return false;
  }
}

/** Al volver de Google: cambia esa sesión por la de personal, si el correo pertenece al equipo. */
export async function sesionPersonalGoogle(
  roles: readonly string[],
): Promise<{ sesion: DomixSession | null; motivo: string | null }> {
  const sb = getSupabaseClient();
  const { data } = await sb.auth.getSession();
  if (!data.session) return { sesion: null, motivo: null };
  const r = await vincularGoogleSesion();
  const d = r.data as {
    linked?: boolean;
    token?: string;
    profile_id?: string;
    role?: UserRole;
    nombre?: string;
  } | null;
  // La sesión de Google solo sirve para este cambio: no se deja abierta.
  await sb.auth.signOut({ scope: 'local' });
  if (r.error) return { sesion: null, motivo: 'No pudimos entrar con Google. Usa tu clave.' };
  if (!d?.linked || !d.token || !d.role || !roles.includes(d.role)) {
    return { sesion: null, motivo: 'Ese correo de Google no tiene acceso aquí. Usa tu clave.' };
  }
  return {
    sesion: { token: d.token, role: d.role, profileId: d.profile_id, firstName: d.nombre },
    motivo: null,
  };
}

export async function exchangeGoogleIdToken(idToken: string, phone?: string) {
  const res = await apiGatewayFetch<{
    ok: boolean;
    linked: boolean;
    token?: string;
    profile_id?: string;
    role?: DomixSession['role'];
    nombre?: string;
    email?: string;
  }>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ id_token: idToken, ...(phone ? { phone: normTel(phone) } : {}) }),
  });
  if (res.data?.linked && res.data.token) {
    setSession({
      token: res.data.token,
      profileId: res.data.profile_id,
      role: res.data.role,
      firstName: res.data.nombre,
    });
  }
  return res;
}

export const cotizarMandadoViaApi = (distanceKm: number, waitMinutes: number) =>
  apiGatewayFetch('/api/mandado/cotizar', {
    method: 'POST',
    body: JSON.stringify({ distanceKm, waitMinutes }),
  });
