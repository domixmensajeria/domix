'use client';

import { useState } from 'react';
import { iniciarSesion } from '../lib/auth';

/* Pantalla de acceso. Se usa igual en el panel y en la app de repartidor;
   cambian el título, el color y los roles que se admiten. */
export default function Login({
  titulo,
  subtitulo,
  rolesPermitidos,
  onEntrar,
  acento = '#2F7A24',
  logo = '/assets/domix-logo.webp',
}) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [ver, setVer] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    const res = await iniciarSesion(usuario.trim(), clave);
    setCargando(false);

    if (!res.ok) return setError(res.mensaje);

    if (rolesPermitidos && !rolesPermitidos.includes(res.sesion.rol)) {
      setError('Esta cuenta no tiene acceso aquí.');
      return;
    }
    onEntrar(res.sesion);
  };

  const campo = {
    width: '100%', height: 54, padding: '0 16px', borderRadius: 15,
    background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
    color: 'var(--on-surface)', font: '600 15px Manrope,sans-serif', outline: 'none',
  };
  const etiqueta = { display: 'block', font: '700 11px Manrope,sans-serif', letterSpacing: '.04em', color: 'var(--on-surface-variant)', marginBottom: 7 };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 900, color: 'var(--on-surface)', overflowY: 'auto',
      background: 'var(--surface)', fontFamily: 'Manrope,system-ui,sans-serif',
    }}>
      {/* Resplandores de marca detrás del cristal */}
      <div aria-hidden style={{ position: 'absolute', top: -120, right: -90, width: 320, height: 320, borderRadius: '50%', background: `radial-gradient(circle, ${acento}88, transparent 68%)`, pointerEvents: 'none' }} />
      <div aria-hidden style={{ position: 'absolute', bottom: -140, left: -110, width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(27,79,143,.45), transparent 68%)', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
        <form onSubmit={enviar} style={{
          width: '100%', maxWidth: 360, padding: '26px 22px 22px', borderRadius: 28,
          background: 'var(--surface-lowest)', border: '1px solid var(--outline-variant)',
          backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)',
          boxShadow: '0 24px 60px rgba(0,0,0,.14)',
        }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="Domix" width={190} height={130} style={{ width: 190, height: 'auto', objectFit: 'contain', background: '#fff', borderRadius: 22, padding: '10px 14px', boxShadow: '0 8px 24px rgba(0,0,0,.12)' }} />
            <div style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.035em', marginTop: 8 }}>{titulo}</div>
            <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 5 }}>{subtitulo}</div>
          </div>

          <label style={{ display: 'block', marginBottom: 13 }}>
            <span style={etiqueta}>CELULAR O CORREO</span>
            <input
              required value={usuario} onChange={(e) => setUsuario(e.target.value)}
              autoCapitalize="none" autoCorrect="off" autoComplete="username" inputMode="email"
              placeholder="315 792 4906" style={campo}
            />
          </label>

          <label style={{ display: 'block', marginBottom: 18 }}>
            <span style={etiqueta}>CLAVE</span>
            <span style={{ position: 'relative', display: 'block' }}>
              <input
                required type={ver ? 'text' : 'password'} value={clave} onChange={(e) => setClave(e.target.value)}
                autoComplete="current-password" placeholder="••••••••" style={{ ...campo, paddingRight: 70 }}
              />
              <button
                type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar clave' : 'Mostrar clave'}
                style={{ position: 'absolute', right: 8, top: 9, height: 36, padding: '0 12px', borderRadius: 10, border: 0, background: 'var(--surface-container)', color: 'var(--on-surface-variant)', font: '700 11.5px Manrope,sans-serif', cursor: 'pointer' }}
              >
                {ver ? 'Ocultar' : 'Ver'}
              </button>
            </span>
          </label>

          {error && (
            <div style={{ padding: '11px 14px', borderRadius: 12, marginBottom: 14, background: 'rgba(240,112,94,.14)', color: '#F0705E', font: '600 12.5px/1.45 Manrope,sans-serif' }}>
              {error}
            </div>
          )}

          <button
            type="submit" disabled={cargando}
            style={{
              width: '100%', height: 54, borderRadius: 15, border: 0,
              background: `linear-gradient(135deg, ${acento}, #4CA83A)`, color: '#fff', font: '800 15px Manrope,sans-serif',
              cursor: cargando ? 'default' : 'pointer', opacity: cargando ? 0.6 : 1,
              boxShadow: `0 10px 26px ${acento}66`,
            }}
          >
            {cargando ? 'Entrando…' : 'Entrar'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0 14px', color: 'var(--on-surface-variant)', font: '600 11px Manrope,sans-serif' }}>
            <span style={{ flex: 1, height: 1, background: 'var(--outline-variant)' }} /> ¿ERES NUEVO? <span style={{ flex: 1, height: 1, background: 'var(--outline-variant)' }} />
          </div>

          <a
            href="/registro"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 50, borderRadius: 15, border: '1px solid var(--outline-variant)', background: 'var(--surface-container)', color: 'var(--on-surface)', font: '800 14px Manrope,sans-serif', textDecoration: 'none' }}
          >
            Inscribirme o ver mi ticket
          </a>

          <div style={{ textAlign: 'center', font: '500 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 16 }}>
            ¿Olvidaste tu clave? Escríbele a Domix al 315 792 4906
          </div>
        </form>
      </div>
    </div>
  );
}
