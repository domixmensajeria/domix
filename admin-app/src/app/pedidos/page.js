'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import TopBar from '../../components/TopBar';
import GuiaSeccion from '../../components/GuiaSeccion';
import MapView from '../../components/MapView';
import { Icon, Card, Overline, Button, Chip, Field, Spinner, EmptyState } from '../../components/ui';
import { useOps } from '../../context/OpsProvider';
import { SERVICE_LABELS, SERVICE_ICON, STATUS_META, BOARD_COLUMNS, OPEN_STATUSES, fetchDeliveryPin } from '../../lib/ops';
import { money, quote, etaMinutes } from '../../lib/pricing';
import { routeBetween } from '../../lib/geo';
import { usePct } from '../../lib/pct';

const NEXT = { requested: 'assigned', assigned: 'picked_up', picked_up: 'in_progress', in_progress: 'delivered' };
const NEXT_LABEL = { assigned: 'Recoger pedido', picked_up: 'En camino', in_progress: 'Entregar' };

const SERVICE_THEMES = {
  mensajeria: { bg: 'rgba(34, 197, 94, 0.12)', border: 'rgba(34, 197, 94, 0.25)', color: '#16a34a', icon: 'mail' },
  encomienda: { bg: 'rgba(14, 165, 233, 0.12)', border: 'rgba(14, 165, 233, 0.25)', color: '#0284c7', icon: 'inventory_2' },
  domicilio: { bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.25)', color: '#d97706', icon: 'moped' },
  mandado: { bg: 'rgba(168, 85, 247, 0.12)', border: 'rgba(168, 85, 247, 0.25)', color: '#9333ea', icon: 'shopping_bag' },
  taxi: { bg: 'rgba(234, 179, 8, 0.15)', border: 'rgba(234, 179, 8, 0.3)', color: '#ca8a04', icon: 'local_taxi' },
  placa_blanca: { bg: 'rgba(99, 102, 241, 0.12)', border: 'rgba(99, 102, 241, 0.25)', color: '#4f46e5', icon: 'airport_shuttle' },
  intermunicipal_encomienda: { bg: 'rgba(20, 184, 166, 0.12)', border: 'rgba(20, 184, 166, 0.25)', color: '#0d9488', icon: 'local_shipping' },
};

function minutesAgo(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}

