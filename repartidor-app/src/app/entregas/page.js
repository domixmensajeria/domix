'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Pantalla, Hero, KpisHero, useRol, urlNavegar, usePartes } from '../../components/pro';
import { useIdioma } from '../../context/IdiomaProvider';
import { Icon, Card, Overline, Button, Chip, EmptyState } from '../../components/ui';
import { useCourierSession } from '../../context/CourierSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import PinEntrega from '../../components/PinEntrega';
import DetallePedido from '../../components/DetallePedido';
import { ROL_TRABAJO, fetchCourierDeliveries, updateRequestStatus, cancelRequest, serviceLabel, SERVICE_ICON } from '../../lib/serviceRequests';

const money = (n) => `$${Math.round(n || 0).toLocaleString('es-CO')}`;

const STATUS = {
  requested: { clave: 'solicitado', bg: 'var(--surface-container)', fg: 'var(--on-surface-variant)' },
  assigned: { clave: 'porRecoger', bg: 'var(--tertiary-container)', fg: 'var(--on-tertiary-container)' },
  picked_up: { clave: 'recogido', bg: 'var(--primary-container)', fg: 'var(--on-primary-container)' },
  in_progress: { clave: 'enCamino', bg: 'var(--primary-container)', fg: 'var(--on-primary-container)' },
  delivered: { clave: 'entregado', bg: 'var(--secondary-container)', fg: 'var(--on-secondary-container)' },
  cancelled: { clave: 'cancelado', bg: 'var(--error-container)', fg: 'var(--on-error-container)' },
};

const NEXT = { assigned: 'picked_up', picked_up: 'in_progress', in_progress: 'delivered' };
const CLAVE_SIGUIENTE = { assigned: 'marcarRecogido', picked_up: 'enCamino', in_progress: 'marcarEntregado' };
const NEXT_ICON = { assigned: 'inventory', picked_up: 'navigation', in_progress: 'task_alt' };

const FILTERS = [
  { id: 'activos', clave: 'activos', match: (s) => ['assigned', 'picked_up', 'in_progress'].includes(s) },
  { id: 'entregados', clave: 'entregados', match: (s) => s === 'delivered' },
  { id: 'todos', clave: 'todos', match: () => true },
];

