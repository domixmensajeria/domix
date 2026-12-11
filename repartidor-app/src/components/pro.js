'use client';

import { useEffect, useState } from 'react';
import { Icon } from './ui';
import { useCourierSession } from '../context/CourierSessionProvider';
import { supabase } from '../lib/supabaseClient';

/* Lenguaje visual de las pantallas del conductor y el repartidor.

   Mismo ADN que domixmensajeria.com: superficies limpias, esquinas grandes, tipografía Manrope,
   una sola acción fuerte por pantalla y el color de marca del rol (taxi ámbar, placa blanca verde,
   moto azul) como identidad. Cada pantalla abre con un encabezado de color (Hero) y el contenido
   sube sobre él en tarjetas. */

export const ROLES = {
  taxi: {
    acento: '#c98a1e', txt: 'color-mix(in srgb, #c98a1e 62%, var(--on-surface))', oscuro: '#8a5b0a', suave: '#fbf1dc',
    gradiente: 'linear-gradient(155deg,#efb040 0%,#c98a1e 48%,#7d5209 100%)',
    img: '/assets/svc-carro.webp', etiqueta: 'Taxi', trabajo: 'carreras', una: 'carrera',
  },
  placa_blanca: {
    acento: '#0f8a6d', txt: 'color-mix(in srgb, #0f8a6d 62%, var(--on-surface))', oscuro: '#075441', suave: '#dff5ee',
    gradiente: 'linear-gradient(155deg,#2fc7a0 0%,#0f8a6d 48%,#06453a 100%)',
    img: '/assets/svc-hora.webp', etiqueta: 'Placa blanca · Cali', trabajo: 'viajes', una: 'viaje',
  },
  repartidor: {
    acento: '#1B4F8F', txt: 'color-mix(in srgb, #1B4F8F 55%, var(--on-surface))', oscuro: '#0f2f58', suave: '#e3edf9',
    gradiente: 'linear-gradient(155deg,#4a8be0 0%,#1B4F8F 48%,#0c2a52 100%)',
    img: '/assets/svc-moto.webp', etiqueta: 'Moto · Repartidor', trabajo: 'entregas', una: 'entrega',
  },
};

export function useRol() {
  const { tipoConductor, profile } = useCourierSession();
  const rol = ROLES[tipoConductor] || ROLES.repartidor;
  return { tipo: tipoConductor || 'repartidor', ...rol, nombre: (profile?.first_name || '').split(' ')[0] };
}

/* Lo que el conductor se queda de cada servicio.
   El porcentaje lo define el admin por tipo de servicio (por defecto 70%); aquí se lee una vez y
   se guarda. Si la base aún no lo tiene, se usa 70%, que era la regla fija de antes. */
let PORCENTAJES = { '*': 70 };
let pidiendo = null;
export function usePartes() {
  const [, nuevo] = useState(0);
  useEffect(() => {
    if (!pidiendo) {
      pidiendo = supabase.rpc('porcentajes_conductor').then(({ data }) => { if (data && typeof data === 'object') PORCENTAJES = data; }).catch(() => {});
    }
    pidiendo.then(() => nuevo((n) => n + 1));
  }, []);
  /** Lo que gana el conductor por este pedido: su parte del precio + la propina completa */
  return (r) => Math.round(Number(r?.price || 0) * Number(PORCENTAJES[r?.service_type] ?? PORCENTAJES['*'] ?? 70) / 100) + Number(r?.tip || 0);
}

export const dinero = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;
export const hora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true });
export const diaCorto = (iso) => {
  const d = new Date(iso); const h = new Date();
  if (d.toDateString() === h.toDateString()) return 'Hoy';
  if (new Date(h.getTime() - 86400000).toDateString() === d.toDateString()) return 'Ayer';
  if (new Date(h.getTime() + 86400000).toDateString() === d.toDateString()) return 'Mañana';
  return d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
};

/** Contenedor de pantalla con desplazamiento propio (deja sitio a la barra inferior) */
export function Pantalla({ children }) {
  return (
    <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', overscrollBehavior: 'contain', background: 'var(--surface)', paddingBottom: 'calc(100px + env(safe-area-inset-bottom))' }}>
      {children}
    </div>
  );
}

