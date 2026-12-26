import { suscribirPush } from '@domix/api/push';
import { escucharVivo } from '@domix/api/vivo';
import { getSupabaseClient } from '@domix/api/client';
import { porcentajesConductor } from '@domix/api/rpcs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sonar } from '@domix/ui';
import { useCourierSession } from './CourierSessionProvider';

export interface Job {
  id: string;
  tracking_code: string;
  service_type: string;
  status: 'requested' | 'assigned' | 'picked_up' | 'in_progress' | 'delivered' | 'cancelled';
  turbo: boolean | null;
  price: number;
  description: string | null;
  /** Quién recibe, paradas y señas de la casa. */
  instrucciones_detalladas: string | null;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number | null;
  pickup_lon: number | null;
  dropoff_lat: number | null;
  dropoff_lon: number | null;
  distance_km: number | null;
  eta_minutes: number | null;
  contact_name: string | null;
  contact_phone: string | null;
  payment_method: string | null;
  courier_id: string | null;
  price_breakdown?: {
    paradas?: Array<Posicion & { label: string }>;
    compra_estimada?: number;
  } | null;
}

/** Paradas que el cliente agregó entre la recogida y la entrega. */
export const paradasDe = (j: Pick<Job, 'price_breakdown'> | null | undefined) =>
  (j?.price_breakdown?.paradas ?? []).filter((p) => p?.lat != null && p?.lon != null);

export const NOMBRE_SERVICIO: Record<string, string> = {
  domicilio: 'Domicilio',
  mensajeria: 'Mensajería',
  mandado: 'Mandado',
  encomienda: 'Encomienda',
};

export interface Posicion {
  lat: number;
  lon: number;
}

const COLUMNAS =
  'id,tracking_code,service_type,status,turbo,price,description,instrucciones_detalladas,pickup_address,dropoff_address,pickup_lat,pickup_lon,dropoff_lat,dropoff_lon,distance_km,eta_minutes,contact_name,contact_phone,payment_method,courier_id,price_breakdown';

/** Antes de aceptar no se piden los datos de contacto: solo los ve quien toma el servicio. */
const COLUMNAS_OFERTA = COLUMNAS.replace('instrucciones_detalladas,', '').replace(
  'contact_name,contact_phone,',
  '',
);

export function haversineKm(a: Posicion, b: Posicion): number {
  const r = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const km1 = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });

/** Parte de la tarifa que se queda el conductor (porcentaje configurado por servicio, 60 % si no hay dato). */
export function aTuFavor(job: Pick<Job, 'price' | 'service_type'>, pct: Record<string, number>) {
  const p = pct[job.service_type] ?? pct['*'] ?? 60;
  return Math.round((Number(job.price) * p) / 100);
}

