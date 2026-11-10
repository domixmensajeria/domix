'use client';

import { useEffect, useRef, useState } from 'react';

/* "Continuar con Google": rellena nombre y correo del pedido con la cuenta de Google del cliente.
   El celular sigue siendo la cuenta (se verifica por SMS); Google solo ahorra escribir.
   Se activa con NEXT_PUBLIC_GOOGLE_CLIENT_ID. Sin ese valor no muestra nada. */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

function cargarScript() {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((ok, mal) => {
    const previo = document.getElementById('gsi-script');
    if (previo) { previo.addEventListener('load', ok); previo.addEventListener('error', mal); return; }
    const s = document.createElement('script');
    s.id = 'gsi-script'; s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = ok; s.onerror = mal;
    document.head.appendChild(s);
  });
}

function leerPerfil(credencial) {
  try {
    const b64 = credencial.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(b64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    const p = JSON.parse(json);
    return { nombre: p.name || p.given_name || '', email: p.email_verified === false ? '' : (p.email || '') };
  } catch { return null; }
}

export default function GoogleBoton({ onPerfil }) {
  const caja = useRef(null);
  const [lista, setLista] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let vivo = true;
    cargarScript().then(() => {
      if (!vivo || !caja.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (r) => { const p = leerPerfil(r.credential || ''); if (p) onPerfil?.(p); },
        ux_mode: 'popup',
        auto_select: false,
      });
      window.google.accounts.id.renderButton(caja.current, {
        type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'left',
        width: Math.min(caja.current.offsetWidth || 320, 400),
      });
      setLista(true);
    }).catch(() => {});
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) return null;
  return (
    <div style={{ opacity: lista ? 1 : 0, minHeight: lista ? 0 : 44, transition: 'opacity .2s' }}>
      <div ref={caja} style={{ display: 'flex', justifyContent: 'center' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0 2px', font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>
        <span style={{ flex: 1, height: 1, background: 'var(--bd2)' }} /> o escribe tus datos <span style={{ flex: 1, height: 1, background: 'var(--bd2)' }} />
      </div>
    </div>
  );
}
