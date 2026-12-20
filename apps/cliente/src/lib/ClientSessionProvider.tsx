import { getSupabaseClient, isSupabaseConfigured } from '@domix/api/client';
import {
  exchangeGoogleIdToken,
  iniciarPagoServicioWompi,
  iniciarRecargaClienteWompi,
  signInWithGoogleOAuth,
  verificarTelefonoConfirmar,
  verificarTelefonoEnviar,
} from '@domix/api/functions';
import {
  clienteMarcarBonosLeidos,
  clienteWalletEstado,
  vincularGoogleSesion,
  wompiClienteEstado,
} from '@domix/api/rpcs';
import {
  getDeviceToken,
  setDeviceToken,
  setSession,
  tokenPara,
  type UserRole,
} from '@domix/api/storage';
import { normTel, wompiFlow } from '@domix/core';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export interface ClientWalletInfo {
  saldo: number;
  bonosNoLeidos: Array<{ id: string; monto: number; motivo: string }>;
}

export interface ClientSessionContextValue {
  phone: string | null;
  deviceToken: string | null;
  googleEmail: string | null;
  verified: boolean;
  wallet: ClientWalletInfo | null;
  wompiPendingRef: string | null;
  wompiStatus: string | null;
  refreshWallet: () => Promise<void>;
  markBonusesRead: () => Promise<void>;
  /** 'ok' = código enviado; 'omitido' = verificación apagada en el servidor; 'error' = falló. */
  sendOtp: (phone: string, canal?: 'sms') => Promise<'ok' | 'omitido' | 'error'>;
  /** Con la verificación apagada en el servidor: usa el celular sin código. */
  acceptPhoneWithoutOtp: (phone: string) => void;
  confirmOtp: (phone: string, code: string) => Promise<boolean>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  linkGoogleWithIdToken: (idToken: string, optionalPhone?: string) => Promise<boolean>;
  startWalletTopup: (monto: number, nombre?: string) => Promise<string | null>;
  startServiceWompi: (requestId: string, monto: number) => Promise<string | null>;
  forgetDevice: () => void;
}

const ClientSessionContext = createContext<ClientSessionContextValue | null>(null);

function readInitialWompiRef(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('recarga') ?? params.get('pago');
  if (!ref) return null;
  const flow = wompiFlow(ref);
  return flow === 'cliente' || flow === 'servicio' ? ref : null;
}