export function usePorcentajes(): Record<string, number> {
  const [pct, setPct] = useState<Record<string, number>>({});
  useEffect(() => {
    let vivo = true;
    void porcentajesConductor().then(({ data }) => {
      if (vivo && data && typeof data === 'object') setPct(data as Record<string, number>);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return pct;
}

/** GPS del conductor. Publica la última posición en su perfil (cada ~15 s) para que el cliente lo vea en el mapa. */
export function usePosicion(activo: boolean): Posicion | null {
  const [pos, setPos] = useState<Posicion | null>(null);
  const { session } = useCourierSession();
  const profileId = session?.profileId;
  const ultimoEnvio = useRef(0);

  useEffect(() => {
    if (!activo || typeof navigator === 'undefined' || !navigator.geolocation) return;
    let ultima: Posicion | null = null;
    const publicar = () => {
      if (!profileId || !ultima || Date.now() - ultimoEnvio.current < 4500) return;
      ultimoEnvio.current = Date.now();
      void getSupabaseClient()
        .from('courier_profiles')
        .update({
          last_lat: ultima.lat,
          last_lon: ultima.lon,
          last_seen_at: new Date().toISOString(),
        })
        .eq('id', profileId)
        .then(() => undefined);
    };
    const id = navigator.geolocation.watchPosition(
      (p) => {
        // Una lectura muy imprecisa movería la moto de cuadra: sirve solo si no hay otra.
        if (ultima && p.coords.accuracy > 90) return;
        ultima = { lat: p.coords.latitude, lon: p.coords.longitude };
        setPos(ultima);
        publicar();
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 },
    );
    // Quieto en un semáforo el GPS no avisa: se confirma cada tanto que sigue ahí.
    const latido = window.setInterval(() => {
      if (document.visibilityState === 'visible') publicar();
    }, 25000);
    return () => {
      navigator.geolocation.clearWatch(id);
      window.clearInterval(latido);
    };
  }, [activo, profileId]);

  return pos;
}

/** Durante un servicio la pantalla no se apaga: si se bloquea, el cliente deja de ver el recorrido. */
export function usePantallaDespierta(activo: boolean) {
  useEffect(() => {
    if (!activo || !('wakeLock' in navigator)) return;
    let candado: WakeLockSentinel | null = null;
    let vivo = true;
    const pedir = () => {
      if (document.visibilityState !== 'visible') return;
      void navigator.wakeLock
        .request('screen')
        .then((c) => {
          if (vivo) candado = c;
          else void c.release();
        })
        .catch(() => undefined);
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      vivo = false;
      document.removeEventListener('visibilitychange', pedir);
      void candado?.release().catch(() => undefined);
    };
  }, [activo]);
}

/** Aviso del sistema cuando entra un servicio nuevo (con la app abierta o en segundo plano). */
function avisarOfertas(ofertas: Job[], vistas: { current: Set<string> | null }) {
  const antes = vistas.current;
  vistas.current = new Set(ofertas.map((o) => o.id));
  const nueva = antes && ofertas.find((o) => !antes.has(o.id));
  if (nueva) sonar('oferta');
  if (!nueva || !('Notification' in window) || Notification.permission !== 'granted') return;
  const opciones = { body: `${nueva.pickup_address} → ${nueva.dropoff_address}`, tag: nueva.id };
  void navigator.serviceWorker?.getRegistration().then((reg) => {
    if (reg) void reg.showNotification('Nuevo servicio disponible', opciones);
    else new Notification('Nuevo servicio disponible', opciones);
  });
}

export interface EstadoTrabajos {
  /** null = todavía cargando */
  ofertas: Job[] | null;
  activo: Job | null;
  error: boolean;
}

/** Ofertas abiertas (RLS ya filtra por tipo de servicio) y servicio en curso; refresca cada 8 s. */
export function useTrabajos(buscarOfertas: boolean): EstadoTrabajos & { refrescar: () => void } {
  const { session } = useCourierSession();
  const profileId = session?.profileId;
  const [estado, setEstado] = useState<EstadoTrabajos>({
    ofertas: null,
    activo: null,
    error: false,
  });

  const vistas = useRef<Set<string> | null>(null);

  // Con permiso dado, este celular queda registrado cada vez que abre la app.
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') void suscribirPush([], session?.token);
  }, [session?.token]);

  const cargar = useCallback(async () => {
    if (!profileId) return;
    const sb = getSupabaseClient();
    const enCurso = await sb
      .from('service_requests')
      .select(COLUMNAS)
      .eq('courier_id', profileId)
      .in('status', ['assigned', 'picked_up', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1);
    let ofertas: Job[] = [];
    let error = Boolean(enCurso.error);
    if (buscarOfertas) {
      const o = await sb
        .from('service_requests')
        .select(COLUMNAS_OFERTA)
        .eq('status', 'requested')
        .is('courier_id', null)
        .order('created_at', { ascending: true })
        .limit(20);
      error = error || Boolean(o.error);
      ofertas = ((o.data ?? []) as unknown as Job[]).map((j) => ({ ...j, price: Number(j.price) }));
    }
    const activo = ((enCurso.data ?? [])[0] as Job | undefined) ?? null;
    if (buscarOfertas && !error) avisarOfertas(ofertas, vistas);
    setEstado({
      ofertas,
      activo: activo ? { ...activo, price: Number(activo.price) } : null,
      error,
    });
  }, [profileId, buscarOfertas]);

  useEffect(() => {
    const inicio = window.setTimeout(() => void cargar(), 0);
    const t = window.setInterval(() => void cargar(), 6000);
    const callar = profileId
      ? escucharVivo(['conductores:reparto', `conductor:${profileId}`], () => void cargar())
      : undefined;
    return () => {
      window.clearTimeout(inicio);
      window.clearInterval(t);
      callar?.();
    };
  }, [cargar, profileId]);

  return { ...estado, refrescar: () => void cargar() };
}

/** Toma la oferta. Devuelve false si otro conductor se adelantó o si no tienes permiso. */
export async function aceptarOferta(id: string, profileId: string): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from('service_requests')
    .update({ courier_id: profileId, status: 'assigned', assigned_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'requested')
    .is('courier_id', null)
    .select('id');
  return !error && Array.isArray(data) && data.length === 1;
}

export async function marcarRecogido(id: string, profileId: string): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from('service_requests')
    .update({ status: 'picked_up', picked_up_at: new Date().toISOString() })
    .eq('id', id)
    .eq('courier_id', profileId)
    .select('id');
  return !error && Array.isArray(data) && data.length === 1;
}

const KEY_OFERTAS_RECHAZADAS = 'domix_ofertas_rechazadas';
export function rechazadas(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY_OFERTAS_RECHAZADAS) ?? '[]') as string[];
  } catch {
    return [];
  }
}
export function rechazar(id: string) {
  sessionStorage.setItem(KEY_OFERTAS_RECHAZADAS, JSON.stringify([...rechazadas(), id]));
}

/** Conexión del conductor (se recuerda en el dispositivo). */
export function useEnLinea(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(() => localStorage.getItem('domix_rep_en_linea') === '1');
  return [
    on,
    (v: boolean) => {
      localStorage.setItem('domix_rep_en_linea', v ? '1' : '0');
      setOn(v);
    },
  ];
}

/** El mismo objeto mientras la coordenada no cambie: el mapa no se redibuja con cada consulta. */
export function usePunto(lat?: number | null, lon?: number | null): Posicion | null {
  return useMemo(() => (lat != null && lon != null ? { lat, lon } : null), [lat, lon]);
}
