'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, Spinner } from './ui';
import { enviarCodigo, comprobarCodigo, mensajeDe } from '../lib/verificacion';
import { mostrarTelefono } from './CampoTelefono';
import { medir } from '../lib/medir';

/* Verificación del celular por SMS, a pantalla completa (estilo Uber / DiDi / Rappi).
   El pedido ya quedó guardado: aquí solo se confirma que el número es de quien pide.
   - El código se envía solo al abrir.
   - Las casillas se llenan con el teclado, pegando, o solas: iOS sugiere el código sobre el
     teclado y Android lo lee del SMS (Web OTP) sin tocar nada.
   - Error con vibración suave; éxito con confirmación animada antes de continuar. */

const ESPERA_REENVIO = 30;
const WHATSAPP = 'https://wa.me/573157924906?text=No%20me%20llega%20el%20c%C3%B3digo%20SMS%20de%20Domix';

const CSS = `
@keyframes vtSube{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@keyframes vtShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes vtPop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}
@keyframes vtTrazo{to{stroke-dashoffset:0}}
@keyframes vtPulso{0%{box-shadow:0 0 0 0 rgba(95,191,69,.45)}100%{box-shadow:0 0 0 18px rgba(95,191,69,0)}}
@keyframes vtCursor{0%,49%{opacity:1}50%,100%{opacity:0}}
`;

/* Anillo con la cuenta regresiva del reenvío */
function Anillo({ segundos, total }) {
  const r = 11, c = 2 * Math.PI * r;
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <circle cx="14" cy="14" r={r} fill="none" stroke="var(--sf2)" strokeWidth="2.5" />
      <circle cx="14" cy="14" r={r} fill="none" stroke="var(--tx)" strokeWidth="2.5" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - segundos / total)} transform="rotate(-90 14 14)" style={{ transition: 'stroke-dashoffset 1s linear' }} />
    </svg>
  );
}

