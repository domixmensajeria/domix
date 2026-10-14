'use client';

import { useEffect, useState } from 'react';

/* Marco ligero y ultra rápido para visualizar la app en desktop.
   Elimina transform: scale() y mix-blend-mode para que los mapas
   y animaciones corran a 60-120 FPS sin lag ni sobrecarga. */

export default function PhoneFrame({ children }) {
  const [reloj, setReloj] = useState('');

  useEffect(() => {
    const tick = () => {
      try {
        setReloj(new Date().toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: false }));
      } catch {
        setReloj('12:00');
      }
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="dx-device">
      <div className="dx-island" />

      <div className="dx-status">
        <span style={{ fontWeight: 800, fontSize: 13.5, letterSpacing: '-.01em' }}>{reloj}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span className="mi mi-fill" style={{ fontSize: 14 }}>signal_cellular_alt</span>
          <span className="mi mi-fill" style={{ fontSize: 14 }}>wifi</span>
          <span className="mi mi-fill" style={{ fontSize: 16 }}>battery_full</span>
        </span>
      </div>

      <div className="dx-screen">{children}</div>

      <div className="dx-homebar" />
    </div>
  );
}