function formatMinutes(m) {
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

/* =====================================================================
   FICHA DE PEDIDO ULTRA PRO (Apple Glassmorphism + Material 3 + Notion)
   ===================================================================== */
function ProOrderCard({ req, couriers, onAssign, onAdvance, onOpen }) {
  const [copiado, setCopiado] = useState(false);
  const courier = couriers.find((c) => c.id === req.courier_id);
  const minutos = minutesAgo(req.created_at);
  const tarde = req.status === 'requested' && minutos > 8;
  const nuevo = minutos < 2;

  const stheme = SERVICE_THEMES[req.service_type] || SERVICE_THEMES.encomienda;
  const telClean = req.contact_phone ? String(req.contact_phone).replace(/\D/g, '').slice(-10) : '';

  const copiarCodigo = (e) => {
    e.stopPropagation();
    if (req.tracking_code) {
      navigator.clipboard?.writeText(req.tracking_code);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    }
  };

  return (
    <div
      onClick={() => onOpen(req)}
      className="dx-pro-card"
      data-turbo={req.turbo ? 'si' : 'no'}
      data-tarde={tarde ? 'si' : 'no'}
      style={{
        position: 'relative',
        cursor: 'pointer',
        padding: '16px',
        borderRadius: '20px',
        background: req.turbo
          ? 'linear-gradient(145deg, rgba(255,247,237,0.85) 0%, rgba(255,255,255,0.7) 100%)'
          : 'var(--card-bg, rgba(255, 255, 255, 0.82))',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: req.turbo
          ? '1.5px solid rgba(249, 115, 22, 0.4)'
          : tarde
          ? '1.5px solid rgba(239, 68, 68, 0.5)'
          : '1px solid var(--card-border, rgba(255, 255, 255, 0.65))',
        boxShadow: req.turbo
          ? '0 12px 28px -6px rgba(249, 115, 22, 0.18), 0 4px 10px rgba(0,0,0,0.03)'
          : '0 8px 24px -6px rgba(15, 23, 42, 0.06), 0 2px 6px rgba(0,0,0,0.02)',
        transition: 'all 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Barra superior de la tarjeta */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: stheme.bg,
              border: `1px solid ${stheme.border}`,
              color: stheme.color,
              flex: 'none',
            }}
          >
            <Icon name={SERVICE_ICON[req.service_type] || stheme.icon} size={17} />
          </span>

          <div style={{ minWidth: 0 }}>
            <span style={{ display: 'block', font: '800 13px Manrope, sans-serif', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {SERVICE_LABELS[req.service_type] || req.service_type}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {req.turbo && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                height: 22,
                padding: '0 8px',
                borderRadius: 99,
                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                color: '#fff',
                font: '800 10px Manrope, sans-serif',
                letterSpacing: '0.04em',
                boxShadow: '0 2px 8px rgba(234, 88, 12, 0.35)',
              }}
            >
              <Icon name="bolt" size={12} fill color="#fff" /> TURBO
            </span>
          )}

          <button
            type="button"
            onClick={copiarCodigo}
            title="Copiar código de seguimiento"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              height: 22,
              padding: '0 7px',
              borderRadius: 7,
              background: copiado ? 'rgba(34, 197, 94, 0.15)' : 'var(--sf, rgba(0,0,0,0.04))',
              border: `1px solid ${copiado ? 'rgba(34, 197, 94, 0.3)' : 'transparent'}`,
              color: copiado ? '#16a34a' : 'var(--mu, #64748b)',
              font: "700 10.5px 'IBM Plex Mono', monospace",
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Icon name={copiado ? 'check' : 'tag'} size={11} />
            <span>{copiado ? 'Copiado' : `#${String(req.tracking_code || '').slice(0, 8)}`}</span>
          </button>
        </div>
      </div>

      {/* Indicador de urgencia / tiempo transcurrido */}
      {tarde && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 10px',
            borderRadius: 8,
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            color: '#dc2626',
            font: '700 11.5px Manrope, sans-serif',
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#dc2626', animation: 'dxLate 1.5s infinite' }} />
          <span>Demorado ({formatMinutes(minutos)} esperando)</span>
        </div>
      )}

      {/* Recorrido con timeline visual */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          padding: '10px 12px',
          borderRadius: 14,
          background: 'var(--sf, rgba(248, 250, 252, 0.8))',
          border: '1px solid var(--bd2, rgba(226, 232, 240, 0.7))',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 'none', paddingTop: 3 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0f172a', border: '1.5px solid #fff', boxShadow: '0 0 0 1px #cbd5e1' }} />
          <span style={{ width: 1.5, flex: 1, minHeight: 18, background: 'repeating-linear-gradient(to bottom, #94a3b8 0, #94a3b8 3px, transparent 3px, transparent 6px)', margin: '2px 0' }} />
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a', border: '1.5px solid #fff', boxShadow: '0 0 0 1px #86efac' }} />
        </div>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Recogida</span>
            <span style={{ display: 'block', font: '600 12px/1.3 Manrope, sans-serif', color: 'var(--tx, #1e293b)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {req.pickup_address || 'Punto por definir'}
            </span>
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Entrega</span>
            <span style={{ display: 'block', font: '600 12px/1.3 Manrope, sans-serif', color: 'var(--tx, #1e293b)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {req.dropoff_address || 'Destino por definir'}
            </span>
          </div>
        </div>
      </div>

      {/* Datos del Cliente y Botones Rápidos */}
      {(req.contact_name || req.contact_phone) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11.5 }}>
          <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Icon name="person" size={14} color="var(--mu, #64748b)" />
            <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {req.contact_name || 'Cliente'}
            </span>
          </div>

          {telClean && (
            <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
              <a
                href={`tel:${telClean}`}
                title={`Llamar a ${req.contact_name || 'cliente'}`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="call" size={13} fill />
              </a>
              <a
                href={`https://wa.me/57${telClean}`}
                target="_blank"
                rel="noreferrer"
                title="Abrir WhatsApp"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: 'rgba(34, 197, 94, 0.12)',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="chat" size={13} fill />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Separador sutil */}
      <div style={{ height: 1, background: 'var(--bd2, rgba(226, 232, 240, 0.8))', margin: '2px 0' }} />

      {/* Pie: Tarifa y Asignación / Avance */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu, #64748b)', textTransform: 'uppercase' }}>Tarifa</span>
          <span className="num" style={{ font: "800 17px/1 'IBM Plex Mono', monospace", color: 'var(--tx, #0f172a)', letterSpacing: '-0.02em' }}>
            {money(req.price)}
          </span>
        </div>

        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', minWidth: 0 }}>
          {req.status === 'requested' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 12,
                background: 'rgba(249, 115, 22, 0.08)',
                border: '1px solid rgba(249, 115, 22, 0.3)',
                color: '#c2410c',
                maxWidth: '100%',
              }}
            >
              <Icon name="person_search" size={15} color="#ea580c" />
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) onAssign(req.id, e.target.value);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#9a3412',
                  cursor: 'pointer',
                  maxWidth: 130,
                  outline: 'none',
                }}
              >
                <option value="">Asignar conductor…</option>
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first_name} {c.last_name || ''} ({c.status === 'online' ? '🟢 Libre' : c.status === 'busy' ? '🔵 Ocupado' : '⚪ Offline'})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 8px',
                  borderRadius: 10,
                  background: 'var(--sf, rgba(0,0,0,0.04))',
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: '#0f172a',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                >
                  {(courier?.first_name?.[0] || 'D').toUpperCase()}
                </span>
                <span style={{ maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {courier ? courier.first_name : 'Asignado'}
                </span>
              </div>

              {NEXT[req.status] && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdvance(req.id, NEXT[req.status]);
                  }}
                  style={{
                    height: 32,
                    padding: '0 10px',
                    borderRadius: 10,
                    background: 'var(--primary, #0f172a)',
                    color: '#fff',
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{NEXT_LABEL[req.status] || 'Avanzar'}</span>
                  <Icon name="arrow_forward" size={13} color="#fff" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   DETALLE LATERAL CON MAPA (Apple Glassmorphic Drawer)
   ===================================================================== */
function OrderDrawer({ req, couriers, onClose, onAdvance }) {
  const pct = usePct();
  const [route, setRoute] = useState([]);
  const pickup = req.pickup_point || (req.pickup_lat != null ? { lat: req.pickup_lat, lon: req.pickup_lon } : null);
  const dropoff = req.dropoff_point || (req.dropoff_lat != null ? { lat: req.dropoff_lat, lon: req.dropoff_lon } : null);
  const courier = couriers.find((c) => c.id === req.courier_id);

  useEffect(() => {
    let alive = true;
    if (!pickup || !dropoff) return;
    routeBetween(pickup, dropoff).then((r) => alive && setRoute(r.coords));
    return () => { alive = false; };
  }, [req.id]);

  const st = STATUS_META[req.status] || STATUS_META.requested;
  const [pin, setPin] = useState(null);
  const verPin = async () => setPin(await fetchDeliveryPin(req.id) || '----');

  const parteRepartidor = Math.round(Number(req.price || 0) * pct(req.service_type) / 100);
  const parteDomix = Math.round(Number(req.price || 0)) - parteRepartidor;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 600,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        justifyContent: 'flex-end',
        animation: 'dxFadeIn 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(500px, 100%)',
          height: '100%',
          overflowY: 'auto',
          background: 'var(--surface, #ffffff)',
          boxShadow: '-10px 0 40px rgba(0,0,0,0.18)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'dxDrawer 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        {/* Cabecera Glassmorphic */}
        <div
          style={{
            padding: '24px 24px 20px',
            background: req.turbo
              ? 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)'
              : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.8 }}>
                {SERVICE_LABELS[req.service_type] || req.service_type}
              </span>
              <h2 style={{ font: "800 28px/1.1 'IBM Plex Mono', monospace", marginTop: 6, letterSpacing: '0.02em' }}>
                #{req.tracking_code || 'SIN-CODIGO'}
              </h2>
            </div>
            <button
              aria-label="Cerrar"
              onClick={onClose}
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Icon name="close" size={20} color="#fff" />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 16 }}>
            <span style={{ font: "800 32px 'IBM Plex Mono', monospace" }}>{money(req.price)}</span>
            {req.distance_km > 0 && (
              <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.85 }}>
                {Number(req.distance_km).toFixed(1)} km · ETA {req.eta_minutes || 20} min
              </span>
            )}
          </div>
        </div>

        {/* Cuerpo del Detalle */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* PIN de Entrega */}
          {OPEN_STATUSES.includes(req.status) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 16px',
                borderRadius: 16,
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
              }}
            >
              <Icon name="verified_user" size={22} color="#2563eb" fill />
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', font: '800 13px Manrope, sans-serif', color: '#1e3a8a' }}>PIN de Seguridad para Entrega</span>
                <span style={{ display: 'block', fontSize: 11, color: '#475569', marginTop: 2 }}>
                  Entréguelo solo al momento de la recepción física
                </span>
              </div>
              {pin ? (
                <span className="num" style={{ font: "800 24px 'IBM Plex Mono', monospace", color: '#1d4ed8', letterSpacing: '0.12em' }}>{pin}</span>
              ) : (
                <Button variant="outline" onClick={verPin} style={{ height: 34, fontSize: 12 }}>Revelar PIN</Button>
              )}
            </div>
          )}

          {/* Mapa Leaflet interactivo */}
          {(pickup || dropoff) && (
            <div style={{ borderRadius: 18, overflow: 'hidden', border: '1px solid var(--bd2, rgba(0,0,0,0.08))' }}>
              <MapView
                height={220}
                pickup={pickup}
                dropoff={dropoff}
                courier={courier?.lat != null ? { lat: courier.lat, lon: courier.lon } : null}
                route={route}
              />
            </div>
          )}

          {/* Desglose Financiero 70/30 */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 16,
              background: 'var(--sf, rgba(0,0,0,0.03))',
              border: '1px solid var(--bd2, rgba(0,0,0,0.08))',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', marginBottom: 8 }}>
              Reparto de Ganancias (70 / 30)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(34, 197, 94, 0.1)', color: '#15803d' }}>
                <div style={{ fontSize: 11, fontWeight: 700 }}>Conductor (70%)</div>
                <div style={{ font: "800 18px 'IBM Plex Mono', monospace", marginTop: 2 }}>{money(parteRepartidor)}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(59, 130, 246, 0.1)', color: '#1d4ed8' }}>
                <div style={{ fontSize: 11, fontWeight: 700 }}>Domix (30%)</div>
                <div style={{ font: "800 18px 'IBM Plex Mono', monospace", marginTop: 2 }}>{money(parteDomix)}</div>
              </div>
            </div>
          </div>

          {/* Datos del Cliente */}
          <div style={{ padding: '16px', borderRadius: 16, background: 'var(--sf, rgba(0,0,0,0.03))', border: '1px solid var(--bd2, rgba(0,0,0,0.08))' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', marginBottom: 10 }}>
              Datos del Solicitante
            </div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>{req.contact_name || 'Cliente sin registrar'}</div>
            <div style={{ fontSize: 13, color: 'var(--mu, #64748b)', marginTop: 2 }}>{req.contact_phone || 'Sin teléfono'}</div>

            {req.contact_phone && (
              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                <a
                  href={`tel:${String(req.contact_phone).replace(/\D/g, '')}`}
                  style={{
                    flex: 1,
                    height: 38,
                    borderRadius: 10,
                    background: '#0f172a',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  <Icon name="call" size={15} fill color="#fff" /> Llamar
                </a>
                <a
                  href={`https://wa.me/57${String(req.contact_phone).replace(/\D/g, '').slice(-10)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    height: 38,
                    borderRadius: 10,
                    background: '#16a34a',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  <Icon name="chat" size={15} fill color="#fff" /> WhatsApp
                </a>
              </div>
            )}
          </div>

          {/* Instrucciones Detalladas si existen */}
          {(req.instrucciones_detalladas || req.description) && (
            <div style={{ padding: '16px', borderRadius: 16, background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309', textTransform: 'uppercase', marginBottom: 6 }}>
                Instrucciones del Pedido
              </div>
              <div style={{ fontSize: 13.5, lineHeight: 1.5, color: '#78350f', whiteSpace: 'pre-line', fontWeight: 600 }}>
                {req.instrucciones_detalladas || req.description}
              </div>
            </div>
          )}

          {/* Botón de Acción Principal en Drawer */}
          {NEXT[req.status] && req.status !== 'requested' && (
            <Button
              full
              icon="arrow_forward"
              onClick={() => {
                onAdvance(req.id, NEXT[req.status]);
                onClose();
              }}
              style={{ height: 48, fontSize: 15 }}
            >
              Avanzar estado a: {NEXT_LABEL[req.status]}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   NUEVO PEDIDO MODAL (Apple Glassmorphic Form)
   ===================================================================== */
function NuevoPedidoModal({ onClose, onCreate, rules }) {
  const pct = usePct();
  const [form, setForm] = useState({
    service_type: 'mensajeria',
    contact_name: '',
    contact_phone: '',
    pickup_address: '',
    dropoff_address: '',
    distance_km: 3,
    turbo: false,
    servicio_especial: 'ninguno',
    instrucciones_detalladas: '',
    precio_personalizado: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const q = quote({ distanceKm: Number(form.distance_km) || 0, serviceType: form.service_type, turbo: form.turbo, rules });
  const precioSistema = q.total;
  const precioFinal = form.precio_personalizado !== '' && !isNaN(Number(form.precio_personalizado))
    ? Number(form.precio_personalizado)
    : precioSistema;

  const parteRepartidor = Math.round(precioFinal * pct(form.service_type) / 100);
  const parteDomix = Math.round(precioFinal) - parteRepartidor;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await onCreate({
      service_type: form.service_type,
      contact_name: form.contact_name,
      contact_phone: form.contact_phone,
      pickup_address: form.pickup_address,
      dropoff_address: form.dropoff_address,
      distance_km: Number(form.distance_km) || 3,
      turbo: form.turbo,
      servicio_especial: form.servicio_especial,
      instrucciones_detalladas: form.instrucciones_detalladas,
      price: precioFinal,
    });
    setBusy(false);
    if (err) return setError(err.message || 'No se pudo crear el servicio.');
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 550,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <Card
        elevation={4}
        style={{
          width: 'min(580px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 26,
          borderRadius: 24,
          background: 'var(--surface, #ffffff)',
          border: '1px solid rgba(255, 255, 255, 0.4)',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h3 style={{ font: '800 20px Manrope, sans-serif', letterSpacing: '-0.02em' }}>Crear Pedido Manual</h3>
            <p style={{ font: '500 12.5px Manrope, sans-serif', color: 'var(--mu, #64748b)', marginTop: 2 }}>
              Despacho inmediato para pedidos por WhatsApp o llamada
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'var(--sf, rgba(0,0,0,0.05))',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <Field label="Tipo de Servicio">
              <select value={form.service_type} onChange={set('service_type')}>
                {Object.keys(SERVICE_LABELS).map((k) => (
                  <option key={k} value={k}>{SERVICE_LABELS[k]}</option>
                ))}
              </select>
            </Field>

            <Field label="Prioridad">
              <select value={form.turbo ? 'turbo' : 'normal'} onChange={(e) => setForm({ ...form, turbo: e.target.value === 'turbo' })}>
                <option value="normal">Estándar</option>
                <option value="turbo">⚡ Domix Turbo (Prioritario)</option>
              </select>
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <Field label="Nombre del Cliente">
              <input required placeholder="Ej: Diana Hurtado" value={form.contact_name} onChange={set('contact_name')} />
            </Field>
            <Field label="Celular / WhatsApp">
              <input required placeholder="Ej: 3151234567" value={form.contact_phone} onChange={set('contact_phone')} />
            </Field>
          </div>

          <Field label="Punto de Recogida (Origen)">
            <input required placeholder="Ej: Droguería San Jorge, Centro" value={form.pickup_address} onChange={set('pickup_address')} />
          </Field>

          <Field label="Punto de Entrega (Destino)">
            <input required placeholder="Ej: Cra 4 # 5-20 Bellavista" value={form.dropoff_address} onChange={set('dropoff_address')} />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <Field label="Distancia Estimada (km)">
              <input type="number" min="0.5" max="35" step="0.5" value={form.distance_km} onChange={set('distance_km')} />
            </Field>

            <Field label="Tarifa Personalizada ($ COP)">
              <input type="number" step="500" placeholder={String(precioSistema)} value={form.precio_personalizado} onChange={set('precio_personalizado')} />
            </Field>
          </div>

          {/* Liquidación 70/30 en vivo */}
          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#166534' }}>REPARTO DEL VALOR</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#15803d' }}>
                Conductor 70%: {money(parteRepartidor)} · Domix 30%: {money(parteDomix)}
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu, #64748b)' }}>TOTAL</span>
              <span style={{ font: "800 20px 'IBM Plex Mono', monospace", color: '#0f172a' }}>{money(precioFinal)}</span>
            </div>
          </div>

          <Field label="Instrucciones del Pedido (Opcional)">
            <textarea
              rows={2}
              placeholder="Detalle de paquetes, referencias o instrucciones especiales..."
              value={form.instrucciones_detalladas}
              onChange={set('instrucciones_detalladas')}
              style={{ width: '100%', padding: 10, borderRadius: 10, background: 'var(--sf, rgba(0,0,0,0.03))', border: '1px solid var(--bd2, rgba(0,0,0,0.1))', resize: 'none' }}
            />
          </Field>

          {error && <div style={{ color: 'var(--red, #ef4444)', fontSize: 12.5, fontWeight: 700 }}>{error}</div>}

          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <Button full variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button full type="submit" disabled={busy}>{busy ? 'Creando…' : 'Crear y Despachar'}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* =====================================================================
   TABLA NOTION-STYLE PARA VISTA ALTERNATIVA
   ===================================================================== */
function NotionTableView({ requests, couriers, onAssign, onAdvance, onOpen }) {
  return (
    <div
      style={{
        borderRadius: 20,
        overflow: 'hidden',
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--bd2, rgba(226, 232, 240, 0.8))',
        boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
      }}
    >
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--sf, rgba(248, 250, 252, 0.9))', borderBottom: '1px solid var(--bd2, rgba(226, 232, 240, 0.9))' }}>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>CÓDIGO</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>SERVICIO</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>ESTADO</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>CLIENTE</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>ORIGEN ➔ DESTINO</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>CONDUCTOR</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>TARIFA</th>
              <th style={{ padding: '14px 18px', fontWeight: 800, fontSize: 11, color: 'var(--mu, #64748b)', letterSpacing: '0.04em' }}>ACCIÓN</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r, i) => {
              const courier = couriers.find((c) => c.id === r.courier_id);
              const st = STATUS_META[r.status] || STATUS_META.requested;
              const stheme = SERVICE_THEMES[r.service_type] || SERVICE_THEMES.encomienda;

              return (
                <tr
                  key={r.id}
                  onClick={() => onOpen(r)}
                  style={{
                    borderBottom: '1px solid var(--bd2, rgba(226, 232, 240, 0.6))',
                    cursor: 'pointer',
                    background: i % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.015)',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.04)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.015)')}
                >
                  <td style={{ padding: '14px 18px', font: "700 12px 'IBM Plex Mono', monospace" }}>
                    #{String(r.tracking_code || '').slice(0, 8)}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 9px', borderRadius: 8, background: stheme.bg, color: stheme.color, fontWeight: 700, fontSize: 12 }}>
                      <Icon name={SERVICE_ICON[r.service_type] || stheme.icon} size={14} />
                      {SERVICE_LABELS[r.service_type] || r.service_type}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 99, background: st.bg, color: st.fg, fontWeight: 800, fontSize: 11 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                      {st.label}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', fontWeight: 600 }}>
                    <div>{r.contact_name || 'Cliente'}</div>
                    <div style={{ fontSize: 11, color: 'var(--mu, #64748b)' }}>{r.contact_phone}</div>
                  </td>
                  <td style={{ padding: '14px 18px', maxWidth: 220 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>{r.pickup_address}</div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11.5, color: 'var(--mu, #64748b)' }}>➔ {r.dropoff_address}</div>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    {courier ? (
                      <span style={{ fontWeight: 700 }}>{courier.first_name} {courier.last_name || ''}</span>
                    ) : (
                      <span style={{ color: '#d97706', fontWeight: 700, fontSize: 12 }}>Sin asignar</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 18px', font: "800 14px 'IBM Plex Mono', monospace" }}>
                    {money(r.price)}
                  </td>
                  <td style={{ padding: '14px 18px' }} onClick={(e) => e.stopPropagation()}>
                    {r.status === 'requested' ? (
                      <select
                        defaultValue=""
                        onChange={(e) => { if (e.target.value) onAssign(r.id, e.target.value); }}
                        style={{ padding: '5px 8px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, background: 'rgba(249,115,22,0.1)', color: '#c2410c', border: 'none' }}
                      >
                        <option value="">Asignar…</option>
                        {couriers.map((c) => (
                          <option key={c.id} value={c.id}>{c.first_name}</option>
                        ))}
                      </select>
                    ) : NEXT[r.status] ? (
                      <button
                        onClick={() => onAdvance(r.id, NEXT[r.status])}
                        style={{ padding: '5px 10px', borderRadius: 8, background: '#0f172a', color: '#fff', border: 'none', fontWeight: 700, fontSize: 11.5, cursor: 'pointer' }}
                      >
                        {NEXT_LABEL[r.status]}
                      </button>
                    ) : (
                      <span style={{ color: '#16a34a', fontWeight: 800, fontSize: 11.5 }}>✓ Completado</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =====================================================================
   PÁGINA PRINCIPAL DE PEDIDOS EN VIVO
   ===================================================================== */
function PedidosContent() {
  const params = useSearchParams();
  const { requests, couriers, loading, assign, advance, createRequest, effectiveRules } = useOps();

  const [nuevo, setNuevo] = useState(params.get('nuevo') === '1');
  const [detail, setDetail] = useState(null);
  const [query, setQuery] = useState('');
  const [vista, setVista] = useState('kanban'); // 'kanban' | 'table'
  const [filtroServicio, setFiltroServicio] = useState('todos');

  const q = query.toLowerCase();

  // Filtrado reactivo de pedidos
  const visibles = useMemo(() => {
    return requests.filter((r) => {
      const coincideTexto = !q || [
        r.contact_name,
        r.contact_phone,
        r.pickup_address,
        r.dropoff_address,
        r.tracking_code,
      ].some((v) => v?.toLowerCase().includes(q));

      const coincideServicio = filtroServicio === 'todos'
        ? true
        : filtroServicio === 'turbo'
        ? Boolean(r.turbo)
        : r.service_type === filtroServicio;

      return coincideTexto && coincideServicio;
    });
  }, [requests, q, filtroServicio]);

  // Métricas rápidas en vivo
  const sinAsignar = useMemo(() => visibles.filter((r) => r.status === 'requested'), [visibles]);
  const enCurso = useMemo(() => visibles.filter((r) => OPEN_STATUSES.includes(r.status)), [visibles]);
  const enRuta = useMemo(() => visibles.filter((r) => r.status === 'in_progress'), [visibles]);
  const libres = useMemo(() => couriers.filter((c) => c.status === 'online'), [couriers]);
  const entregadosHoy = useMemo(() => {
    const hoy = new Date().toDateString();
    return requests.filter((r) => r.status === 'delivered' && r.delivered_at && new Date(r.delivered_at).toDateString() === hoy);
  }, [requests]);

  return (
    <>
      <TopBar
        title="Pedidos en vivo"
        subtitle="Centro de operaciones y despacho en tiempo real con tecnología Apple & Notion Style"
        actions={
          <Button icon="add" onClick={() => setNuevo(true)} style={{ height: 44, borderRadius: 12 }}>
            Nuevo pedido
          </Button>
        }
      />

      <div className="dx-content sb" style={{ animation: 'trFade 0.3s ease' }}>
        <GuiaSeccion
          id="pedidos"
          tono="orange"
          titulo="Tablero de Despacho Operativo"
          frase="Monitorea, asigna y avanza el flujo de pedidos de Buenaventura. Todo en sincronización atómica en vivo."
          puntos={[
            { i: 'bolt', t: 'Tiempo Real', s: 'Actualización automática' },
            { i: 'view_kanban', t: 'Vistas Flexibles', s: 'Kanban o Tabla Notion' },
            { i: 'phone_in_talk', t: 'Contacto 1-Click', s: 'Llamar y WhatsApp directo' },
          ]}
        />

        {nuevo && <NuevoPedidoModal rules={effectiveRules} onClose={() => setNuevo(false)} onCreate={createRequest} />}

        {/* ==============================================================
            BARRA DE KPI Y CONTROL OPERATIVO ULTRA PRO (Glassmorphic)
           ============================================================== */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 18px',
            borderRadius: 20,
            background: 'var(--surface-container, rgba(255,255,255,0.7))',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--bd2, rgba(255,255,255,0.6))',
            boxShadow: '0 8px 30px rgba(0,0,0,0.04)',
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          {/* Pulso de Estado EN VIVO */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 99,
                background: 'rgba(34, 197, 94, 0.12)',
                color: '#16a34a',
                fontWeight: 800,
                fontSize: 11.5,
                letterSpacing: '0.04em',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', animation: 'dxLate 1.4s infinite' }} />
              EN VIVO
            </span>

            <div style={{ height: 16, width: 1, background: 'var(--bd2, #cbd5e1)' }} />

            {/* Micro KPIs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, fontWeight: 700, flexWrap: 'wrap' }}>
              <span>
                <b style={{ color: '#ea580c' }}>{sinAsignar.length}</b> en cola
              </span>
              <span>
                <b style={{ color: '#2563eb' }}>{enRuta.length}</b> en ruta
              </span>
              <span>
                <b style={{ color: '#16a34a' }}>{libres.length}</b> libres
              </span>
              <span>
                <b style={{ color: 'var(--tx, #0f172a)' }}>{entregadosHoy.length}</b> hoy
              </span>
            </div>
          </div>

          {/* Selector de Vista: Kanban vs Notion Table */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--sf, rgba(0,0,0,0.05))', padding: 3, borderRadius: 12, flexWrap: 'nowrap' }}>
            <button
              type="button"
              onClick={() => setVista('kanban')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 9,
                border: 'none',
                background: vista === 'kanban' ? 'var(--surface, #ffffff)' : 'transparent',
                color: vista === 'kanban' ? 'var(--tx, #0f172a)' : 'var(--mu, #64748b)',
                boxShadow: vista === 'kanban' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                font: '700 12px Manrope, sans-serif',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon name="view_kanban" size={16} /> Tablero
            </button>

            <button
              type="button"
              onClick={() => setVista('table')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 9,
                border: 'none',
                background: vista === 'table' ? 'var(--surface, #ffffff)' : 'transparent',
                color: vista === 'table' ? 'var(--tx, #0f172a)' : 'var(--mu, #64748b)',
                boxShadow: vista === 'table' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                font: '700 12px Manrope, sans-serif',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon name="table_rows" size={16} /> Lista Notion
            </button>
          </div>
        </div>

        {/* ==============================================================
            BARRA DE BÚSQUEDA Y FILTROS POR PROPIEDADES (Estilo Notion)
           ============================================================== */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          {/* Input con Icono */}
          <div
            style={{
              flex: '1 1 240px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              height: 42,
              padding: '0 14px',
              borderRadius: 14,
              background: 'var(--surface, #ffffff)',
              border: '1px solid var(--bd2, rgba(226, 232, 240, 0.8))',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}
          >
            <Icon name="search" size={18} color="var(--mu, #64748b)" />
            <input
              placeholder="Buscar por cliente, dirección o #código..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--tx, #0f172a)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--mu, #64748b)', padding: 0 }}
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>

          {/* Filtros rápidos por tipo (Pills con scroll horizontal táctil) */}
          <div className="sb" style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', maxWidth: '100%', WebkitOverflowScrolling: 'touch', padding: '2px 0' }}>
            {[
              { id: 'todos', label: 'Todos los servicios', icon: 'apps' },
              { id: 'encomienda', label: 'Encomiendas', icon: 'inventory_2' },
              { id: 'mensajeria', label: 'Mensajería', icon: 'mail' },
              { id: 'mandado', label: 'Mandados', icon: 'shopping_bag' },
              { id: 'domicilio', label: 'Domicilios', icon: 'moped' },
              { id: 'taxi', label: 'Taxis', icon: 'local_taxi' },
              { id: 'turbo', label: '⚡ Turbo', icon: 'bolt' },
            ].map((f) => {
              const on = filtroServicio === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroServicio(f.id)}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: on ? 'var(--primary, #0f172a)' : 'var(--surface, #ffffff)',
                    color: on ? '#ffffff' : 'var(--tx, #334155)',
                    boxShadow: on ? '0 4px 12px rgba(15, 23, 42, 0.2)' : '0 1px 4px rgba(0,0,0,0.03)',
                    border: on ? 'none' : '1px solid var(--bd2, rgba(226, 232, 240, 0.8))',
                    font: '700 12px Manrope, sans-serif',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon name={f.icon} size={14} color={on ? '#fff' : 'inherit'} />
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ==============================================================
            CONTENIDO DINÁMICO: KANBAN BOARD O NOTION TABLE
           ============================================================== */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 80, gap: 12 }}>
            <Spinner />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--mu, #64748b)' }}>Sincronizando pedidos en vivo…</span>
          </div>
        ) : vista === 'table' ? (
          <NotionTableView
            requests={visibles}
            couriers={couriers}
            onAssign={assign}
            onAdvance={advance}
            onOpen={setDetail}
          />
        ) : (
          <div
            className="dx-tablero sb"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(290px, 1fr))',
              gap: 16,
              alignItems: 'start',
              overflowX: 'auto',
              paddingBottom: 16,
            }}
          >
            {BOARD_COLUMNS.map((col) => {
              const items = visibles.filter((r) => r.status === col.id);
              const tono = {
                orange: { bg: 'rgba(249, 115, 22, 0.12)', border: 'rgba(249, 115, 22, 0.3)', text: '#ea580c' },
                navy: { bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.3)', text: '#2563eb' },
                purple: { bg: 'rgba(168, 85, 247, 0.12)', border: 'rgba(168, 85, 247, 0.3)', text: '#9333ea' },
                green: { bg: 'rgba(34, 197, 94, 0.12)', border: 'rgba(34, 197, 94, 0.3)', text: '#16a34a' },
              }[col.tono] || { bg: 'rgba(0,0,0,0.05)', border: 'rgba(0,0,0,0.1)', text: '#475569' };

              return (
                <div
                  key={col.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    background: 'var(--col-bg, rgba(248, 250, 252, 0.6))',
                    borderRadius: 22,
                    padding: 12,
                    border: '1px solid var(--bd2, rgba(226, 232, 240, 0.7))',
                    minHeight: 480,
                  }}
                >
                  {/* Encabezado de la columna Glassmorphic */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 16,
                      background: 'var(--surface, rgba(255, 255, 255, 0.9))',
                      backdropFilter: 'blur(12px)',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                      border: '1px solid var(--bd2, rgba(255, 255, 255, 0.6))',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: tono.text }} />
                      <Icon name={col.icon} size={16} color={tono.text} />
                      <span style={{ font: '800 13px Manrope, sans-serif', color: 'var(--tx, #0f172a)', letterSpacing: '-0.01em' }}>
                        {col.label}
                      </span>
                    </div>

                    <span
                      style={{
                        minWidth: 24,
                        height: 24,
                        padding: '0 8px',
                        borderRadius: 99,
                        background: items.length > 0 ? tono.bg : 'var(--sf, rgba(0,0,0,0.04))',
                        border: `1px solid ${items.length > 0 ? tono.border : 'transparent'}`,
                        color: items.length > 0 ? tono.text : 'var(--mu, #94a3b8)',
                        font: "800 11.5px 'IBM Plex Mono', monospace",
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {items.length}
                    </span>
                  </div>

                  {/* Estado vacío por columna */}
                  {items.length === 0 && (
                    <div
                      style={{
                        padding: '36px 16px',
                        textAlign: 'center',
                        borderRadius: 16,
                        border: '1.5px dashed var(--bd2, #cbd5e1)',
                        color: 'var(--mu, #94a3b8)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        lineHeight: 1.5,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Icon name="inbox" size={24} color="var(--mu, #cbd5e1)" />
                      <span>{col.vacio}</span>
                    </div>
                  )}

                  {/* Lista de Fichas PRO */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {items.map((r) => (
                      <ProOrderCard
                        key={r.id}
                        req={r}
                        couriers={couriers}
                        onAssign={assign}
                        onAdvance={advance}
                        onOpen={setDetail}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && visibles.length === 0 && (
          <div style={{ marginTop: 24 }}>
            <EmptyState
              icon="receipt_long"
              title="Sin pedidos coincidentes"
              body={query || filtroServicio !== 'todos' ? 'No se encontraron pedidos con los filtros actuales.' : 'No hay pedidos en curso ahora.'}
              action={
                <Button icon="add" onClick={() => setNuevo(true)}>
                  Crear primer pedido
                </Button>
              }
            />
          </div>
        )}

        {/* Drawer Lateral Detalle */}
        {detail && <OrderDrawer req={detail} couriers={couriers} onClose={() => setDetail(null)} onAdvance={advance} />}
      </div>
    </>
  );
}

export default function PedidosPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner /></div>}>
      <PedidosContent />
    </Suspense>
  );
}