export default function VerificarTelefono({ telefono, titulo, subtitulo, onVerificado, onCerrar }) {
  const [codigo, setCodigo] = useState('');
  const [fase, setFase] = useState('enviando');   // enviando | listo | fallo | exito
  const [comprobando, setComprobando] = useState(false);
  const [error, setError] = useState('');
  const [sacude, setSacude] = useState(0);
  const [espera, setEspera] = useState(0);
  const [pista, setPista] = useState(null);       // modo de prueba: código fijo, sin SMS
  const [longitud, setLongitud] = useState(6);
  const [ayuda, setAyuda] = useState(false);
  const largo = pista ? pista.length : longitud;
  const inicio = useRef(false);
  const campo = useRef(null);
  const resultado = useRef(null);

  const mostrado = (mostrarTelefono(telefono) || telefono || '').replace(/^[^+\d]*/, '');

  const enviar = useCallback(async () => {
    setError(''); setFase('enviando'); setCodigo('');
    const r = await enviarCodigo(telefono);
    if (r?.omitido) return onVerificado?.(r);
    if (!r?.ok) { setError(mensajeDe(r?.error)); return setFase('fallo'); }
    if (r.longitud) setLongitud(r.longitud);
    if (r.provisional) setPista(r.pista || '1234'); else setEspera(ESPERA_REENVIO);
    setFase('listo');
    medir('sms_enviado');
    setTimeout(() => campo.current?.focus(), 60);
  }, [telefono, onVerificado]);

  useEffect(() => {
    if (inicio.current) return;
    inicio.current = true;
    enviar();
  }, [enviar]);

  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  const comprobar = useCallback(async (valor) => {
    if (valor.length < largo || comprobando) return;
    setComprobando(true); setError('');
    const r = await comprobarCodigo(telefono, valor);
    if (r?.ok) {
      resultado.current = r;
      setComprobando(false);
      setFase('exito');
      medir('sms_verificado');
      return setTimeout(() => onVerificado?.(r), 900);
    }
    setComprobando(false);
    setError(mensajeDe(r?.error));
    setSacude((n) => n + 1);
    setCodigo('');
    setTimeout(() => campo.current?.focus(), 60);
  }, [largo, comprobando, telefono, onVerificado]);

  const poner = (texto) => {
    const v = String(texto || '').replace(/\D/g, '').slice(0, largo);
    setCodigo(v);
    if (error) setError('');
    if (v.length === largo) comprobar(v);
  };

  // Android: lee el código del SMS sin tocar nada (el SMS termina con "@dominio #código")
  useEffect(() => {
    if (fase !== 'listo' || pista || typeof window === 'undefined' || !('OTPCredential' in window)) return;
    const ctl = new AbortController();
    navigator.credentials.get({ otp: { transport: ['sms'] }, signal: ctl.signal })
      .then((o) => { if (o?.code) poner(o.code); })
      .catch(() => {});
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, pista]);

  const casillas = Array.from({ length: largo }, (_, i) => codigo[i] || '');
  const foco = Math.min(codigo.length, largo - 1);
  const ocupado = fase === 'enviando' || comprobando || fase === 'exito';

  return (
    <div role="dialog" aria-modal="true" aria-label={titulo || 'Confirma tu celular'}
      style={{ position: 'absolute', inset: 0, zIndex: 300, background: 'var(--bg)', color: 'var(--tx)', display: 'flex', flexDirection: 'column', animation: 'vtSube .28s cubic-bezier(.2,.8,.2,1) both' }}>
      <style>{CSS}</style>

      {/* Barra superior */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'calc(10px + env(safe-area-inset-top,0px)) 14px 0' }}>
        <button type="button" onClick={onCerrar} aria-label="Volver" className="dx-toque" style={{ width: 44, height: 44, borderRadius: 99, background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow_back" size={22} color="var(--tx)" />
        </button>
        <button type="button" onClick={() => setAyuda((a) => !a)} className="dx-toque" style={{ height: 40, padding: '0 16px', borderRadius: 99, background: 'var(--sf)', font: '700 13px Manrope,sans-serif' }}>
          Ayuda
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '26px 24px 24px', maxWidth: 460, width: '100%', margin: '0 auto' }}>
        {fase === 'exito' ? (
          <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <span style={{ width: 92, height: 92, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'vtPop .5s cubic-bezier(.2,.8,.2,1) both, vtPulso 1s ease-out .3s 1' }}>
              <svg width="46" height="46" viewBox="0 0 46 46" fill="none"><path d="M11 24l9 9 16-18" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" strokeDashoffset="48" style={{ animation: 'vtTrazo .45s ease .25s forwards' }} /></svg>
            </span>
            <div style={{ font: '800 26px/1.15 Manrope,sans-serif', letterSpacing: '-.035em', marginTop: 26 }}>Número verificado</div>
            <div style={{ font: '500 15px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 8 }}>Tu pedido ya está en marcha.</div>
          </div>
        ) : (
          <>
            <h1 style={{ font: '800 30px/1.12 Manrope,sans-serif', letterSpacing: '-.04em', margin: 0 }}>
              {titulo || (pista ? 'Escribe el código' : `Ingresa el código de ${largo} dígitos`)}
            </h1>
            <p style={{ font: '500 15.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', margin: '12px 0 0' }}>
              {fase === 'enviando' ? 'Enviando el SMS a ' : pista ? 'Número a confirmar: ' : 'Lo enviamos por SMS al '}
              <b style={{ color: 'var(--tx)', whiteSpace: 'nowrap' }}>{mostrado}</b>
              {subtitulo ? <><br />{subtitulo}</> : null}
            </p>

            {pista && (
              <div style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderRadius: 99, background: 'var(--amberS)', color: 'var(--amber)', font: '800 13px Manrope,sans-serif' }}>
                Modo de prueba · código <span style={{ fontFamily: "'IBM Plex Mono',monospace", letterSpacing: '.12em' }}>{pista}</span>
              </div>
            )}

            {/* Casillas */}
            <div onClick={() => campo.current?.focus()} key={sacude}
              style={{ position: 'relative', display: 'flex', gap: 9, marginTop: 30, animation: sacude ? 'vtShake .4s ease' : 'none' }}>
              {casillas.map((d, i) => {
                const activa = i === foco && !ocupado && codigo.length < largo;
                const llena = Boolean(d);
                return (
                  <span key={i} aria-hidden style={{
                    flex: 1, height: 64, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                    font: "800 28px 'IBM Plex Mono',monospace", background: 'var(--sf)',
                    border: `2px solid ${error ? 'var(--red)' : activa ? 'var(--tx)' : llena ? 'var(--sf2)' : 'transparent'}`,
                    transition: 'border-color .15s, transform .15s', transform: llena ? 'scale(1.02)' : 'none',
                    opacity: fase === 'enviando' ? 0.5 : 1,
                  }}>
                    {d}
                    {activa && !d && <i style={{ width: 2, height: 28, background: 'var(--tx)', borderRadius: 2, animation: 'vtCursor 1s steps(1) infinite' }} />}
                  </span>
                );
              })}
              <input ref={campo} autoFocus inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={largo * 2} value={codigo}
                onChange={(e) => poner(e.target.value)} onPaste={(e) => { e.preventDefault(); poner(e.clipboardData.getData('text')); }}
                disabled={fase === 'enviando' || fase === 'fallo'} aria-label="Código de verificación"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16 }} />
            </div>

            {/* Estado */}
            <div style={{ minHeight: 56, marginTop: 18 }}>
              {error ? (
                <div role="alert" style={{ display: 'flex', gap: 9, alignItems: 'center', font: '700 14px/1.4 Manrope,sans-serif', color: 'var(--red)' }}>
                  <Icon name="error" size={19} fill /> {error}
                </div>
              ) : comprobando ? (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', font: '600 14px Manrope,sans-serif', color: 'var(--mu)' }}><Spinner size={18} /> Verificando…</div>
              ) : fase === 'enviando' ? (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', font: '600 14px Manrope,sans-serif', color: 'var(--mu)' }}><Spinner size={18} /> Enviando tu código…</div>
              ) : fase === 'listo' && !pista ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: '600 14px Manrope,sans-serif', color: 'var(--green)' }}><Icon name="check_circle" size={19} fill /> SMS enviado</div>
              ) : null}
            </div>

            {/* Reenviar */}
            {!pista && fase !== 'enviando' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                {espera > 0 ? (
                  <>
                    <Anillo segundos={espera} total={ESPERA_REENVIO} />
                    <span style={{ font: '600 14.5px Manrope,sans-serif', color: 'var(--mu)' }}>Puedes pedir otro código en <b style={{ color: 'var(--tx)' }}>{espera}s</b></span>
                  </>
                ) : (
                  <button type="button" onClick={enviar} disabled={fase === 'enviando'} className="dx-toque"
                    style={{ height: 46, padding: '0 20px', borderRadius: 99, background: 'var(--sf)', font: '800 14px Manrope,sans-serif', display: 'flex', alignItems: 'center', gap: 8, opacity: fase === 'enviando' ? 0.5 : 1 }}>
                    <Icon name="refresh" size={18} /> Enviar un código nuevo
                  </button>
                )}
              </div>
            )}

            {/* Ayuda */}
            {(ayuda || fase === 'fallo' || (!pista && espera === 0 && fase === 'listo')) && (
              <div style={{ marginTop: 26, padding: 18, borderRadius: 20, background: 'var(--sf)' }}>
                <div style={{ font: '800 15px Manrope,sans-serif', marginBottom: 6 }}>¿No te llega el SMS?</div>
                <ul style={{ margin: 0, paddingLeft: 18, font: '500 13.5px/1.7 Manrope,sans-serif', color: 'var(--mu)' }}>
                  <li>Puede tardar hasta un minuto.</li>
                  <li>Revisa que el número sea <b style={{ color: 'var(--tx)' }}>{mostrado}</b>.</li>
                  <li>Con poca señal, prueba con datos o Wi-Fi.</li>
                </ul>
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <a href={WHATSAPP} target="_blank" rel="noreferrer" className="dx-toque" style={{ height: 44, padding: '0 18px', borderRadius: 99, background: 'var(--tx)', color: 'var(--bg)', font: '800 13.5px Manrope,sans-serif', display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
                    <Icon name="chat" size={17} fill color="var(--bg)" /> Escribirnos por WhatsApp
                  </a>
                  <button type="button" onClick={onCerrar} className="dx-toque" style={{ height: 44, padding: '0 18px', borderRadius: 99, background: 'var(--bg)', border: '1px solid var(--sf2)', font: '700 13.5px Manrope,sans-serif' }}>Cambiar número</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {fase !== 'exito' && (
        <div style={{ padding: '0 24px calc(18px + env(safe-area-inset-bottom,0px))', maxWidth: 460, width: '100%', margin: '0 auto' }}>
          <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', font: '500 12px/1.55 Manrope,sans-serif', color: 'var(--mu)' }}>
            <Icon name="lock" size={15} fill color="var(--mu)" />
            <span>Usamos tu número para confirmar el pedido y avisarte de tu viaje. Si no verificas, el pedido no se activa.</span>
          </div>
          <button type="button" onClick={onCerrar} style={{ marginTop: 10, font: '700 13px Manrope,sans-serif', color: 'var(--mu)', padding: '8px 0' }}>Verificar después</button>
        </div>
      )}
    </div>
  );
}
