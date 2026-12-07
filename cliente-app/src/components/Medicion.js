'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/* Google Tag Manager con permiso: nada se carga ni se envía hasta que la persona acepta.
   Se activa con NEXT_PUBLIC_GTM_ID (GTM-XXXXXXX); sin ese valor no hace absolutamente nada. */

const GTM = process.env.NEXT_PUBLIC_GTM_ID || '';
const CLAVE = 'domix_medicion';   // 'si' | 'no'

/* La dirección que ve Google va limpia: los códigos de seguimiento y las referencias de pago
   dan acceso a datos de la persona, así que no salen del sitio. */
function urlLimpia(ruta) {
  const limpia = ruta.replace(/^\/seguimiento\/[^/]+/, '/seguimiento/codigo');
  const permitidos = new URLSearchParams();
  for (const [k, v] of new URLSearchParams(window.location.search)) {
    if (k === 'tipo' || k === 'gclid' || k.startsWith('utm_')) permitidos.set(k, v);
  }
  const q = permitidos.toString();
  return `${window.location.origin}${limpia}${q ? `?${q}` : ''}`;
}

function gtag() { window.dataLayer.push(arguments); }   // eslint-disable-line prefer-rest-params

function cargar(ruta) {
  if (window.__domixGtm) return;
  window.dataLayer = window.dataLayer || [];
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('set', { page_location: urlLimpia(ruta) });
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  window.__domixGtm = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM)}`;
  document.head.appendChild(s);
}

export default function Medicion() {
  const ruta = usePathname() || '/';
  const [permiso, setPermiso] = useState(null);   // null = aún sin leer
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!GTM) return undefined;
    let guardado = '';
    try { guardado = localStorage.getItem(CLAVE) || ''; } catch { /* ignorar */ }
    setPermiso(guardado);
    if (guardado) return undefined;
    const t = setTimeout(() => setVisible(true), 3500);   // después de la pantalla de bienvenida
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!GTM || permiso !== 'si') return;
    cargar(ruta);
    const url = urlLimpia(ruta);
    gtag('set', { page_location: url });
    window.dataLayer.push({ event: 'pagina_vista', pagina_url: url, pagina_ruta: new URL(url).pathname });
  }, [permiso, ruta]);

  const responder = (v) => {
    try { localStorage.setItem(CLAVE, v); } catch { /* ignorar */ }
    setPermiso(v);
    setVisible(false);
  };

  if (!GTM || !visible || permiso) return null;
  return (
    <div role="dialog" aria-label="Permiso de medición" style={{ position: 'fixed', left: 12, right: 12, bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))', zIndex: 2000, maxWidth: 420, margin: '0 auto', padding: 16, borderRadius: 22, background: 'var(--bg, #fff)', color: 'var(--tx, #111)', border: '1px solid rgba(128,128,128,.22)', boxShadow: '0 18px 50px rgba(0,0,0,.22)' }}>
      <div style={{ font: '800 14.5px Manrope,sans-serif' }}>¿Nos ayudas a mejorar Domix?</div>
      <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', opacity: 0.75, marginTop: 6 }}>
        Medimos con Google Analytics qué pantallas se usan. No enviamos tu nombre, celular ni direcciones. <a href="https://domixmensajeria.com/privacidad" style={{ color: 'inherit', textDecoration: 'underline' }}>Política de privacidad</a>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={() => responder('no')} style={{ flex: 1, height: 42, borderRadius: 99, border: '1px solid rgba(128,128,128,.3)', background: 'transparent', color: 'inherit', font: '700 13px Manrope,sans-serif', cursor: 'pointer' }}>No, gracias</button>
        <button type="button" onClick={() => responder('si')} style={{ flex: 1, height: 42, borderRadius: 99, border: 0, background: '#111', color: '#fff', font: '800 13px Manrope,sans-serif', cursor: 'pointer' }}>Aceptar</button>
      </div>
    </div>
  );
}
