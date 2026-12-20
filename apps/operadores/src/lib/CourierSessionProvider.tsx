import { cancelarPush } from '@domix/api/push';
import { getSupabaseClient, isSupabaseConfigured } from '@domix/api/client';
import { iniciarRecargaConductorWompi } from '@domix/api/functions';
import {
  confirmDelivery,
  courierBonosNoLeidos,
  courierMarcarBonosLeidos,
  taxiPilotoConfig,
  iniciarSesion,
  validarSesion,
  wompiEstado,
} from '@domix/api/rpcs';
import { getSession, setSession, type DomixSession } from '@domix/api/storage';
import { wompiFlow } from '@domix/core';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

export type CourierVehicleRole = 'taxi' | 'placa_blanca' | 'repartidor';

export interface CourierSessionContextValue {
  session: DomixSession | null;
  vehicleRole: CourierVehicleRole;
  bonosNoLeidos: Array<{ id: string; monto: number; motivo: string }>;
  pilotoConfig: { activo: boolean; monto: number; viajes: number } | null;
  wompiStatus: string | null;
  markBonusesRead: () => Promise<void>;
  startTopupWompi: (monto: number) => Promise<string | null>;
  verifyDeliveryPin: (requestId: string, pin: string) => Promise<boolean>;
  /** Devuelve null si entró, o el motivo del rechazo. */
  login: (usuario: string, clave: string) => Promise<string | null>;
  logout: () => void;
}

// Entrada directa SOLO con `vite` en este computador; en la versión publicada no existe.
// No es una sesión real: la base de datos sigue sin entregar información protegida.
const DIRECTO: DomixSession | null =
  import.meta.env.MODE === 'development'
    ? { token: 'local', role: 'courier', firstName: 'Local' }
    : null;

const CourierSessionContext = createContext<CourierSessionContextValue | null>(null);

