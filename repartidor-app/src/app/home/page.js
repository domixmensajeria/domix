'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWallet, fetchBonosNoLeidos, marcarBonosLeidos } from '../../lib/cuenta';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { useIdioma } from '../../context/IdiomaProvider';
import IncomingOffer from '../../components/IncomingOffer';
import PinEntrega from '../../components/PinEntrega';
import MapView from '../../components/MapView';
import { Icon, Card, HeroCard, Overline, Button, Chip, StatTile, EmptyState, Spinner, Switch } from '../../components/ui';
import ChatPedido, { useChatNoLeidos } from '../../components/ChatPedido';
import DetallePedido from '../../components/DetallePedido';
import CaliAcceso from '../../components/CaliAcceso';
import { useCourierSession } from '../../context/CourierSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import { ROL_TRABAJO, fetchNearbyRequests, fetchTodayEarnings, fetchCourierDeliveries, acceptRequest, updateRequestStatus, cancelRequest, subscribeServiceRequests, serviceLabel, SERVICE_ICON } from '../../lib/serviceRequests';
import { money, etaMinutes } from '../../lib/pricing';
import { requestNotificationPermission, notificationPermission, pushNotify } from '../../lib/notify';
import { routeBetween } from '../../lib/geo';
import { ROLES, puntoDe, urlNavegar, AvisoRed, usePartes } from '../../components/pro';

const ACTIVE = ['assigned', 'picked_up', 'in_progress'];

// Cuánto esperar antes de volver a ofrecer un pedido que se venció, y
// cuánto silenciarlo si el repartidor lo rechazó a propósito.
const REOFRECER_MS = 60 * 1000;
const RECHAZO_MS = 60 * 60 * 1000;
const NEXT = { assigned: 'picked_up', picked_up: 'in_progress', in_progress: 'delivered' };
const CLAVE_SIGUIENTE = { assigned: 'yaLoRecogi', picked_up: 'voyEnCamino', in_progress: 'entregado' };

