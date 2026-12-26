import { getSupabaseClient, isSupabaseConfigured } from './client';

/**
 * Llama a `alCambiar` cuando el servidor dice que algo cambió en esas referencias (código de pedido,
 * `conductor:<id>`, `conductores:reparto`, `cali`, `panel`…), cuando llega un aviso, al volver a la app y
 * al recuperar internet. Devuelve cómo dejar de escuchar.
 */
export function escucharVivo(referencias: string[], alCambiar: () => void): () => void {
  let t = 0;
  const pronto = () => {
    window.clearTimeout(t);
    t = window.setTimeout(alCambiar, 120);
  };
  const alMostrar = () => {
    if (document.visibilityState === 'visible') pronto();
  };
  const alAvisar = (e: MessageEvent) => {
    if ((e.data as { tipo?: string } | null)?.tipo === 'domix-aviso') pronto();
  };
  document.addEventListener('visibilitychange', alMostrar);
  window.addEventListener('online', pronto);
  navigator.serviceWorker?.addEventListener('message', alAvisar);
  const sb = isSupabaseConfigured() ? getSupabaseClient() : null;
  const canales = [...new Set(referencias)].map((r) =>
    sb?.channel(`vivo:${r}`).on('broadcast', { event: 'cambio' }, pronto).subscribe(),
  );
  return () => {
    window.clearTimeout(t);
    document.removeEventListener('visibilitychange', alMostrar);
    window.removeEventListener('online', pronto);
    navigator.serviceWorker?.removeEventListener('message', alAvisar);
    for (const c of canales) if (c) void sb?.removeChannel(c);
  };
}
