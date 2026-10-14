'use client';

import { useEffect } from 'react';
import { Button, Icon } from '../components/ui';

export default function ErrorBoundary({ error, reset }) {
  useEffect(() => {
    console.error('Error no capturado en la página:', error);
  }, [error]);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '60vh', padding: 24, textAlign: 'center'
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: 20, background: 'var(--redS, rgba(239,68,68,0.15))',
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18, color: 'var(--red, #ef4444)'
      }}>
        <Icon name="error" size={32} fill />
      </div>
      <h2 style={{ font: '800 22px Manrope, sans-serif', marginBottom: 8 }}>
        Ocurrió un error al cargar esta sección
      </h2>
      <p style={{ font: '500 14px Manrope, sans-serif', color: 'var(--mu, #888)', maxWidth: 440, marginBottom: 24, lineHeight: 1.5 }}>
        {error?.message || 'No se pudieron sincronizar los datos. Revisa tu conexión o reintenta.'}
      </p>
      <div style={{ display: 'flex', gap: 12 }}>
        <Button icon="refresh" onClick={() => reset()}>
          Reintentar
        </Button>
        <Button variant="outline" icon="home" onClick={() => window.location.href = '/'}>
          Ir al Dashboard
        </Button>
      </div>
    </div>
  );
}
