'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui';
import { useIdioma } from '../context/IdiomaProvider';
import { useCourierSession } from '../context/CourierSessionProvider';
import MapView from './MapView';
import { money, etaMinutes } from '../lib/pricing';
import { serviceLabel, SERVICE_ICON } from '../lib/serviceRequests';
import { pushNotify } from '../lib/notify';
import { ROLES, puntoDe, usePartes } from './pro';

const SECONDS = 40;

/* Oferta entrante a pantalla completa, con cuenta regresiva.
   Es la pantalla que ve el conductor cuando le suena un pedido: lo primero que ve es cuánto gana,
   a qué distancia y cuánto tiene para decidir. Vibra y suena para que no se le pase si va manejando.

   Se distingue vencerse de rechazar: un pedido que se venció porque el conductor iba manejando vuelve
   a ofrecerse; uno que rechazó a propósito, no. */

/** Un pitido corto y una vibración: avisan sin obligar a mirar la pantalla */
function avisar() {
  try { navigator.vibrate?.([220, 120, 220, 120, 400]); } catch { /* sin vibración */ }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const c = new Ctx();
    [0, 0.22].forEach((t, i) => {
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sine'; o.frequency.value = i ? 988 : 784;
      g.gain.setValueAtTime(0.0001, c.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.35, c.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.2);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.22);
    });
    setTimeout(() => c.close?.(), 800);
  } catch { /* sin audio */ }
}