function HomeContent() {
  const { t } = useIdioma();
  const router = useRouter();
  const {
    tipoConductor, profile, courierProfile, gpsEstado, setOnlineStatus,
    courierId, demoRequests, demoAccept, demoAdvance, demoCancel, demoInject,
    activarParaPruebas, isOnboardingComplete, isPerfilActivo,
  } = useCourierSession();
  const { isDemo } = useAppMode();

  const [live, setLive] = useState([]);
  const [offer, setOffer] = useState(null);
  const [route, setRoute] = useState([]);
  const [toggling, setToggling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [perm, setPerm] = useState('default');
  const [pinPara, setPinPara] = useState(null);
  const [detallePedido, setDetallePedido] = useState(null);
  const [chat, setChat] = useState(false);
  const [mostrarDisponibles, setMostrarDisponibles] = useState(false);
  const seen = useRef(new Map());
  const [latido, setLatido] = useState(0);

  const isOnline = courierProfile?.status === 'online';
  const rol = ROL_TRABAJO[tipoConductor] || ROL_TRABAJO.repartidor;

  /* Wallet prepago (taxi / placa blanca): sin saldo mínimo la base no deja aceptar servicios.
     Se consulta al abrir y cada minuto para avisar ANTES de que toque "Aceptar". */
  const [wallet, setWallet] = useState(null);
  const [bonos, setBonos] = useState([]);
  useEffect(() => {
    if (isDemo || !courierId) return undefined;
    let vivo = true;
    const cargar = () => {
      fetchWallet(courierId).then((w) => { if (vivo) setWallet(w); }).catch(() => {});
      fetchBonosNoLeidos(courierId).then((b) => { if (vivo) setBonos(b); }).catch(() => {});
    };
    cargar();
    const t = setInterval(cargar, 60000);
    return () => { vivo = false; clearInterval(t); };
  }, [courierId, isDemo]);
  const sinSaldo = Boolean(wallet?.activo && wallet.tipos?.includes(tipoConductor) && !wallet.puede_recibir);
  const parte = usePartes();

  useEffect(() => { setPerm(notificationPermission()); }, []);
  // Placa blanca: su trabajo son las salidas a Cali, no los domicilios
  useEffect(() => { if (tipoConductor === 'placa_blanca' && !isDemo) router.replace('/cali'); }, [tipoConductor, isDemo, router]);

  const onlineSinceRef = useRef(Date.now());
  useEffect(() => {
    if (isOnline) onlineSinceRef.current = Date.now();
  }, [isOnline]);

  /* ---- Origen de datos según el modo ---- */
  const rows = isDemo ? demoRequests : live;
  const mine = rows.filter((r) => r.courier_id === courierId);
  const active = mine.filter((r) => ACTIVE.includes(r.status));
  const MAX_EDAD_PEDIDO_MS = 15 * 60 * 1000;
  const open = rows.filter((r) => r.status === 'requested' && (Date.now() - new Date(r.created_at).getTime() < MAX_EDAD_PEDIDO_MS));
  const today = new Date().toDateString();
  const deliveredToday = mine.filter((r) => r.status === 'delivered' && r.delivered_at && new Date(r.delivered_at).toDateString() === today);
  const earnings = deliveredToday.reduce((s, r) => s + parte(r), 0);

  const loadLive = useCallback(async () => {
    if (isDemo || !courierId) return;
    try {
      const [mineRows, openRows] = await Promise.all([
        fetchCourierDeliveries(courierId),
        isOnline ? fetchNearbyRequests({}) : Promise.resolve([]),
      ]);
      setLive([...mineRows, ...openRows.filter((o) => !mineRows.some((m) => m.id === o.id))]);
    } catch { /* sin red */ } finally { setLoading(false); }
  }, [isDemo, courierId, isOnline]);

  useEffect(() => { if (isDemo) setLoading(false); else loadLive(); }, [isDemo, loadLive]);

  /* ---- Suscripción Supabase Realtime (INSERT y UPDATE en tiempo real) ---- */
  useEffect(() => {
    if (isDemo || !isOnline) return;
    const unsub = subscribeServiceRequests((payload) => {
      loadLive();
      if (payload?.eventType === 'INSERT' && payload.new?.status === 'requested') {
        pushNotify('¡Nuevo pedido disponible!', {
          body: `${serviceLabel(payload.new?.service_type)} - ${money(payload.new?.price)}`,
          tag: `req-${payload.new?.id}`,
        });
      }
    });
    return () => unsub();
  }, [isDemo, isOnline, loadLive]);

  /* Respaldo cada 25 s por si la conexión sufre microcortes */
  useEffect(() => {
    if (isDemo || !isOnline) return;
    const t = setInterval(loadLive, 25000);
    return () => clearInterval(t);
  }, [isDemo, isOnline, loadLive]);

  /* Destrabar o cancelar un viaje activo de prueba */
  const cancelarViajeActivo = async (req) => {
    if (!window.confirm('¿Seguro que deseas cancelar o destrabar este pedido? Volverás a estar disponible.')) return;
    if (isDemo) {
      demoCancel(req.id);
    } else {
      await cancelRequest(req.id, 'Cancelado / destrabado por conductor');
    }
    setLive((prev) => prev.filter((r) => r.id !== req.id));
    loadLive();
  };

  /* ---- Un pedido nuevo abre la oferta a pantalla completa ----
     `seen` guarda hasta cuándo NO volver a ofrecer cada pedido. Un pedido
     que se venció vuelve tras una pausa corta: si el repartidor iba
     manejando y no alcanzó a aceptar, no se puede quedar tirado. Uno que
     rechazó a propósito no vuelve en toda la sesión. */
  useEffect(() => {
    // Con un pedido en curso no se le tapa la pantalla con otra oferta: primero termina el que lleva
    if (!isOnline || offer || active.length > 0) return;
    const ahora = Date.now();
    const fresh = open.find((r) => {
      const hasta = seen.current.get(r.id);
      const creado = new Date(r.created_at).getTime();
      const creadoMientrasOnline = isNaN(creado) || creado >= (onlineSinceRef.current - 60000);
      return creadoMientrasOnline && (hasta === undefined || ahora >= hasta);
    });
    if (fresh) {
      seen.current.set(fresh.id, ahora + RECHAZO_MS);
      setOffer(fresh);
    }
  }, [open, isOnline, offer, latido, active.length]);

  /* Se revisa cada tanto para que un pedido en pausa vuelva a ofrecerse
     aunque no haya entrado ningún pedido nuevo que dispare el efecto. */
  useEffect(() => {
    if (!isOnline) return;
    const t = setInterval(() => setLatido((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, [isOnline]);

  /* ---- Ruta del pedido activo, para el mapa de seguimiento ---- */
  const current = active[0];
  useEffect(() => {
    let alive = true;
    const a = puntoDe(current, 'pickup'); const b = puntoDe(current, 'dropoff');
    if (!a || !b) return setRoute([]);
    routeBetween(a, b).then((r) => alive && setRoute(r.coords));
    return () => { alive = false; };
  }, [current?.id, current?.pickup_lat, current?.dropoff_lat, current?.pickup_point, current?.dropoff_point]);

  const toggle = async () => { setToggling(true); await setOnlineStatus(!isOnline); setToggling(false); };

  const accept = async (req) => {
    setOffer(null);
    if (isDemo) return demoAccept(req.id);
    const { data, error } = await acceptRequest(req.id, courierId);
    if (error && /saldo_insuficiente/.test(error.message || '')) {
      pushNotify('Recarga tu saldo', { body: 'Necesitas saldo para aceptar servicios. Recarga desde Ganancias.', tag: `saldo-${req.id}` });
      fetchWallet(courierId).then(setWallet).catch(() => {});
      return;
    }
    if (error || !data) {
      pushNotify('Pedido no disponible', { body: 'Este pedido ya fue asignado a otro repartidor.', tag: `taken-${req.id}` });
    }
    loadLive();
  };

  const advance = async (req) => {
    const next = NEXT[req.status];
    if (!next) return;
    if (isDemo) {
      demoAdvance(req.id, next);
      if (next === 'delivered') pushNotify(t('inicio.entregaCompletada'), { body: t('inicio.sumadosATuDia', { monto: money(parte(req)) }), tag: `fin-${req.id}` });
      return;
    }
    // El último paso no se hace con un toque: sin el PIN que dicta el
    // cliente, cualquiera podría marcar "entregado" sin haber entregado
    // nada. Esta pantalla tenía ese atajo suelto — la de Entregas ya lo
    // hacía bien, aquí se une al mismo candado.
    if (next === 'delivered') return setPinPara(req);
    const { error } = await updateRequestStatus(req.id, next);
    if (!error) loadLive();
  };

  const simulate = async (turbo = false) => {
    if (perm !== 'granted') setPerm(await requestNotificationPermission());
    const req = demoInject({ turbo });
    seen.current.set(req.id, Date.now() + RECHAZO_MS);
    setOffer(req);
  };

  const inits = ((profile?.first_name?.[0] || 'D') + (profile?.last_name?.[0] || '')).toUpperCase();

  const { noLeidos: chatNoLeidos, recargar: recargarChat } = useChatNoLeidos({ codigo: current?.tracking_code, activo: !!current && !isDemo });
  const ACENTO = { taxi: '#c98a1e', placa_blanca: '#0f8a6d', repartidor: '#1B4F8F' };
  const IMAGEN = { taxi: '/assets/svc-carro.webp', placa_blanca: '/assets/svc-hora.webp', repartidor: '/assets/svc-moto.webp' };
  const acento = ACENTO[tipoConductor] || ACENTO.repartidor;
  const acentoTxt = (ROLES[tipoConductor] || ROLES.repartidor).txt;
  const imagen = IMAGEN[tipoConductor] || IMAGEN.repartidor;
  const posicion = courierProfile?.last_lat ? { lat: courierProfile.last_lat, lon: courierProfile.last_lon } : null;
  const nombreCorto = (profile?.first_name || '').split(' ')[0];
  const plural = rol.unidad;

  const Kpi = ({ valor, etiqueta }) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="num" style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em' }}>{valor}</div>
      <div style={{ font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>{etiqueta}</div>
    </div>
  );
  const hoja = { background: 'var(--surface)', color: 'var(--on-surface)', borderRadius: 28, boxShadow: '0 -6px 40px rgba(0,0,0,.22)', padding: '14px 18px 18px', maxHeight: 'calc(100vh - 190px)', overflowY: 'auto', animation: 'dxSube .32s cubic-bezier(.2,.8,.2,1) both' };
  const asa = <span style={{ display: 'block', width: 38, height: 4, borderRadius: 99, background: 'var(--surface-highest)', margin: '0 auto 14px' }} />;

  return (
    <>
      <AvisoRed />
      {sinSaldo && (
        <button type="button" onClick={() => router.push('/ganancias')} className="dx-toque"
          style={{ position: 'absolute', top: 'calc(12px + env(safe-area-inset-top,0px))', left: 12, right: 12, zIndex: 40, display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', borderRadius: 20, background: 'var(--error-container)', color: 'var(--on-error-container)', boxShadow: '0 8px 28px rgba(0,0,0,.2)', textAlign: 'left' }}>
          <span style={{ flex: 1, font: '700 13.5px/1.4 Manrope,sans-serif' }}>
            Sin saldo para recibir servicios.<br /><span style={{ fontWeight: 500 }}>Recarga para volver a aceptar ({'$'}{Math.round(wallet.minimo).toLocaleString('es-CO')} mínimo).</span>
          </span>
          <span style={{ font: '800 13px Manrope,sans-serif', textDecoration: 'underline' }}>Recargar</span>
        </button>
      )}
      {/* El mapa manda: ocupa toda la pantalla y todo lo demás flota encima */}
      <div className="dx-mapa-pantalla" style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        <MapView
          height="100%" center={posicion || undefined} courier={posicion}
          pickup={puntoDe(current, 'pickup')} dropoff={puntoDe(current, 'dropoff')} route={route}
          style={{ borderRadius: 0, border: 'none' }}
        />
      </div>

      {/* Barra superior: quién eres, cómo estás y cuánto llevas hoy */}
      <div style={{ position: 'absolute', top: 14, left: 14, right: 14, zIndex: 30, display: 'flex', alignItems: 'center', gap: 9 }}>
        <button onClick={() => router.push('/cuenta')} aria-label="Mi cuenta" className="dx-toque" style={{ width: 46, height: 46, borderRadius: '50%', background: 'var(--surface)', boxShadow: '0 4px 16px rgba(0,0,0,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 15px Manrope,sans-serif', color: 'var(--on-surface)', flex: 'none' }}>
          {inits}
        </button>
        <button onClick={toggle} disabled={toggling} className="dx-toque" style={{ flex: 1, minWidth: 0, height: 46, borderRadius: 99, background: 'var(--surface)', boxShadow: '0 4px 16px rgba(0,0,0,.2)', display: 'flex', alignItems: 'center', gap: 9, padding: '0 14px', textAlign: 'left', color: 'var(--on-surface)' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', flex: 'none', background: isOnline ? '#22c55e' : 'var(--outline)', boxShadow: isOnline ? '0 0 0 4px rgba(34,197,94,.22)' : 'none', animation: isOnline ? 'dxGlow 1.4s infinite' : 'none' }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', font: '800 14px/1.15 Manrope,sans-serif', whiteSpace: 'nowrap' }}>{toggling ? 'Un momento…' : isOnline ? 'En línea' : 'Desconectado'}</span>
            <span style={{ display: 'block', font: '600 11px/1.2 Manrope,sans-serif', color: 'var(--on-surface-variant)', whiteSpace: 'nowrap' }}>{isOnline ? 'Toca para desconectarte' : 'Toca para conectarte'}</span>
          </span>
        </button>
        <button onClick={() => router.push('/ganancias')} aria-label="Ganancias de hoy" className="dx-toque" style={{ height: 46, padding: '0 14px', borderRadius: 99, background: 'var(--inverse-surface)', color: 'var(--on-inverse-surface)', boxShadow: '0 4px 16px rgba(0,0,0,.28)', font: '800 14px Manrope,sans-serif', flex: 'none' }}>
          <span className="num">{money(earnings)}</span>
        </button>
      </div>

      {/* Hoja inferior */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 74, zIndex: 30, padding: '0 10px 10px' }}>
        {perm !== 'granted' && perm !== 'unsupported' && !current && (
          <button onClick={async () => setPerm(await requestNotificationPermission())} className="dx-toque" style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', margin: '0 0 8px', padding: '11px 14px', borderRadius: 18, background: 'var(--surface)', boxShadow: '0 4px 16px rgba(0,0,0,.18)', textAlign: 'left', color: 'var(--on-surface)' }}>
            <Icon name="notifications_active" size={20} fill color={acento} />
            <span style={{ flex: 1, font: '700 12.5px Manrope,sans-serif' }}>{t('inicio.activaAlertas')}</span>
            <span style={{ font: '800 12px Manrope,sans-serif', color: acentoTxt }}>Activar</span>
          </button>
        )}

        <div style={hoja}>
          {asa}

          {/* Notificación en pantalla cuando Domix acredita un bono o incentivo */}
          {bonos.length > 0 && (
            <div style={{
              margin: '0 0 14px',
              padding: '13px 15px',
              borderRadius: 18,
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(5, 150, 105, 0.08))',
              border: '1.5px solid rgba(16, 185, 129, 0.45)',
              color: 'var(--on-surface)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon name="redeem" size={20} color="#059669" fill />
                  <span style={{ font: '800 13.5px Manrope,sans-serif', color: '#059669' }}>
                    {bonos.length === 1 ? '¡Bono acreditado en tu cuenta!' : `¡${bonos.length} bonos acreditados!`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    marcarBonosLeidos(courierId).catch(() => {});
                    setBonos([]);
                  }}
                  style={{ border: 'none', background: '#059669', color: '#fff', borderRadius: 99, padding: '4px 10px', font: '800 11px Manrope,sans-serif', cursor: 'pointer' }}
                >
                  Entendido
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {bonos.map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', font: '600 12.5px/1.35 Manrope,sans-serif' }}>
                    <span>{b.motivo || 'Incentivo Domix'}</span>
                    <b className="num" style={{ color: '#059669' }}>+{money(b.monto)}</b>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Banner de alerta: perfil incompleto o documentos pendientes */}
          {!isOnboardingComplete && (
            <div style={{
              margin: '0 0 14px',
              padding: '13px 15px',
              borderRadius: 18,
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.14), rgba(217, 119, 6, 0.08))',
              border: '1.5px solid rgba(245, 158, 11, 0.4)',
              color: 'var(--on-surface)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                <Icon name="warning" size={20} color="#f59e0b" fill />
                <span style={{ font: '800 13.5px Manrope,sans-serif', color: '#d97706' }}>
                  Completa tus documentos para empezar a recibir pedidos
                </span>
              </div>
              <p style={{ font: '500 12px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)', margin: '0 0 10px' }}>
                {!isPerfilActivo
                  ? 'Tu cuenta está pendiente de activación por el equipo de Domix.'
                  : 'Te falta subir cédula, foto y documentos del vehículo para habilitar la recepción de servicios en tiempo real.'}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => router.push('/cuenta')}
                  className="dx-toque"
                  style={{ flex: 1, height: 38, borderRadius: 12, background: '#f59e0b', color: '#fff', font: '800 12.5px Manrope,sans-serif', border: 'none' }}
                >
                  Completar documentos
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await activarParaPruebas();
                    loadLive();
                  }}
                  className="dx-toque"
                  style={{ height: 38, padding: '0 12px', borderRadius: 12, background: 'var(--surface-container)', color: 'var(--on-surface)', font: '700 11.5px Manrope,sans-serif', border: '1px solid var(--outline-variant)' }}
                  title="Habilitar perfil para pruebas locales"
                >
                  Activar para pruebas
                </button>
              </div>
            </div>
          )}

          {/* ---- Con un pedido en marcha ---- */}
          {current && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: acento, animation: 'dxGlow 1.2s infinite' }} />
                <span style={{ font: '800 11px Manrope,sans-serif', letterSpacing: '.1em', color: acentoTxt }}>{(tipoConductor === 'taxi' ? 'CARRERA' : 'ENTREGA') + ' EN CURSO'}</span>
                <span style={{ flex: 1 }} />
                {current.turbo && <Chip icon="bolt" bg={acento} color="#fff">TURBO</Chip>}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 14px' }}>
                {[['assigned', 'Recoger'], ['picked_up', 'En camino'], ['in_progress', 'Entregar']].map(([st, txt], i) => {
                  const orden = ['assigned', 'picked_up', 'in_progress'];
                  const hecho = orden.indexOf(current.status) >= i;
                  return (
                    <span key={st} style={{ flex: 1 }}>
                      <span style={{ display: 'block', height: 4, borderRadius: 99, background: hecho ? acento : 'var(--surface-highest)', transition: 'background .4s' }} />
                      <span style={{ display: 'block', marginTop: 5, font: `${orden.indexOf(current.status) === i ? 800 : 600} 10.5px Manrope,sans-serif`, color: hecho ? acentoTxt : 'var(--on-surface-variant)' }}>{txt}</span>
                    </span>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 46, height: 46, borderRadius: 15, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Icon name={SERVICE_ICON[current.service_type] || rol.icono} size={22} fill color={acento} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>{serviceLabel(current.service_type)}</div>
                  {current.servicio_especial && current.servicio_especial !== 'ninguno' && (
                    <div style={{ font: '700 11.5px Manrope,sans-serif', color: 'var(--tertiary)', marginTop: 1 }}>★ {current.servicio_especial === 'polarizado' ? 'Vidrios polarizados' : current.servicio_especial === 'bodega' ? 'Con bodega' : current.servicio_especial}</div>
                  )}
                </div>
                <span className="num" style={{ font: '800 24px Manrope,sans-serif', letterSpacing: '-.03em' }}>{money(parte(current))}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, margin: '16px 0', padding: '14px 0', borderTop: '1px solid var(--outline-variant)', borderBottom: '1px solid var(--outline-variant)' }}>
                <div style={{ display: 'flex', gap: 12, opacity: current.status === 'assigned' ? 1 : 0.55 }}>
                  <span style={{ width: 11, height: 11, borderRadius: '50%', border: '3px solid #FF5A1F', flex: 'none', marginTop: 4 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--on-surface-variant)' }}>RECOGER EN</span>
                    <span style={{ display: 'block', font: '700 13.5px/1.35 Manrope,sans-serif', marginTop: 1 }}>{current.pickup_address}</span>
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <Icon name="flag" size={16} fill style={{ flex: 'none', marginTop: 2 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--on-surface-variant)' }}>ENTREGAR EN</span>
                    <span style={{ display: 'block', font: '700 13.5px/1.35 Manrope,sans-serif', marginTop: 1 }}>{current.dropoff_address}</span>
                  </span>
                </div>
              </div>

              {(current.instrucciones_detalladas || current.description) && (
                <button onClick={() => setDetallePedido(current)} className="dx-toque" style={{ display: 'block', width: '100%', textAlign: 'left', padding: '11px 13px', borderRadius: 16, background: 'var(--surface-container)', marginBottom: 12, color: 'var(--on-surface)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', font: '800 10.5px Manrope,sans-serif', letterSpacing: '.08em', color: acentoTxt }}>
                    DETALLE E INSTRUCCIONES <span style={{ color: 'var(--on-surface-variant)', fontWeight: 700 }}>Ver todo ›</span>
                  </span>
                  <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', font: '600 13px/1.4 Manrope,sans-serif', marginTop: 4 }}>{current.instrucciones_detalladas || current.description}</span>
                </button>
              )}

              <button onClick={() => advance(current)} className="dx-toque" style={{ width: '100%', height: 56, borderRadius: 18, background: acento, color: '#fff', font: '800 16px Manrope,sans-serif', boxShadow: `0 12px 26px ${acento}55` }}>
                {t('inicio.' + CLAVE_SIGUIENTE[current.status])}
              </button>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {[
                  { href: urlNavegar(current, current.status === 'assigned' ? 'pickup' : 'dropoff'), icono: 'navigation', txt: 'Navegar', ext: true },
                  current.contact_phone ? { href: `tel:${current.contact_phone}`, icono: 'call', txt: 'Llamar' } : null,
                ].filter(Boolean).map((b) => (
                  <a key={b.txt} href={b.href} {...(b.ext ? { target: '_blank', rel: 'noreferrer' } : {})} className="dx-toque" style={{ flex: 1, height: 46, borderRadius: 14, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, color: 'var(--on-surface)', font: '800 13px Manrope,sans-serif' }}>
                    <Icon name={b.icono} size={18} fill /> {b.txt}
                  </a>
                ))}
                {!isDemo && current.tracking_code && (
                  <button onClick={() => setChat(true)} aria-label="Chat con el cliente" className="dx-toque" style={{ position: 'relative', flex: 1, height: 46, borderRadius: 14, background: 'var(--inverse-surface)', color: 'var(--on-inverse-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, font: '800 13px Manrope,sans-serif' }}>
                    <Icon name="forum" size={18} fill color="var(--on-inverse-surface)" /> Chat
                    {chatNoLeidos > 0 && <span style={{ position: 'absolute', top: -6, right: -4, minWidth: 20, height: 20, padding: '0 5px', borderRadius: 99, background: '#ef4444', color: '#fff', font: '800 11px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{chatNoLeidos}</span>}
                  </button>
                )}
              </div>

              {/* Botón para destrabar o cancelar viaje de prueba */}
              <button
                type="button"
                onClick={() => cancelarViajeActivo(current)}
                className="dx-toque"
                style={{
                  width: '100%',
                  height: 42,
                  marginTop: 10,
                  borderRadius: 14,
                  border: '1.5px solid rgba(239, 68, 68, 0.45)',
                  background: 'rgba(239, 68, 68, 0.08)',
                  color: '#ef4444',
                  font: '800 12.5px Manrope,sans-serif',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Icon name="cancel" size={17} color="#ef4444" />
                Cancelar / Destrabar servicio de prueba
              </button>

              {/* Desplegable de pedidos disponibles mientras se lleva una carrera */}
              {open.length > 0 && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--outline-variant)' }}>
                  <button
                    type="button"
                    onClick={() => setMostrarDisponibles((v) => !v)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'transparent',
                      border: 'none',
                      padding: '4px 0',
                      color: 'var(--on-surface)',
                      font: '800 12.5px Manrope,sans-serif',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'dxGlow 1.4s infinite' }} />
                      Pedidos disponibles cerca ({open.length})
                    </span>
                    <span style={{ font: '800 11.5px Manrope,sans-serif', color: acentoTxt }}>
                      {mostrarDisponibles ? 'Ocultar ▲' : 'Ver lista ▼'}
                    </span>
                  </button>
                  {mostrarDisponibles && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10, maxHeight: 180, overflowY: 'auto' }}>
                      {open.map((req) => (
                        <div key={req.id} style={{ padding: '10px 12px', borderRadius: 14, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ minWidth: 0, flex: 1, paddingRight: 8 }}>
                            <div style={{ font: '800 13px Manrope,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{serviceLabel(req.service_type)}</div>
                            <div style={{ font: '500 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{req.pickup_address}</div>
                          </div>
                          <span className="num" style={{ font: '800 14px Manrope,sans-serif', color: acentoTxt, flex: 'none' }}>{money(parte(req))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ---- Conectado, esperando pedidos ---- */}
          {!current && isOnline && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ position: 'relative', width: 54, height: 54, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `${acento}22`, animation: 'dxGlow 1.8s infinite' }} />
                  <Spinner />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: '800 19px Manrope,sans-serif', letterSpacing: '-.03em' }}>Buscando {plural}…</div>
                  <div style={{ font: '500 13px/1.4 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>{t('inicio.buscandoPedidosSub', { zona: courierProfile?.work_zone || 'Centro' })}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 14, margin: '16px 0', padding: '14px 0', borderTop: '1px solid var(--outline-variant)', borderBottom: '1px solid var(--outline-variant)' }}>
                <Kpi valor={money(earnings)} etiqueta="Ganado hoy" />
                <Kpi valor={deliveredToday.length} etiqueta={rol.hoy || t('inicio.entregasHoy')} />
                <Kpi valor={Number(courierProfile?.rating || 5).toFixed(1)} etiqueta="Calificación" />
              </div>
              {isDemo && (
                <div style={{ display: 'flex', gap: 9, marginBottom: 12 }}>
                  <button onClick={() => simulate(false)} className="dx-toque" style={{ flex: 1, height: 44, borderRadius: 14, background: 'var(--surface-container)', font: '800 12.5px Manrope,sans-serif', color: 'var(--on-surface)' }}>Simular pedido</button>
                  <button onClick={() => simulate(true)} className="dx-toque" style={{ flex: 1, height: 44, borderRadius: 14, background: acento, color: '#fff', font: '800 12.5px Manrope,sans-serif' }}>Simular Turbo</button>
                </div>
              )}
              <button onClick={toggle} disabled={toggling} className="dx-toque" style={{ width: '100%', height: 52, borderRadius: 16, border: '2px solid var(--outline-variant)', background: 'transparent', font: '800 14.5px Manrope,sans-serif', color: 'var(--on-surface)' }}>
                {toggling ? 'Un momento…' : 'Desconectarme'}
              </button>
            </>
          )}

          {/* ---- Desconectado ---- */}
          {!current && !isOnline && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: '800 10.5px Manrope,sans-serif', letterSpacing: '.12em', color: acentoTxt }}>{(tipoConductor === 'taxi' ? 'TAXI' : tipoConductor === 'placa_blanca' ? 'PLACA BLANCA' : 'MOTO · REPARTIDOR')}</div>
                  <div style={{ font: '800 25px/1.12 Manrope,sans-serif', letterSpacing: '-.04em', margin: '6px 0 6px' }}>{nombreCorto ? `${nombreCorto}, ¿listo` : '¿Listo'} para trabajar?</div>
                  <div style={{ font: '500 13px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Conéctate y empieza a recibir {plural} en Buenaventura.</div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagen} alt="" width={104} height={104} style={{ width: 104, height: 104, objectFit: 'contain', flex: 'none', filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.25))', animation: 'dxFlota 4.4s ease-in-out infinite' }} />
              </div>
              <div style={{ display: 'flex', gap: 14, margin: '16px 0', padding: '14px 0', borderTop: '1px solid var(--outline-variant)', borderBottom: '1px solid var(--outline-variant)' }}>
                <Kpi valor={money(earnings)} etiqueta="Ganado hoy" />
                <Kpi valor={deliveredToday.length} etiqueta={rol.hoy || t('inicio.entregasHoy')} />
                <Kpi valor={Number(courierProfile?.rating || 5).toFixed(1)} etiqueta="Calificación" />
              </div>
              <CaliAcceso />
              <button onClick={toggle} disabled={toggling} className="dx-toque" style={{ width: '100%', height: 56, borderRadius: 18, background: acento, color: '#fff', font: '800 16px Manrope,sans-serif', boxShadow: `0 12px 28px ${acento}55`, opacity: toggling ? 0.6 : 1 }}>
                {toggling ? 'Un momento…' : `Conectarme y recibir ${plural}`}
              </button>
            </>
          )}
        </div>
      </div>

      {offer && (
        <IncomingOffer
          request={offer}
          onAccept={accept}
          onExpire={() => {
            // Vuelve a la fila: puede que solo iba manejando.
            seen.current.set(offer.id, Date.now() + REOFRECER_MS);
            setOffer(null);
          }}
          onReject={() => {
            seen.current.set(offer.id, Date.now() + RECHAZO_MS);
            setOffer(null);
          }}
        />
      )}

      {pinPara && (
        <PinEntrega
          request={pinPara}
          onClose={() => setPinPara(null)}
          onConfirmado={() => { setPinPara(null); loadLive(); }}
          onCancelado={() => { setPinPara(null); loadLive(); }}
        />
      )}

      {chat && current && (
        <ChatPedido
          codigo={current.tracking_code} otro={current.contact_name || 'Cliente'} telefono={current.contact_phone}
          acento={acento} onClose={() => { setChat(false); recargarChat(); }} onLeidos={recargarChat}
        />
      )}

      <DetallePedido pedido={detallePedido} onClose={() => setDetallePedido(null)} />

      <BottomNav badges={{ '/entregas': active.length }} />
    </>
  );
}

export default function HomePage() {
  return <RequireSession><HomeContent /></RequireSession>;
}
