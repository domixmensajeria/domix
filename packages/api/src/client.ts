import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSession } from './storage';

type EnvMeta = { env?: Record<string, string | undefined> };

export const SUPABASE_URL =
  (import.meta as unknown as EnvMeta).env?.VITE_SUPABASE_URL ||
  'https://pwgofasontumxgzahuph.supabase.co';
export const SUPABASE_ANON_KEY =
  (import.meta as unknown as EnvMeta).env?.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * Wrapper de `fetch` que inyecta la cabecera `x-domix-token` en cada petición a Supabase
 * para que `public.domix_uid()` y `public.domix_rol()` validen RLS y sesiones.
 */
export const fetchConSesion: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers);
  const sesion = getSession();
  if (sesion?.token && !headers.has('x-domix-token')) {
    headers.set('x-domix-token', sesion.token);
  }
  return fetch(input, { ...init, headers });
};

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    // Fallback placeholder key only when VITE_SUPABASE_ANON_KEY is absent (e.g. offline UI preview)
    const configured = isSupabaseConfigured() && typeof window !== 'undefined';
    const key = SUPABASE_ANON_KEY || 'domix-unconfigured-anon-key';
    client = createClient(SUPABASE_URL, key, {
      auth: {
        persistSession: configured,
        autoRefreshToken: configured,
        detectSessionInUrl: configured,
      },
      global: {
        fetch: fetchConSesion,
      },
    });
  }
  return client;
}

export async function callRpc<TData = unknown>(
  fn: string,
  params?: Record<string, unknown>,
): Promise<{ data: TData | null; error: Error | null }> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc(fn, params);
  if (error) return { data: null, error: new Error(error.message) };
  return { data: data as TData, error: null };
}