export default function IncomingOffer({ request, onAccept, onExpire, onReject }) {
  const { t } = useIdioma();
  const { tipoConductor } = useCourierSession();
  const rol = ROLES[tipoConductor] || ROLES.repartidor;
  const parte = usePartes();
  const [left, setLeft] = useState(SECONDS);
  const notified = useRef(false);

  useEffect(() => {
    if (notified.current || !request) return;
    notified.current = true;
    avisar();
    pushNotify(`Nuevo pedido · ganas ${money(parte(request))}`, {
      body: `${serviceLabel(request.service_type)} — ${request.pickup_address}`,
      tag: `pedido-${request.id}`,
    });
  }, [request]);

  useEffect(() => {
    setLeft(SECONDS);
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [request?.id]);

  // El descarte va en su propio efecto: llamarlo dentro del actualizador de estado
  // dispararía un setState del padre durante el render de este hijo.
  useEffect(() => {
    if (left === 0) onExpire?.();
  }, [left, onExpire]);

  if (!request) return null;

  const total = parte(request); // lo que gana el conductor, no el precio completo
  const km = Number(request.distance_km) || 0;
  const eta = request.eta_minutes || (km ? etaMinutes(km, request.turbo) : null);
  const a = puntoDe(request, 'pickup');
  const b = puntoDe(request, 'dropoff');
  const fondo = request.turbo ? 'linear-gradient(155deg,#4a8be0,#1B4F8F 55%,#0c2a52)' : rol.gradiente;
  const R = 26; const C = 2 * Math.PI * R;
  const nombre = (request.contact_name || '').split(' ')[0];
  const notas = request.instrucciones_detalladas || request.description;
  const especial = request.servicio_especial && request.servicio_especial !== 'ninguno';

  const chip = (icono, texto) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px', borderRadius: 99, background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.22)', font: '700 12px Manrope,sans-serif' }}>
      <Icon name={icono} size={14} fill color="#fff" /> {texto}
    </span>
  );

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 300, background: 'var(--surface)', display: 'flex', flexDirection: 'column', animation: 'dxSubeHoja .3s cubic-bezier(.2,.8,.2,1) both' }}>
      {/* Lo que importa: cuánto ganas y cuánto tienes para decidir */}
      <div style={{ flex: 'none', position: 'relative', overflow: 'hidden', padding: '22px 20px 24px', background: fondo, color: '#fff', borderRadius: '0 0 32px 32px' }}>
        <div aria-hidden style={{ position: 'absolute', right: -60, top: -70, width: 230, height: 230, borderRadius: '50%', background: 'rgba(255,255,255,.13)' }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, font: '800 11.5px Manrope,sans-serif', letterSpacing: '.12em' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#fff', animation: 'dxGlow 1s infinite' }} />
              {request.turbo ? 'TURBO · PRIORITARIO' : tipoConductor === 'taxi' ? 'NUEVA CARRERA' : 'NUEVO PEDIDO'}
            </div>
            <div style={{ font: '600 13px Manrope,sans-serif', opacity: 0.85, marginTop: 14 }}>Ganas</div>
            <div className="num" style={{ font: '800 48px/1 Manrope,sans-serif', letterSpacing: '-.05em' }}>{money(total)}</div>
          </div>
          {/* Cuenta regresiva circular */}
          <div style={{ position: 'relative', width: 70, height: 70, flex: 'none' }}>
            <svg width="70" height="70" viewBox="0 0 70 70" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="35" cy="35" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="6" />
              <circle cx="35" cy="35" r={R} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(left / SECONDS) * C} ${C}`} style={{ transition: 'stroke-dasharray 1s linear' }} />
            </svg>
            <span className="num" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 22px Manrope,sans-serif' }}>{left}</span>
          </div>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 16 }}>
          {km > 0 && chip('near_me', `${km.toFixed(1)} km`)}
          {eta ? chip('schedule', `${eta} min`) : null}
          {chip('payments', 'Efectivo')}
          {Number(request.tip) > 0 && chip('volunteer_activism', `+${money(request.tip)} propina`)}
          {especial && chip('star', request.servicio_especial === 'polarizado' ? 'Vidrios polarizados' : request.servicio_especial === 'bodega' ? 'Con bodega' : request.servicio_especial)}
        </div>
      </div>

      <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 18px 8px' }}>
        {a && b ? (
          <div className="dx-mapa-pantalla" style={{ borderRadius: 22, overflow: 'hidden', marginBottom: 16, boxShadow: '0 6px 20px rgba(0,0,0,.1)' }}>
            <MapView height={170} pickup={a} dropoff={b} interactive={false} />
          </div>
        ) : null}

        {/* Ruta */}
        <div style={{ padding: 16, borderRadius: 22, background: 'var(--surface-lowest)', border: '1px solid var(--outline-variant)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <span style={{ width: 38, height: 38, borderRadius: 12, background: `${rol.acento}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={SERVICE_ICON[request.service_type] || rol.icono} size={20} fill color={rol.acento} />
            </span>
            <span style={{ flex: 1, font: '800 15px Manrope,sans-serif', letterSpacing: '-.02em' }}>{serviceLabel(request.service_type)}</span>
            {nombre && <span style={{ font: '600 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Cliente · {nombre}</span>}
          </div>
          <div style={{ display: 'flex', gap: 14 }}>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 5 }}>
              <span style={{ width: 12, height: 12, borderRadius: '50%', border: '3px solid #FF5A1F' }} />
              <span style={{ width: 2, flex: 1, minHeight: 26, background: 'var(--outline-variant)' }} />
              <Icon name="flag" size={15} fill />
            </span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <span>
                <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--on-surface-variant)' }}>RECOGER EN</span>
                <span style={{ display: 'block', font: '700 15px/1.3 Manrope,sans-serif', marginTop: 2 }}>{request.pickup_address}</span>
              </span>
              <span>
                <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--on-surface-variant)' }}>ENTREGAR EN</span>
                <span style={{ display: 'block', font: '700 15px/1.3 Manrope,sans-serif', marginTop: 2 }}>{request.dropoff_address}</span>
              </span>
            </span>
          </div>
        </div>

        {notas && (
          <div style={{ marginTop: 12, padding: 16, borderRadius: 22, background: 'var(--surface-container)' }}>
            <div style={{ font: '800 10.5px Manrope,sans-serif', letterSpacing: '.1em', color: rol.txt, display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="description" size={15} fill color={rol.acento} /> DETALLE DEL PEDIDO</div>
            <div style={{ font: '600 14px/1.5 Manrope,sans-serif', marginTop: 6, whiteSpace: 'pre-line' }}>{notas}</div>
          </div>
        )}
        <div style={{ height: 8 }} />
      </div>

      <div style={{ flex: 'none', display: 'flex', gap: 11, padding: '12px 18px calc(18px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--outline-variant)', background: 'var(--surface)' }}>
        <button aria-label="Rechazar pedido" onClick={onReject} className="dx-toque" style={{ flex: 'none', width: 64, height: 58, borderRadius: 18, border: '1.5px solid var(--outline-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={24} color="var(--on-surface-variant)" />
        </button>
        <button onClick={() => onAccept(request)} className="dx-toque" style={{ flex: 1, height: 58, borderRadius: 18, background: rol.acento, color: '#fff', font: '800 17px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: `0 12px 28px ${rol.acento}66`, animation: 'dxPulse 2s infinite' }}>
          <Icon name="check_circle" size={22} fill color="#fff" /> Aceptar pedido
        </button>
      </div>
    </div>
  );
}
