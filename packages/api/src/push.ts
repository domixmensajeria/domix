import { apiGatewayFetch } from './functions';

/** Suscribe este dispositivo a los avisos de las referencias dadas (códigos de pedido o sesión de conductor). */
export async function suscribirPush(referencias: string[], token?: string): Promise<boolean> {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
    if (Notification.permission !== 'granted') return false;
    // La primera vez el servicio todavía se está instalando: hay que esperarlo o el registro falla.
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((ok) => setTimeout(() => ok(null), 15000)),
    ]);
    if (!reg) return false;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { data } = await apiGatewayFetch<{ clave: string | null }>('/api/push/clave');
      if (!data?.clave) return false;
      const b = data.clave.replace(/-/g, '+').replace(/_/g, '/');
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)),
      });
    }
    const { data } = await apiGatewayFetch<{ ok: boolean }>('/api/push/suscribir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), referencias, token }),
    });
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

/** Al cerrar sesión, el dispositivo deja de recibir avisos. */
export async function cancelarPush(): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration();
  await (await reg?.pushManager.getSubscription())?.unsubscribe();
}