export function CourierSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<DomixSession | null>(() => getSession() ?? DIRECTO);
  const [vehicleRole, setVehicleRole] = useState<CourierVehicleRole>('repartidor');
  const [bonosNoLeidos, setBonos] = useState<Array<{ id: string; monto: number; motivo: string }>>(
    [],
  );
  const [pilotoConfig, setPilotoConfig] = useState<{
    activo: boolean;
    monto: number;
    viajes: number;
  } | null>(null);
  const [wompiStatus, setWompiStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.token || session === DIRECTO || !isSupabaseConfigured()) return;
    let active = true;

    (async () => {
      const { data } = await validarSesion(session.token);
      if (!active || !data || typeof data !== 'object') return;
      const d = (Array.isArray(data) ? data[0] : data) as
        { ok?: boolean; vehicle_type?: string; profile_id?: string } | undefined;
      if (!d) return;
      if (d.ok === false) {
        setSession(null);
        setSessionState(null);
        return;
      }

      const courierId = d.profile_id ?? session.profileId;
      let vType = d.vehicle_type;
      if (!vType && courierId) {
        const veh = await getSupabaseClient()
          .from('vehicles')
          .select('vehicle_type')
          .eq('courier_id', courierId)
          .eq('is_active', true)
          .maybeSingle();
        vType = (veh.data as { vehicle_type?: string } | null)?.vehicle_type;
      }
      if (!active) return;
      if (vType === 'placa_blanca') setVehicleRole('placa_blanca');
      else if (vType === 'taxi') setVehicleRole('taxi');
      else setVehicleRole('repartidor');

      if (courierId) {
        const bonos = await courierBonosNoLeidos(courierId);
        if (active && Array.isArray(bonos.data)) {
          setBonos(bonos.data as Array<{ id: string; monto: number; motivo: string }>);
        }
      }
      const piloto = await taxiPilotoConfig();
      if (active && piloto.data && typeof piloto.data === 'object') {
        const p = piloto.data as { activo?: boolean | string; monto?: number; viajes?: number };
        setPilotoConfig({
          activo: p.activo === true || p.activo === 'on',
          monto: Number(p.monto ?? 20000),
          viajes: Number(p.viajes ?? 150),
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [session]);

  // Handle Wompi return `?recarga=DX-...` on /ganancias
  useEffect(() => {
    if (typeof window === 'undefined' || !isSupabaseConfigured()) return;
    const ref = new URLSearchParams(window.location.search).get('recarga');
    if (!ref || wompiFlow(ref) !== 'conductor') return;
    let cancelled = false;
    let tries = 0;
    const poll = async () => {
      tries++;
      const { data } = await wompiEstado(ref);
      const estado = (data as { estado?: string } | null)?.estado ?? null;
      if (cancelled) return;
      if (estado) setWompiStatus(estado);
      if (estado === 'aprobada' || estado === 'rechazada' || tries >= 10) return;
      setTimeout(poll, 2500);
    };
    void poll();
    return () => {
      cancelled = true;
    };
  }, []);

  const profileId = session?.profileId;

  const markBonusesRead = useCallback(async () => {
    if (!profileId || !isSupabaseConfigured()) return;
    await courierMarcarBonosLeidos(profileId);
    setBonos([]);
  }, [profileId]);

  const startTopupWompi = useCallback(
    async (monto: number) => {
      if (!profileId) return null;
      const { data } = await iniciarRecargaConductorWompi(profileId, monto);
      return (data as { url?: string } | null)?.url ?? null;
    },
    [profileId],
  );

  const verifyDeliveryPin = useCallback(async (requestId: string, pin: string) => {
    const { error } = await confirmDelivery(requestId, pin);
    return !error;
  }, []);

  const logout = useCallback(() => {
    void cancelarPush();
    setSession(null);
    setSessionState(null);
  }, []);

  const login = useCallback(async (usuario: string, clave: string) => {
    const { data, error } = await iniciarSesion(usuario.trim(), clave);
    const fila = (Array.isArray(data) ? data[0] : data) as
      | {
          ok?: boolean;
          motivo?: string;
          token?: string;
          profile_id?: string;
          nombre?: string;
          rol?: string;
        }
      | undefined;
    if (error || !fila?.ok || !fila.token) return fila?.motivo ?? 'error_red';
    if (fila.rol !== 'courier' && fila.rol !== 'admin') return 'sin_permiso';
    const nueva: DomixSession = {
      token: fila.token,
      role: fila.rol,
      ...(fila.profile_id ? { profileId: fila.profile_id } : {}),
      ...(fila.nombre ? { firstName: fila.nombre } : {}),
    };
    setSession(nueva);
    setSessionState(nueva);
    return null;
  }, []);

  return (
    <CourierSessionContext.Provider
      value={{
        session,
        vehicleRole,
        bonosNoLeidos,
        pilotoConfig,
        wompiStatus,
        markBonusesRead,
        startTopupWompi,
        verifyDeliveryPin,
        login,
        logout,
      }}
    >
      {children}
    </CourierSessionContext.Provider>
  );
}

/** Redirige automáticamente a `placa_blanca` hacia `/cali` si está autenticado y entra a `/home`. */
export function PlacaBlancaGate({ children }: { children: ReactNode }) {
  const { session, vehicleRole } = useCourierSession();
  const { pathname } = useLocation();
  if (session?.token && pathname === '/') return <Navigate to="/home" replace />;
  // Sin sesión solo se ven el acceso y el registro.
  if (!session?.token && pathname !== '/' && pathname !== '/registro') {
    return <Navigate to="/" replace />;
  }
  if (session?.token && vehicleRole === 'placa_blanca' && pathname.startsWith('/home')) {
    return <Navigate to="/cali" replace />;
  }
  return <>{children}</>;
}

export function useCourierSession() {
  const ctx = useContext(CourierSessionContext);
  if (!ctx) throw new Error('useCourierSession debe usarse dentro de CourierSessionProvider');
  return ctx;
}