export function ClientSessionProvider({ children }: { children: ReactNode }) {
  const saved = getDeviceToken();
  const [phone, setPhone] = useState<string | null>(saved?.phone ?? null);
  const [deviceToken, setToken] = useState<string | null>(saved?.token ?? null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [wallet, setWallet] = useState<ClientWalletInfo | null>(null);
  const [wompiPendingRef] = useState<string | null>(() => readInitialWompiRef());
  const [wompiStatus, setWompiStatus] = useState<string | null>(null);
  const [sinVerificacion, setSinVerificacion] = useState(false);

  const refreshWallet = useCallback(async () => {
    if (!phone || !isSupabaseConfigured()) return;
    const { data } = await clienteWalletEstado(normTel(phone));
    if (data && typeof data === 'object') {
      const d = data as {
        saldo?: number;
        bonos_no_leidos?: Array<{ id: string; monto: number; motivo: string }>;
      };
      setWallet({
        saldo: Number(d.saldo ?? 0),
        bonosNoLeidos: Array.isArray(d.bonos_no_leidos) ? d.bonos_no_leidos : [],
      });
    }
  }, [phone]);

  useEffect(() => {
    if (!phone || !isSupabaseConfigured()) return;
    let active = true;
    clienteWalletEstado(normTel(phone)).then(({ data }) => {
      if (!active || !data || typeof data !== 'object') return;
      const d = data as {
        saldo?: number;
        bonos_no_leidos?: Array<{ id: string; monto: number; motivo: string }>;
      };
      setWallet({
        saldo: Number(d.saldo ?? 0),
        bonosNoLeidos: Array.isArray(d.bonos_no_leidos) ? d.bonos_no_leidos : [],
      });
    });
    return () => {
      active = false;
    };
  }, [phone]);

  // Detect Wompi return params (`?recarga=DXC-...` or `?pago=DXS-...`) without altering URL contract
  useEffect(() => {
    if (!wompiPendingRef || !isSupabaseConfigured()) return;
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      attempts++;
      const { data } = await wompiClienteEstado(wompiPendingRef);
      const status = (data as { estado?: string } | null)?.estado ?? null;
      if (cancelled) return;
      if (status) setWompiStatus(status);
      if (status === 'aprobada' || status === 'rechazada' || attempts >= 10) {
        if (status === 'aprobada') void refreshWallet();
        return;
      }
      setTimeout(poll, 2500);
    };
    void poll();
    return () => {
      cancelled = true;
    };
  }, [wompiPendingRef, refreshWallet]);

  // Escucha sesión Google Auth (Supabase Cloud o Easypanel self-hosted) y vincula perfil Domix
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const sb = getSupabaseClient();
    let active = true;

    const syncGoogleSession = async (email: string | null | undefined) => {
      if (!active || !email) return;
      setGoogleEmail(email);
      const { data } = await vincularGoogleSesion(phone ?? undefined);
      if (active && data && typeof data === 'object') {
        const res = data as {
          ok?: boolean;
          linked?: boolean;
          token?: string;
          profile_id?: string;
          role?: UserRole;
          nombre?: string;
        };
        if (res.linked && res.token) {
          setSession({
            token: res.token,
            profileId: res.profile_id,
            role: res.role,
            firstName: res.nombre,
          });
        }
      }
    };

    sb.auth.getSession().then(({ data }) => {
      void syncGoogleSession(data.session?.user?.email);
    });

    const { data: subscription } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session?.user) {
        setGoogleEmail(null);
        return;
      }
      void syncGoogleSession(session.user.email);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [phone]);

  const markBonusesRead = useCallback(async () => {
    if (!phone || !isSupabaseConfigured()) return;
    await clienteMarcarBonosLeidos(normTel(phone));
    setWallet((prev) => (prev ? { ...prev, bonosNoLeidos: [] } : prev));
  }, [phone]);

  const sendOtp = useCallback(async (rawPhone: string, canal?: 'sms') => {
    const { data } = await verificarTelefonoEnviar(rawPhone, canal);
    if (!data?.ok) return 'error' as const;
    return data.omitido ? ('omitido' as const) : ('ok' as const);
  }, []);

  const acceptPhoneWithoutOtp = useCallback((rawPhone: string) => {
    setPhone(normTel(rawPhone));
    setSinVerificacion(true);
  }, []);

  const confirmOtp = useCallback(async (rawPhone: string, code: string) => {
    const phone10 = normTel(rawPhone);
    const { data } = await verificarTelefonoConfirmar(phone10, code);
    if (data?.ok) {
      setPhone(phone10);
      setToken(data.token ?? tokenPara(phone10));
      return true;
    }
    return false;
  }, []);

  const signInWithGoogle = useCallback(async (redirectTo?: string) => {
    if (!isSupabaseConfigured()) return;
    await signInWithGoogleOAuth(redirectTo);
  }, []);

  const linkGoogleWithIdToken = useCallback(
    async (idToken: string, optionalPhone?: string) => {
      const { data } = await exchangeGoogleIdToken(idToken, optionalPhone ?? phone ?? undefined);
      if (data?.email) setGoogleEmail(data.email);
      return Boolean(data?.linked);
    },
    [phone],
  );

  const startWalletTopup = useCallback(
    async (monto: number, nombre = 'Cliente Domix') => {
      if (!phone) return null;
      const { data } = await iniciarRecargaClienteWompi(phone, nombre, monto);
      return (data as { url?: string } | null)?.url ?? null;
    },
    [phone],
  );

  const startServiceWompi = useCallback(
    async (requestId: string, monto: number) => {
      if (!phone) return null;
      const { data } = await iniciarPagoServicioWompi(phone, requestId, monto);
      return (data as { url?: string } | null)?.url ?? null;
    },
    [phone],
  );

  const forgetDevice = useCallback(() => {
    setDeviceToken(null);
    setPhone(null);
    setToken(null);
    setGoogleEmail(null);
    setWallet(null);
    if (isSupabaseConfigured()) {
      void getSupabaseClient().auth.signOut();
    }
  }, []);

  return (
    <ClientSessionContext.Provider
      value={{
        phone,
        deviceToken,
        googleEmail,
        verified: Boolean(phone && (deviceToken || sinVerificacion)),
        wallet,
        wompiPendingRef,
        wompiStatus,
        refreshWallet,
        markBonusesRead,
        sendOtp,
        acceptPhoneWithoutOtp,
        confirmOtp,
        signInWithGoogle,
        linkGoogleWithIdToken,
        startWalletTopup,
        startServiceWompi,
        forgetDevice,
      }}
    >
      {children}
    </ClientSessionContext.Provider>
  );
}

export function useClientSession() {
  const ctx = useContext(ClientSessionContext);
  if (!ctx) throw new Error('useClientSession debe usarse dentro de ClientSessionProvider');
  return ctx;
}
