'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAppMode } from './AppModeProvider';
import { buildDemoData, demoCourierProfile, makeIncomingRequest, DEMO_COURIERS } from '../lib/demo';
import { watchPosition, haversineKm } from '../lib/geo';
import { leerSesion, validarSesion } from '../lib/auth';

const KEY = 'domix_courier_id';
const CourierSessionContext = createContext(null);

export function CourierSessionProvider({ children }) {
  const { isDemo, ready: modeReady } = useAppMode();

  const [courierId, setCourierId] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [courierProfile, setCourierProfile] = useState(null);
  const [vehiculoTipo, setVehiculoTipo] = useState(null);
  const [vehicle, setVehicle] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [demoRequests, setDemoRequests] = useState([]);
  const positionStop = useRef(null);
  const [gpsEstado, setGpsEstado] = useState('inactivo');

  /* ---------- Modo DEMO: perfil y operación simulada ---------- */
  useEffect(() => {
    if (!modeReady || !isDemo) return;
    const stored = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
    const id = DEMO_COURIERS.some((c) => c.id === stored) ? stored : null;
    if (id) {
      const { profile: p, courier: c } = demoCourierProfile(id);
      setProfile(p);
      setCourierProfile(c);
      setCourierId(id);
    } else {
      setCourierId(null);
      setProfile(null);
      setCourierProfile(null);
    }
    setDocuments(DEMO_DOCS);
    setVehicle(DEMO_VEHICLE);
    setDemoRequests(buildDemoData());
    setLoading(false);
  }, [isDemo, modeReady]);

  /* ---------- Modo EN VIVO: datos reales de Supabase ---------- */
  const loadReal = useCallback(async (id) => {
    const [{ data: p }, { data: c }, { data: v }, { data: docs }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
      supabase.from('courier_profiles').select('*').eq('id', id).maybeSingle(),
      supabase.from('vehicles').select('*').eq('courier_id', id).order('is_active', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('courier_documents').select('*').eq('courier_id', id),
    ]);
    setVehiculoTipo(v?.vehicle_type || null);
    setVehicle(v || null);
    setProfile(p || null);
    setCourierProfile(c || null);
    setDocuments(docs || []);
  }, []);

  useEffect(() => {
    if (!modeReady || isDemo) return;
    let vivo = true;
    (async () => {
      const sesion = leerSesion();
      if (!sesion?.token) {
        if (!vivo) return;
        setCourierId(null);
        setProfile(null);
        setCourierProfile(null);
        setLoading(false);
        return;
      }
      const valida = await validarSesion(sesion.token);
      if (!vivo) return;
      if (!valida || valida.rol !== 'courier') {
        try {
          localStorage.removeItem(KEY);
          localStorage.removeItem('domix_sesion');
        } catch { /* ignorar */ }
        setCourierId(null);
        setProfile(null);
        setCourierProfile(null);
        setLoading(false);
        return;
      }
      setCourierId(valida.id);
      await loadReal(valida.id);
      if (vivo) setLoading(false);
    })();
    return () => { vivo = false; };
  }, [isDemo, modeReady, loadReal]);

  /* `sesion` llega cuando se entró con clave; en Demo no hay. */
  const selectCourier = useCallback(async (id, sesion = null) => {
    try {
      localStorage.setItem(KEY, id);
      if (sesion) localStorage.setItem('domix_sesion', JSON.stringify(sesion));
    } catch { /* ignorar */ }
    setCourierId(id);
    setLoading(true);
    if (id.startsWith('demo-')) {
      const { profile: p, courier: c } = demoCourierProfile(id);
      setProfile(p);
      setCourierProfile(c);
    } else {
      await loadReal(id);
    }
    setLoading(false);
  }, [loadReal]);

  const setOnlineStatus = useCallback(async (isOnline) => {
    const status = isOnline ? 'online' : 'offline';
    if (isDemo || courierId?.startsWith('demo-')) {
      setCourierProfile((c) => (c ? { ...c, status } : c));
      return { data: { status } };
    }
    const { data, error } = await supabase
      .from('courier_profiles').update({ status }).eq('id', courierId).select().maybeSingle();
    if (!error && data) setCourierProfile(data);
    return { data, error };
  }, [courierId, isDemo]);

  /* Ubicación en vivo: se publica mientras el repartidor está en línea. */
  useEffect(() => {
    const online = courierProfile?.status === 'online' || courierProfile?.status === 'busy';
    if (!online || !courierId) {
      positionStop.current?.();
      positionStop.current = null;
      return;
    }
    /* Se publica si pasaron 5 s y se movió más de 8 m, o cada 20 s como
       señal de vida. Así el mapa del cliente se mueve sin saturar la base. */
    let ultimo = { lat: null, lon: null, t: 0 };
    positionStop.current = watchPosition(async ({ lat, lon, heading }) => {
      setCourierProfile((c) => (c ? { ...c, last_lat: lat, last_lon: lon } : c));
      if (isDemo || courierId.startsWith('demo-')) return;
      const ahora = Date.now();
      const metros = ultimo.lat == null ? Infinity : haversineKm({ lat, lon }, { lat: ultimo.lat, lon: ultimo.lon }) * 1000;
      const dt = ahora - ultimo.t;
      if (!((dt >= 5000 && metros >= 8) || dt >= 20000)) return;
      ultimo = { lat, lon, t: ahora };
      await supabase.from('courier_profiles')
        .update({ last_lat: lat, last_lon: lon, heading: heading ?? null, last_seen_at: new Date().toISOString() })
        .eq('id', courierId);
    }, setGpsEstado);
    return () => { positionStop.current?.(); positionStop.current = null; };
  }, [courierProfile?.status, courierId, isDemo]);

  /* Acciones sobre pedidos simulados (solo en DEMO). */
  const demoAccept = useCallback((id) => {
    setDemoRequests((rows) => rows.map((r) => (r.id === id
      ? { ...r, status: 'assigned', courier_id: courierId, assigned_at: new Date().toISOString() }
      : r)));
  }, [courierId]);

  const demoAdvance = useCallback((id, status) => {
    const stamps = {
      picked_up: { picked_up_at: new Date().toISOString() },
      delivered: { delivered_at: new Date().toISOString() },
    };
    setDemoRequests((rows) => rows.map((r) => (r.id === id ? { ...r, status, ...(stamps[status] || {}) } : r)));
  }, []);

  const demoCancel = useCallback((id) => {
    setDemoRequests((rows) => rows.map((r) => (r.id === id ? { ...r, status: 'cancelled', cancelled_at: new Date().toISOString() } : r)));
  }, []);

  const demoInject = useCallback((opts) => {
    const req = makeIncomingRequest(opts);
    setDemoRequests((rows) => [req, ...rows]);
    return req;
  }, []);

  /* Activar perfil de conductor para pruebas si está inactivo en base de datos */
  const activarParaPruebas = useCallback(async () => {
    if (!courierId || isDemo) return { ok: true };
    try {
      await Promise.all([
        supabase.from('profiles').update({ is_active: true }).eq('id', courierId),
        supabase.from('courier_profiles').update({ is_active: true }).eq('id', courierId),
      ]);
      await loadReal(courierId);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }, [courierId, isDemo, loadReal]);

  const signOut = useCallback(() => {
    try { localStorage.removeItem(KEY); localStorage.removeItem('domix_sesion'); } catch { /* ignorar */ }
    setCourierId(null);
    setProfile(null);
    setCourierProfile(null);
  }, []);

  const aprobadosCount = (documents || []).filter((d) => d.status === 'approved').length;
  const isPerfilActivo = profile?.is_active !== false && courierProfile?.is_active !== false;
  const isOnboardingComplete = isDemo || (isPerfilActivo && (documents || []).length > 0 && !!vehicle);

  return (
    <CourierSessionContext.Provider
      value={{
        courierId,
        session: courierId ? { user: { id: courierId } } : courierId === null ? null : undefined,
        profile, courierProfile, vehicle, documents, loading, gpsEstado,
        isOnboardingComplete,
        isPerfilActivo,
        aprobadosCount,
        /* La misma app se adapta al perfil: placa blanca (viajes a Cali), taxi o repartidor */
        tipoConductor: vehiculoTipo === 'placa_blanca' || vehiculoTipo === 'camioneta_platon' ? 'placa_blanca' : vehiculoTipo === 'taxi' ? 'taxi' : 'repartidor',
        selectCourier, setOnlineStatus, signOut,
        demoRequests, demoAccept, demoAdvance, demoCancel, demoInject, activarParaPruebas,
        reload: () => (courierId && !courierId.startsWith('demo-') ? loadReal(courierId) : null),
      }}
    >
      {children}
    </CourierSessionContext.Provider>
  );
}

export function useCourierSession() {
  const ctx = useContext(CourierSessionContext);
  if (!ctx) throw new Error('useCourierSession debe usarse dentro de CourierSessionProvider');
  return ctx;
}
