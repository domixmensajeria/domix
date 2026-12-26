import { escucharVivo } from '@domix/api/vivo';
import { isSupabaseConfigured } from '@domix/api/client';
import { sesionPersonalGoogle } from '@domix/api/functions';
import { iniciarSesion, validarSesion } from '@domix/api/rpcs';
import { getSession, setSession, type DomixSession, type PanelRole } from '@domix/api/storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { PanelLogin } from './PanelLogin';
import { hidratarPanel } from './panelStore';

/** Rutas financieras/tarifarias prohibidas al rol `coordinador` (y `despachador`), espejo de RLS migración 52. */
export const COORDINATOR_BLOCKED_ROUTES = new Set([
  '/pagos',
  '/despacho',
  '/turbo',
  '/equipo',
  '/sedes',
  '/api-docs',
  '/datos',
]);

export function canAccessPanelRoute(role: PanelRole | undefined, pathname: string): boolean {
  if (!role || role === 'admin') return true;
  return !COORDINATOR_BLOCKED_ROUTES.has(pathname);
}

export interface PanelAuthContextValue {
  session: DomixSession | null;
  role: PanelRole;
  isAdmin: boolean;
  logout: () => void;
  /** Devuelve null si entró, o el motivo del rechazo. */
  login: (usuario: string, clave: string) => Promise<string | null>;
  /** Aviso cuando el correo de Google no pertenece al equipo. */
  avisoGoogle: string | null;
}

// Entrada directa SOLO con `vite` en este computador; en la versión publicada no existe.
// No es una sesión real: la base de datos sigue sin entregar información protegida.
const DIRECTO: DomixSession | null =
  import.meta.env.MODE === 'development'
    ? { token: 'local', role: 'admin', firstName: 'Local' }
    : null;

const PanelAuthContext = createContext<PanelAuthContextValue | null>(null);

export function PanelAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<DomixSession | null>(() => getSession() ?? DIRECTO);
  const [avisoGoogle, setAvisoGoogle] = useState<string | null>(null);
  // Vuelta de Google: solo entra si el correo es de alguien del equipo.
  useEffect(() => {
    if (session?.token || !isSupabaseConfigured()) return;
    let activo = true;
    void sesionPersonalGoogle(['admin', 'coordinador', 'despachador']).then((r) => {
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
  const role: PanelRole =
    session?.role === 'admin' || session?.role === 'coordinador' || session?.role === 'despachador'
      ? session.role
      : 'despachador'; // sin sesión válida, el mínimo privilegio

  useEffect(() => {
    if (!session?.token || session === DIRECTO || !isSupabaseConfigured()) return;
    let active = true;
    (async () => {
      const { data } = await validarSesion(session.token);
      if (!active) return;
      if (!data || typeof data !== 'object') {
        setSession(null);
        setSessionState(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [session]);

  // Con sesión, el panel se alimenta de datos reales y se refresca cada 15 s, y al instante si algo cambia.
  useEffect(() => {
    if (!session?.token || session === DIRECTO || !isSupabaseConfigured()) return;
    void hidratarPanel().catch(() => undefined);
    const t = window.setInterval(() => void hidratarPanel().catch(() => undefined), 15000);
    const callar = escucharVivo(['panel'], () => void hidratarPanel().catch(() => undefined));
    return () => {
      window.clearInterval(t);
      callar();
    };
  }, [session]);

  const logout = useCallback(() => {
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
    if (fila.rol !== 'admin' && fila.rol !== 'coordinador' && fila.rol !== 'despachador') {
      return 'sin_permiso_panel';
    }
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
    <PanelAuthContext.Provider
      value={{ session, role, isAdmin: role === 'admin', logout, login, avisoGoogle }}
    >
      {children}
    </PanelAuthContext.Provider>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const ctx = useContext(PanelAuthContext);
  const { pathname } = useLocation();
  // Sin sesión de personal no se muestra nada del panel.
  if (!ctx?.session?.token) return <PanelLogin />;
  if (!canAccessPanelRoute(ctx.role, pathname)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function usePanelAuth() {
  const ctx = useContext(PanelAuthContext);
  if (!ctx) throw new Error('usePanelAuth debe usarse dentro de PanelAuthProvider');
  return ctx;
}
