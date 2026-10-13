'use client';

import { useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { useIdioma } from '../../context/IdiomaProvider';
import { Icon, Card, Overline, Button, Chip, EmptyState } from '../../components/ui';
import { useCourierSession } from '../../context/CourierSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import PinEntrega from '../../components/PinEntrega';
import DetallePedido from '../../components/DetallePedido';
import { ROL_TRABAJO, fetchCourierDeliveries, updateRequestStatus, serviceLabel, SERVICE_ICON } from '../../lib/serviceRequests';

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
  const { courierProfile, courierId, demoRequests, demoAdvance, tipoConductor } = useCourierSession();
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

  const q = query.toLowerCase();
  const activeFilter = FILTERS.find((f) => f.id === filter);
  const list = items.filter((d) => activeFilter.match(d.status)).filter((d) =>
    !q || [d.pickup_address, d.dropoff_address, d.contact_name, d.tracking_code].some((v) => v?.toLowerCase().includes(q))
  );

  const rol = ROL_TRABAJO[tipoConductor] || ROL_TRABAJO.repartidor;
  const ACENTO = { taxi: '#c98a1e', placa_blanca: '#0f8a6d', repartidor: '#1B4F8F' };
  const acento = ACENTO[tipoConductor] || ACENTO.repartidor;
  const hoy = new Date().toDateString();
  const deHoy = items.filter((d) => d.status === 'delivered' && d.delivered_at && new Date(d.delivered_at).toDateString() === hoy);
  const gHoy = deHoy.reduce((s, d) => s + Number(d.price || 0) + Number(d.tip || 0), 0);
  const cuenta = (f) => items.filter((d) => f.match(d.status)).length;

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', background: 'var(--surface)', padding: '18px 16px 96px' }}>
        {/* Cabecera estilo panel: título, resumen del día y búsqueda */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ font: '800 28px Manrope,sans-serif', letterSpacing: '-.04em' }}>{rol.titulo || t('entregas.titulo')}</span>
          <span style={{ font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>{new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginBottom: 16 }}>
          {[
            { v: cuenta(FILTERS[0]), l: 'En curso', c: acento },
            { v: deHoy.length, l: rol.hoy || 'Hoy', c: 'var(--on-surface)' },
            { v: money(gHoy), l: 'Ganado hoy', c: 'var(--on-surface)' },
          ].map((k) => (
            <div key={k.l} style={{ padding: '13px 12px', borderRadius: 18, background: 'var(--surface-container)' }}>
              <div className="num" style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em', color: k.c, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.v}</div>
              <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 3 }}>{k.l}</div>
            </div>
          ))}
        </div>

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
          <EmptyState
            icon="receipt_long"
            title={filter === 'activos' ? t('entregas.sinActivas') : t('entregas.nadaAqui')}
            body={filter === 'activos' ? t('entregas.sinActivasSub') : t('entregas.nadaAquiSub')}
          />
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
                      #{req.tracking_code} · {new Date(req.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · {new Date(req.created_at).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </span>
                  <span className="num" style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em' }}>{money(req.price)}</span>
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
                  <Chip bg={st.bg} color={st.fg}>{t(`entregas.${st.clave}`)}</Chip>
                  <span style={{ flex: 1 }} />
                  {req.contact_phone && enMarcha && (
                    <a onClick={(e) => e.stopPropagation()} href={`tel:${req.contact_phone}`} aria-label="Llamar" style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--on-surface)' }}>
                      <Icon name="call" size={19} fill />
                    </a>
                  )}
                  {NEXT[req.status] && (
                    <button onClick={(e) => { e.stopPropagation(); advance(req); }} className="dx-toque" style={{ height: 42, padding: '0 18px', borderRadius: 14, background: acento, color: '#fff', font: '800 13px Manrope,sans-serif', display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Icon name={NEXT_ICON[req.status]} size={17} fill color="#fff" />
                      {t(`entregas.${CLAVE_SIGUIENTE[req.status]}`)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <DetallePedido pedido={detalle} onClose={() => setDetalle(null)} />

      {pinPara && (
        <PinEntrega
          request={pinPara}
          onClose={() => setPinPara(null)}
          onConfirmado={() => { setPinPara(null); load(); }}
        />
      )}

      <BottomNav badges={{ '/entregas': items.filter((d) => ['assigned', 'picked_up', 'in_progress'].includes(d.status)).length }} />
    </>
  );
}

export default function EntregasPage() {
  return <RequireSession><EntregasContent /></RequireSession>;
}
