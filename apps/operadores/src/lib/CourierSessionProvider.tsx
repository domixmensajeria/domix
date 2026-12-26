import { cancelarPush } from '@domix/api/push';
import { getSupabaseClient, isSupabaseConfigured } from '@domix/api/client';
import { iniciarRecargaConductorWompi, sesionPersonalGoogle } from '@domix/api/functions';
import {
  confirmDelivery,
  courierBonosNoLeidos,
  courierMarcarBonosLeidos,
  iniciarSesion,
  validarSesion,
  wompiEstado,
} from '@domix/api/rpcs';
import { getSession, setSession, type DomixSession } from '@domix/api/storage';
import { wompiFlow } from '@domix/core';
import { Arranque } from '@domix/ui';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

export type CourierVehicleRole = 'placa_blanca' | 'repartidor';

export interface CourierSessionContextValue {
  session: DomixSession | null;
  vehicleRole: CourierVehicleRole;
  bonosNoLeidos: Array<{ id: string; monto: number; motivo: string }>;
  wompiStatus: string | null;
  markBonusesRead: () => Promise<void>;
  startTopupWompi: (monto: number) => Promise<string | null>;
  verifyDeliveryPin: (requestId: string, pin: string) => Promise<boolean>;
  /** Devuelve null si entró, o el motivo del rechazo. */
  login: (usuario: string, clave: string) => Promise<string | null>;
  /** Ya se sabe si trabaja en moto o en carro. */
  vehiculoListo: boolean;
  avisoGoogle: string | null;
  logout: () => void;
}

// Entrada directa SOLO con `vite` en este computador; en la versión publicada no existe.
// No es una sesión real: la base de datos sigue sin entregar información protegida.
const DIRECTO: DomixSession | null =
  import.meta.env.MODE === 'development'
    ? { token: 'local', role: 'courier', firstName: 'Local' }
    : null;

const VEHICULO = 'domix_vehiculo';
const vehiculoGuardado = () => localStorage.getItem(VEHICULO) as CourierVehicleRole | null;

const CourierSessionContext = createContext<CourierSessionContextValue | null>(null);

export function CourierSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<DomixSession | null>(() => getSession() ?? DIRECTO);
  const [vehicleRole, setVehicleRole] = useState<CourierVehicleRole>(
    () => vehiculoGuardado() ?? 'repartidor',
  );
  // Sin saber si es moto o carro no se pinta ninguna de las dos: así no cambia de golpe.
  const [vehiculoListo, setVehiculoListo] = useState(() => vehiculoGuardado() !== null);
  const [bonosNoLeidos, setBonos] = useState<Array<{ id: string; monto: number; motivo: string }>>(
    [],
  );
  const [wompiStatus, setWompiStatus] = useState<string | null>(null);
  const [avisoGoogle, setAvisoGoogle] = useState<string | null>(null);
  // Vuelta de Google: solo entra si el correo es de un repartidor o conductor registrado.
  useEffect(() => {
    if (session?.token || !isSupabaseConfigured()) return;
    let activo = true;
    void sesionPersonalGoogle(['courier', 'admin']).then((r) => {
      if (!activo) return;
      if (r.sesion) {
        setSession(r.sesion);
        setSessionState(r.sesion);
      } else setAvisoGoogle(r.motivo);
    });
    return () => {
      activo = false;
    };
  }, [session?.token]);

  useEffect(() => {
    if (!session?.token || session === DIRECTO || !isSupabaseConfigured()) return;
    if (session.role === 'empresa') return;
    let active = true;
    const tope = window.setTimeout(() => setVehiculoListo(true), 5000);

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
      const rol: CourierVehicleRole = vType === 'placa_blanca' ? 'placa_blanca' : 'repartidor';
      localStorage.setItem(VEHICULO, rol);
      setVehicleRole(rol);
      setVehiculoListo(true);

      if (courierId) {
        const bonos = await courierBonosNoLeidos(courierId);
        if (active && Array.isArray(bonos.data)) {
          setBonos(bonos.data as Array<{ id: string; monto: number; motivo: string }>);
        }
      }
    })();

    return () => {
      active = false;
      window.clearTimeout(tope);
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
    localStorage.removeItem(VEHICULO);
    setVehiculoListo(false);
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
    if (fila.rol !== 'courier' && fila.rol !== 'admin' && fila.rol !== 'empresa')
      return 'sin_permiso';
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
        vehiculoListo,
        bonosNoLeidos,
        wompiStatus,
        markBonusesRead,
        startTopupWompi,
        verifyDeliveryPin,
        login,
        avisoGoogle,
        logout,
      }}
    >
      {children}
    </CourierSessionContext.Provider>
  );
}

/** Redirige automáticamente a `placa_blanca` hacia `/cali` si está autenticado y entra a `/home`. */
export function PlacaBlancaGate({ children }: { children: ReactNode }) {
  const { session, vehicleRole, vehiculoListo } = useCourierSession();
  const { pathname } = useLocation();
  const publica = pathname === '/' || pathname.startsWith('/registro');
  if (session?.role === 'empresa' && !/^\/(empresa|soporte|chat)/.test(pathname))
    return <Navigate to="/empresa" replace />;
  if (session?.token && session.role !== 'empresa' && pathname.startsWith('/empresa'))
    return <Navigate to="/home" replace />;
  if (session?.role === 'empresa') return <>{children}</>;
  if (session?.token && pathname === '/')
    return <Navigate to={vehicleRole === 'placa_blanca' ? '/cali' : '/home'} replace />;
  // Sin sesión solo se ven el acceso y el registro.
  if (!session?.token && !publica) {
    return <Navigate to="/" replace />;
  }
  if (session?.token && session !== DIRECTO && !vehiculoListo && isSupabaseConfigured())
    return <Arranque />;
  if (session?.token && vehicleRole === 'placa_blanca' && pathname === '/home') {
    return <Navigate to="/cali" replace />;
  }
  return <>{children}</>;
}

export function useCourierSession() {
  const ctx = useContext(CourierSessionContext);
  if (!ctx) throw new Error('useCourierSession debe usarse dentro de CourierSessionProvider');
  return ctx;
}
