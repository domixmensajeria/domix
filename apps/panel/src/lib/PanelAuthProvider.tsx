import { isSupabaseConfigured } from '@domix/api/client';
import { validarSesion } from '@domix/api/rpcs';
import { getSession, setSession, type DomixSession, type PanelRole } from '@domix/api/storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

/** Rutas financieras/tarifarias prohibidas al rol `coordinador` (y `despachador`), espejo de RLS migración 52. */
export const COORDINATOR_BLOCKED_ROUTES = new Set([
  '/pagos',
  '/despacho',
  '/turbo',
  '/equipo',
  '/sedes',
  '/api-docs',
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
}

const PanelAuthContext = createContext<PanelAuthContextValue | null>(null);

export function PanelAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<DomixSession | null>(() => getSession());
  const role: PanelRole =
    session?.role === 'coordinador' || session?.role === 'despachador' ? session.role : 'admin';

  useEffect(() => {
    if (!session?.token || !isSupabaseConfigured()) return;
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
  }, [session?.token]);

  const logout = useCallback(() => {
    setSession(null);
    setSessionState(null);
  }, []);

  return (
    <PanelAuthContext.Provider value={{ session, role, isAdmin: role === 'admin', logout }}>
      {children}
    </PanelAuthContext.Provider>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const ctx = useContext(PanelAuthContext);
  const { pathname } = useLocation();
  if (ctx?.session?.token && !canAccessPanelRoute(ctx.role, pathname)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function usePanelAuth() {
  const ctx = useContext(PanelAuthContext);
  if (!ctx) throw new Error('usePanelAuth debe usarse dentro de PanelAuthProvider');
  return ctx;
}
