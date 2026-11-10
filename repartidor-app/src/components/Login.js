'use client';

import { useState } from 'react';
import { iniciarSesion, iniciarSesionConToken, llamarVerificacionSms } from '../lib/auth';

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
  // Entrada con código SMS (sin contraseña): celular → código
  const [modo, setModo] = useState('sms');
  const [etapa, setEtapa] = useState('celular');
  const [cod, setCod] = useState('');
  const [pista, setPista] = useState(null);
  const [largo, setLargo] = useState(6);
  const esperado = pista ? pista.length : largo;

  const completar = (res) => {
    setCargando(false);
    if (!res.ok) return setError(res.mensaje);
    if (rolesPermitidos && !rolesPermitidos.includes(res.sesion.rol)) return setError('Esta cuenta no tiene acceso aquí.');
    onEntrar(res.sesion);
  };

  const enviarSms = async () => {
    const cel = usuario.replace(/\D/g, '').slice(-10);
    if (cel.length !== 10) return setError('Escribe tu celular de 10 dígitos.');
    setCargando(true);
    const r = await llamarVerificacionSms({ accion: 'enviar', telefono: cel });
    if (r?.omitido || r?.error === 'twilio_no_configurado') { setCargando(false); setModo('clave'); return setError('El código por SMS aún no está disponible. Entra con tu clave.'); }
    if (!r?.ok) { setCargando(false); return setError(r?.error === 'demasiados_envios' ? 'Pediste demasiados códigos. Intenta en una hora.' : 'No pudimos enviar el SMS. Intenta de nuevo.'); }
    setLargo(r.longitud || 6);
    setPista(r.provisional ? (r.pista || '1234') : null);
    setCod(''); setEtapa('codigo'); setCargando(false);
  };

  const comprobarSms = async (valor = cod) => {
    if (valor.length < esperado || cargando) return;
    const cel = usuario.replace(/\D/g, '').slice(-10);
    setError(''); setCargando(true);
    const v = await llamarVerificacionSms({ accion: 'comprobar', telefono: cel, codigo: valor, dispositivo: navigator.userAgent.slice(0, 100) });
    if (!v?.ok || !v.token) { setCargando(false); setCod(''); return setError('Ese código no es correcto.'); }
    completar(await iniciarSesionConToken(cel, v.token));
  };

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (modo === 'sms') return etapa === 'celular' ? enviarSms() : comprobarSms();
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

          <div style={{ display: 'flex', padding: 4, borderRadius: 15, background: 'var(--surface-container)', marginBottom: 16 }}>
            {[['sms', 'Con código SMS'], ['clave', 'Con clave']].map(([id, txt]) => (
              <button key={id} type="button" onClick={() => { setModo(id); setError(''); setEtapa('celular'); }} style={{ flex: 1, height: 38, borderRadius: 11, border: 0, font: '800 12.5px Manrope,sans-serif', cursor: 'pointer', background: modo === id ? 'var(--surface-lowest)' : 'transparent', color: modo === id ? 'var(--on-surface)' : 'var(--on-surface-variant)', boxShadow: modo === id ? '0 2px 8px rgba(0,0,0,.1)' : 'none' }}>{txt}</button>
            ))}
          </div>

          {modo === 'sms' ? (
            etapa === 'celular' ? (
              <label style={{ display: 'block', marginBottom: 18 }}>
                <span style={etiqueta}>TU CELULAR</span>
                <input required value={usuario} onChange={(e) => setUsuario(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="315 792 4906" style={campo} />
                <span style={{ display: 'block', font: '500 11.5px/1.4 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 7 }}>Te enviamos un código por SMS. Sin contraseñas.</span>
              </label>
            ) : (
              <label style={{ display: 'block', marginBottom: 18 }}>
                <span style={etiqueta}>CÓDIGO ENVIADO A {usuario.replace(/\D/g, '').slice(-10)}</span>
                {pista && <span style={{ display: 'block', font: '800 12px Manrope,sans-serif', marginBottom: 8 }}>Código de prueba: {pista}</span>}
                <input
                  autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={esperado} value={cod} placeholder={'·'.repeat(esperado)}
                  onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, esperado); setCod(v); if (v.length === esperado) comprobarSms(v); }}
                  style={{ ...campo, height: 62, textAlign: 'center', font: "800 28px 'IBM Plex Mono',monospace", letterSpacing: '.4em', paddingLeft: '.4em' }}
                />
                <button type="button" onClick={() => { setEtapa('celular'); setError(''); }} style={{ marginTop: 8, border: 0, background: 'none', color: acento, font: '700 12px Manrope,sans-serif', cursor: 'pointer' }}>Cambiar número</button>
              </label>
            )
          ) : (
            <>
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

            </>
          )}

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
            {cargando ? 'Un momento…' : modo === 'sms' && etapa === 'celular' ? 'Enviarme el código' : 'Entrar'}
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
            ¿Problemas para entrar? Escríbele a Domix al 315 792 4906
          </div>
        </form>
      </div>
    </div>
  );
}