/** Encabezado de color del rol, con la marca, el título y (opcional) la imagen 3D y un bloque inferior */
export function Hero({ rol, titulo, sub, derecha, children, imagen = true, alto = 0 }) {
  return (
    <div style={{ position: 'relative', overflow: 'hidden', background: rol.gradiente, color: '#fff', borderRadius: '0 0 34px 34px', padding: `22px 20px ${alto || 54}px` }}>
      <div aria-hidden style={{ position: 'absolute', right: -70, top: -80, width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,255,255,.14)' }} />
      <div aria-hidden style={{ position: 'absolute', left: -90, bottom: -110, width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <span style={{ font: '800 17px Manrope,sans-serif', letterSpacing: '-.05em' }}>Domi<span style={{ color: '#d8f5b8' }}>X</span><span style={{ display: 'inline-block', width: 5, height: 5, borderRadius: '50%', background: '#d8f5b8', marginLeft: 2 }} /></span>
          <span style={{ padding: '3px 10px', borderRadius: 99, background: 'rgba(255,255,255,.2)', font: '800 10px Manrope,sans-serif', letterSpacing: '.1em' }}>{rol.etiqueta.toUpperCase()}</span>
          <span style={{ flex: 1 }} />
          {derecha}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, font: '800 29px/1.1 Manrope,sans-serif', letterSpacing: '-.045em' }}>{titulo}</h1>
            {sub && <p style={{ margin: '6px 0 0', font: '500 13.5px/1.45 Manrope,sans-serif', opacity: 0.86 }}>{sub}</p>}
          </div>
          {imagen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={rol.img} alt="" width={92} height={92} style={{ width: 92, height: 92, objectFit: 'contain', flex: 'none', filter: 'drop-shadow(0 14px 14px rgba(0,0,0,.3))', animation: 'dxFlota 4.6s ease-in-out infinite' }} />
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Fila de cifras dentro del Hero (cristal) */
export function KpisHero({ items }) {
  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
      {items.map((k) => (
        <div key={k.l} style={{ flex: 1, minWidth: 0, padding: '11px 10px', borderRadius: 16, background: 'rgba(255,255,255,.16)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,.2)' }}>
          <div className="num" style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.v}</div>
          <div style={{ font: '600 10.5px Manrope,sans-serif', opacity: 0.85, marginTop: 2 }}>{k.l}</div>
        </div>
      ))}
    </div>
  );
}

/** Tarjeta blanca que sube sobre el Hero */
export function Tarjeta({ children, style, sube = false }) {
  return (
    <div style={{ background: 'var(--surface-lowest)', border: '1px solid var(--outline-variant)', borderRadius: 26, padding: 18, boxShadow: '0 10px 30px rgba(20,16,10,.08)', marginTop: sube ? -30 : 14, position: 'relative', maxWidth: 680, marginLeft: 'auto', marginRight: 'auto', width: '100%', ...style }}>
      {children}
    </div>
  );
}

export function Seccion({ titulo, derecha, children, style }) {
  return (
    <div style={{ padding: '0 16px', maxWidth: 712, margin: '0 auto', width: '100%', ...style }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '24px 2px 10px' }}>
        <span style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.03em' }}>{titulo}</span>
        {derecha}
      </div>
      {children}
    </div>
  );
}

/** Interruptor de rango (7 días / 30 días) */
export function Segmentos({ opciones, valor, onChange, acento }) {
  return (
    <div style={{ display: 'flex', padding: 4, borderRadius: 16, background: 'var(--surface-container)' }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button key={o.id} type="button" onClick={() => onChange(o.id)} style={{ flex: 1, height: 38, borderRadius: 12, font: '800 13px Manrope,sans-serif', background: on ? 'var(--surface-lowest)' : 'transparent', color: on ? acento : 'var(--on-surface-variant)', boxShadow: on ? '0 2px 8px rgba(0,0,0,.1)' : 'none', transition: 'all .2s' }}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Barras por día con el valor al tocar y la línea del promedio */
export function GraficoBarras({ dias, acento, alto = 150 }) {
  const [sel, setSel] = useState(null);
  const max = Math.max(1, ...dias.map((d) => d.ganado));
  const prom = dias.length ? dias.reduce((s, d) => s + d.ganado, 0) / dias.length : 0;
  const denso = dias.length > 14;
  const etiqueta = (f) => { const d = new Date(`${f}T12:00:00`); return denso ? String(d.getDate()) : ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d.getDay()]; };
  const hoy = new Date().toISOString().slice(0, 10);
  const activo = sel != null ? dias[sel] : null;
  return (
    <div>
      <div style={{ height: 22, font: '800 13px Manrope,sans-serif', color: 'var(--on-surface)', marginBottom: 6 }}>
        {activo ? <>{new Date(`${activo.fecha}T12:00:00`).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })} · <span className="num" style={{ color: `color-mix(in srgb, ${acento} 60%, var(--on-surface))` }}>{dinero(activo.ganado)}</span> · {activo.viajes} {activo.viajes === 1 ? 'viaje' : 'viajes'}</> : <span style={{ color: 'var(--on-surface-variant)', fontWeight: 600 }}>Toca una barra para ver el día</span>}
      </div>
      <div style={{ position: 'relative', height: alto, display: 'flex', alignItems: 'flex-end', gap: denso ? 3 : 8 }}>
        {prom > 0 && (
          <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: `${(prom / max) * 100}%`, borderTop: '1.5px dashed var(--outline)', opacity: 0.7 }}>
            <span style={{ position: 'absolute', right: 0, top: -17, font: '700 10px Manrope,sans-serif', color: 'var(--on-surface-variant)', background: 'var(--surface-lowest)', padding: '0 4px' }}>promedio</span>
          </div>
        )}
        {dias.map((d, i) => {
          const esHoy = d.fecha === hoy;
          const alt = Math.max(d.ganado > 0 ? 8 : 4, (d.ganado / max) * alto * 0.94);
          return (
            <button key={d.fecha} type="button" onClick={() => setSel(sel === i ? null : i)} aria-label={`${d.fecha}: ${dinero(d.ganado)}`} style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', alignItems: 'flex-end' }}>
              <span style={{ width: '100%', height: alt, borderRadius: denso ? 4 : 8, background: d.ganado > 0 ? (sel === i || esHoy ? acento : `${acento}88`) : 'var(--surface-highest)', transition: 'height .5s cubic-bezier(.2,.8,.2,1), background .2s' }} />
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: denso ? 3 : 8, marginTop: 8 }}>
        {dias.map((d, i) => (
          <span key={d.fecha} style={{ flex: 1, textAlign: 'center', font: `${d.fecha === hoy ? 800 : 600} 10.5px Manrope,sans-serif`, color: d.fecha === hoy ? acento : 'var(--on-surface-variant)', visibility: denso && i % 3 !== 0 ? 'hidden' : 'visible' }}>{etiqueta(d.fecha)}</span>
        ))}
      </div>
    </div>
  );
}

/** Fila de lista con icono, título, detalle y algo a la derecha */
export function FilaPro({ icono, color, titulo, detalle, derecha, onClick, ultima }) {
  const cuerpo = (
    <span style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 2px', borderBottom: ultima ? 'none' : '1px solid var(--outline-variant)', width: '100%', textAlign: 'left' }}>
      <span style={{ width: 42, height: 42, borderRadius: 14, background: `${color}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <Icon name={icono} size={21} fill color={color} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: '700 14.5px Manrope,sans-serif', letterSpacing: '-.01em' }}>{titulo}</span>
        {detalle && <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{detalle}</span>}
      </span>
      {derecha}
    </span>
  );
  return onClick ? <button type="button" onClick={onClick} className="dx-toque" style={{ display: 'block', width: '100%', color: 'inherit' }}>{cuerpo}</button> : <div>{cuerpo}</div>;
}

/** Aviso con icono (error, ayuda, información) */
export function Aviso({ tipo = 'info', children }) {
  const c = { info: ['var(--surface-container)', 'var(--on-surface)', 'info'], error: ['var(--error-container)', 'var(--on-error-container)', 'error'], aviso: ['var(--tertiary-container)', 'var(--on-tertiary-container)', 'warning'] }[tipo];
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: 13, borderRadius: 16, background: c[0], color: c[1], font: '600 12.5px/1.45 Manrope,sans-serif' }}>
      <Icon name={c[2]} size={18} fill /> <span style={{ flex: 1 }}>{children}</span>
    </div>
  );
}

/* Los pedidos reales traen lat/lon sueltos; los de demostración traen pickup_point. Esto los unifica. */
export function puntoDe(req, cual) {
  if (!req) return null;
  const p = req[`${cual}_point`];
  if (p && p.lat != null) return { lat: Number(p.lat), lon: Number(p.lon) };
  const lat = req[`${cual}_lat`]; const lon = req[`${cual}_lon`];
  return lat != null && lon != null ? { lat: Number(lat), lon: Number(lon) } : null;
}

/** Abre la navegación (Google Maps, o la app que tenga el celular) hacia el punto o la dirección */
export function urlNavegar(req, cual) {
  const p = puntoDe(req, cual);
  const destino = p ? `${p.lat},${p.lon}` : encodeURIComponent(`${req?.[`${cual}_address`] || ''}, Buenaventura, Colombia`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destino}&travelmode=driving`;
}

/** Avisa cuando se cae la conexión: un conductor sin señal no debe creer que no hay pedidos */
export function AvisoRed() {
  const [sin, setSin] = useState(false);
  useEffect(() => {
    const act = () => setSin(typeof navigator !== 'undefined' && navigator.onLine === false);
    act();
    window.addEventListener('online', act);
    window.addEventListener('offline', act);
    return () => { window.removeEventListener('online', act); window.removeEventListener('offline', act); };
  }, []);
  if (!sin) return null;
  return (
    <div role="status" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 900, padding: '9px 14px', background: '#dc2626', color: '#fff', textAlign: 'center', font: '700 12.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Icon name="wifi_off" size={16} fill color="#fff" /> Sin conexión. Seguimos intentando…
    </div>
  );
}