function EntregasContent() {
  const { t } = useIdioma();
  const parte = usePartes();
  const { courierProfile, courierId, demoRequests, demoAdvance, demoCancel, tipoConductor } = useCourierSession();
  const { isDemo } = useAppMode();
  const [liveItems, setLiveItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('activos');
  const [pinPara, setPinPara] = useState(null);
  const [detalle, setDetalle] = useState(null);

  const load = () => {
    if (isDemo) return setLoading(false);
    if (!courierProfile?.id) return;
    fetchCourierDeliveries(courierProfile.id).then(setLiveItems).catch(() => setLiveItems([])).finally(() => setLoading(false));
  };
  useEffect(load, [courierProfile?.id, isDemo]);

  const items = isDemo ? demoRequests.filter((r) => r.courier_id === courierId) : liveItems;

  const advance = async (req) => {
    const next = NEXT[req.status];
    if (!next) return;
    // La entrega no se cierra sola: exige el PIN que dicta el cliente.
    if (next === 'delivered' && !isDemo) return setPinPara(req);
    if (isDemo) return demoAdvance(req.id, next);
    const { error } = await updateRequestStatus(req.id, next);
    if (!error) load();
  };

  const cancelar = async (req) => {
    if (!window.confirm('¿Seguro que deseas cancelar o destrabar este pedido? Volverás a estar disponible.')) return;
    if (isDemo) {
      demoCancel(req.id);
    } else {
      await cancelRequest(req.id, 'Cancelado / destrabado por conductor');
    }
    load();
  };

  const q = query.toLowerCase();
  const activeFilter = FILTERS.find((f) => f.id === filter);
  const list = items.filter((d) => activeFilter.match(d.status)).filter((d) =>
    !q || [d.pickup_address, d.dropoff_address, d.contact_name, d.tracking_code].some((v) => v?.toLowerCase().includes(q))
  );

  const rol = ROL_TRABAJO[tipoConductor] || ROL_TRABAJO.repartidor;
  const rolPro = useRol();
  const router = useRouter();
  const ACENTO = { taxi: '#c98a1e', placa_blanca: '#0f8a6d', repartidor: '#1B4F8F' };
  const acento = ACENTO[tipoConductor] || ACENTO.repartidor;
  const hoy = new Date().toDateString();
  const deHoy = items.filter((d) => d.status === 'delivered' && d.delivered_at && new Date(d.delivered_at).toDateString() === hoy);
  const gHoy = deHoy.reduce((s, d) => s + parte(d), 0);
  const cuenta = (f) => items.filter((d) => f.match(d.status)).length;

  return (
    <>
      <Pantalla>
        <Hero rol={rolPro} titulo={rol.titulo || t('entregas.titulo')} sub={new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} alto={30}>
          <KpisHero items={[{ v: cuenta(FILTERS[0]), l: 'En curso' }, { v: deHoy.length, l: rol.hoy || 'Hoy' }, { v: money(gHoy), l: 'Ganado hoy' }]} />
        </Hero>
        <div style={{ padding: '16px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 50, padding: '0 16px', borderRadius: 99, background: 'var(--surface-container)', marginBottom: 14 }}>
          <Icon name="search" size={20} color="var(--on-surface-variant)" />
          <input placeholder="Cliente, dirección o código" value={query} onChange={(e) => setQuery(e.target.value)} style={{ flex: 1, minWidth: 0, font: '600 14px Manrope,sans-serif' }} />
          {query && <button onClick={() => setQuery('')} style={{ display: 'flex' }}><Icon name="close" size={18} color="var(--on-surface-variant)" /></button>}
        </div>

        {/* Pestañas con conteo */}
        <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid var(--outline-variant)', marginBottom: 14 }}>
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button key={f.id} onClick={() => setFilter(f.id)} style={{ position: 'relative', padding: '0 0 11px', font: `${on ? 800 : 600} 14px Manrope,sans-serif`, color: on ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                {t(`entregas.${f.clave}`)} <span className="num" style={{ marginLeft: 4, padding: '1px 7px', borderRadius: 99, font: '800 11px Manrope,sans-serif', background: on ? acento : 'var(--surface-container)', color: on ? '#fff' : 'var(--on-surface-variant)' }}>{cuenta(f)}</span>
                {on && <span style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, borderRadius: 3, background: acento }} />}
              </button>
            );
          })}
        </div>

        {!loading && list.length === 0 && (
          <div style={{ textAlign: 'center', padding: '26px 20px 10px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rolPro.img} alt="" width={130} height={130} style={{ width: 130, height: 130, objectFit: 'contain', margin: '0 auto', display: 'block', filter: 'drop-shadow(0 14px 16px rgba(0,0,0,.2))', animation: 'dxFlota 4.6s ease-in-out infinite' }} />
            <div style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 10 }}>{filter === 'activos' ? t('entregas.sinActivas') : t('entregas.nadaAqui')}</div>
            <p style={{ font: '500 13.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', margin: '6px auto 18px', maxWidth: 270 }}>{filter === 'activos' ? t('entregas.sinActivasSub') : t('entregas.nadaAquiSub')}</p>
            {filter === 'activos' && (
              <button onClick={() => router.push('/home')} className="dx-toque" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 48, padding: '0 24px', borderRadius: 16, background: acento, color: '#fff', font: '800 14px Manrope,sans-serif', boxShadow: `0 10px 22px ${acento}44` }}>
                <Icon name="bolt" size={18} fill color="#fff" /> Conectarme
              </button>
            )}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {list.map((req, idx) => {
            const st = STATUS[req.status] || STATUS.requested;
            const enMarcha = ['assigned', 'picked_up', 'in_progress'].includes(req.status);
            return (
              <div
                key={req.id} onClick={() => setDetalle(req)}
                style={{ borderRadius: 22, background: 'var(--surface-lowest, var(--surface))', border: `1.5px solid ${enMarcha ? acento : 'var(--outline-variant)'}`, padding: 16, cursor: 'pointer', boxShadow: enMarcha ? `0 10px 26px ${acento}26` : 'none', animation: `dxSube .3s cubic-bezier(.2,.8,.2,1) ${Math.min(idx, 6) * 40}ms both` }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 46, height: 46, borderRadius: 15, background: `${acento}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name={SERVICE_ICON[req.service_type] || rol.icono} size={22} fill color={acento} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '800 15.5px Manrope,sans-serif', letterSpacing: '-.02em' }}>{serviceLabel(req.service_type)}</span>
                    <span className="num" style={{ display: 'block', font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>
                      #{req.tracking_code} · {new Date(req.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · {new Date(req.created_at).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: false })}
                    </span>
                  </span>
                  <span className="num" style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em' }}>{money(parte(req))}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '14px 0', padding: '12px 0', borderTop: '1px solid var(--outline-variant)', borderBottom: '1px solid var(--outline-variant)' }}>
                  <div style={{ display: 'flex', gap: 11, alignItems: 'center', font: '600 13px Manrope,sans-serif' }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', border: '3px solid #FF5A1F', flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.pickup_address}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 11, alignItems: 'center', font: '600 13px Manrope,sans-serif' }}>
                    <Icon name="flag" size={14} fill style={{ flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.dropoff_address}</span>
                  </div>
                </div>

                {(req.servicio_especial && req.servicio_especial !== 'ninguno') && (
                  <div style={{ marginBottom: 10, font: '700 11.5px Manrope,sans-serif', color: 'var(--tertiary)' }}>★ {req.servicio_especial === 'polarizado' ? 'Vidrios polarizados' : req.servicio_especial === 'bodega' ? 'Con bodega' : req.servicio_especial}</div>
                )}
                {(req.instrucciones_detalladas || req.description) && (
                  <div style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', font: '500 12.5px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginBottom: 12 }}>
                    {req.instrucciones_detalladas || req.description}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ whiteSpace: 'nowrap' }}><Chip bg={st.bg} color={st.fg}>{t(`entregas.${st.clave}`)}</Chip></span>
                  <span style={{ flex: 1 }} />
                  {enMarcha && (
                    <a onClick={(e) => e.stopPropagation()} href={urlNavegar(req, req.status === 'assigned' ? 'pickup' : 'dropoff')} target="_blank" rel="noreferrer" style={{ height: 40, padding: '0 14px', borderRadius: 13, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--on-surface)', font: '800 12.5px Manrope,sans-serif' }}>
                      <Icon name="navigation" size={17} fill /> Navegar
                    </a>
                  )}
                  {req.contact_phone && enMarcha && (
                    <a onClick={(e) => e.stopPropagation()} href={`tel:${req.contact_phone}`} aria-label="Llamar" style={{ width: 40, height: 40, borderRadius: 13, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--on-surface)' }}>
                      <Icon name="call" size={18} fill />
                    </a>
                  )}
                </div>
                {NEXT[req.status] && (
                  <button onClick={(e) => { e.stopPropagation(); advance(req); }} className="dx-toque" style={{ width: '100%', height: 50, marginTop: 12, borderRadius: 16, background: acento, color: '#fff', font: '800 14.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: `0 10px 22px ${acento}44` }}>
                    <Icon name={NEXT_ICON[req.status]} size={19} fill color="#fff" />
                    {t(`entregas.${CLAVE_SIGUIENTE[req.status]}`)}
                  </button>
                )}
                {enMarcha && (
                  <button
                    onClick={(e) => { e.stopPropagation(); cancelar(req); }}
                    className="dx-toque"
                    style={{
                      width: '100%', height: 38, marginTop: 8, borderRadius: 13,
                      border: '1px solid rgba(239, 68, 68, 0.4)', background: 'transparent',
                      color: '#ef4444', font: '700 12px Manrope,sans-serif',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    <Icon name="cancel" size={16} color="#ef4444" /> Cancelar / Destrabar servicio de prueba
                  </button>
                )}
              </div>
            );
          })}
        </div>
        </div>
      </Pantalla>

      <DetallePedido pedido={detalle} onClose={() => setDetalle(null)} />

      {pinPara && (
        <PinEntrega
          request={pinPara}
          onClose={() => setPinPara(null)}
          onConfirmado={() => { setPinPara(null); load(); }}
          onCancelado={() => { setPinPara(null); load(); }}
        />
      )}

      <BottomNav badges={{ '/entregas': items.filter((d) => ['assigned', 'picked_up', 'in_progress'].includes(d.status)).length }} />
    </>
  );
}

export default function EntregasPage() {
  return <RequireSession><EntregasContent /></RequireSession>;
}
