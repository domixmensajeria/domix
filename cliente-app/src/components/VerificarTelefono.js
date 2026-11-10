'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon, Button, Spinner } from './ui';
import { enviarCodigo, comprobarCodigo, mensajeDe } from '../lib/verificacion';
import { mostrarTelefono } from './CampoTelefono';

/* Hoja inferior para confirmar el celular con un código SMS.
   Aparece al final del pedido: el pedido ya quedó guardado y el número es la cuenta.
   Abre al instante, envía el código solo y las casillas se llenan con el teclado
   o con el SMS (Android lo lee solo, iOS lo sugiere sobre el teclado). */

const ESPERA_REENVIO = 30;

export default function VerificarTelefono({ telefono, titulo, subtitulo, onVerificado, onCerrar }) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(true);
  const [enviado, setEnviado] = useState(false);
  const [comprobando, setComprobando] = useState(false);
  const [error, setError] = useState('');
  const [espera, setEspera] = useState(0);
  const [pista, setPista] = useState(null); // modo provisional: código de prueba, sin SMS
  const [longitud, setLongitud] = useState(6);
  const largo = pista ? pista.length : longitud;
  const inicio = useRef(false);
  const campo = useRef(null);

  const enviar = async () => {
    setError('');
    setEnviando(true);
    setCodigo('');
    const r = await enviarCodigo(telefono);
    setEnviando(false);
    if (r?.omitido) return onVerificado?.(r);
    if (!r?.ok) return setError(mensajeDe(r?.error));
    if (r.longitud) setLongitud(r.longitud);
    setEnviado(true);
    if (r.provisional) return setPista(r.pista || '1234');
    setEspera(ESPERA_REENVIO);
  };

  useEffect(() => {
    if (inicio.current) return;
    inicio.current = true;
    enviar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  const comprobar = async (valor = codigo) => {
    if (valor.length < largo || comprobando) return;
    setComprobando(true);
    setError('');
    const r = await comprobarCodigo(telefono, valor);
    setComprobando(false);
    if (r?.ok) return onVerificado?.(r);
    setError(mensajeDe(r?.error));
    setCodigo('');
    campo.current?.focus();
  };

  const cambiar = (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, largo);
    setCodigo(v);
    if (v.length === largo) comprobar(v);
  };

  // Sin la bandera: el emoji no se ve en todos los equipos y el número es lo que importa
  const mostrado = (mostrarTelefono(telefono) || telefono).replace(/^[^+\d]*/, '');
  const casillas = Array.from({ length: largo }, (_, i) => codigo[i] || '');
  const foco = Math.min(codigo.length, largo - 1);
  const listo = codigo.length === largo && !comprobando && !enviando;

  return (
    <div
      onClick={onCerrar}
      style={{ position: 'absolute', inset: 0, zIndex: 300, background: 'rgba(10,10,10,.42)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', animation: 'dxFade .18s ease both' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo || 'Confirma tu celular'}
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 460, background: 'var(--bg)', color: 'var(--tx)', borderRadius: '28px 28px 0 0', padding: '10px 20px calc(22px + env(safe-area-inset-bottom, 0px))', boxShadow: 'var(--sh3)', animation: 'dxSubeHoja .26s cubic-bezier(.2,.8,.2,1) both' }}
      >
        <span style={{ display: 'block', width: 40, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 18px' }} />

        {/* Por qué pedimos el número: directo, sin relleno */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ width: 54, height: 54, borderRadius: 19, background: 'linear-gradient(150deg,#3f9a2f 0%,#2F7A24 55%,#1d4d16 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', boxShadow: '0 10px 24px rgba(47,122,36,.3)' }}>
            <Icon name="sms" size={27} fill color="#fff" />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ font: '800 21px/1.15 Manrope,sans-serif', letterSpacing: '-.03em' }}>{titulo || 'Confirma tu celular'}</div>
            <div style={{ font: '500 13.5px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 5 }}>
              {subtitulo || 'Por seguridad, necesitamos tu número para confirmar tu pedido.'}
            </div>
          </div>
        </div>

        {/* El número es la cuenta: se crea solo con este dato */}
        <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px', borderRadius: 18, background: 'var(--sf)' }}>
          <span style={{ width: 38, height: 38, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', boxShadow: 'var(--sh2)' }}>
            <Icon name="call" size={18} fill color="var(--tx)" />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 15.5px Manrope,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mostrado}</div>
            <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
              {enviando ? 'Enviando tu código…' : pista ? 'Listo para confirmar' : enviado ? 'Código enviado por SMS' : 'No pudimos enviar el código'}
            </div>
          </div>
          {enviando
            ? <Spinner size={20} />
            : enviado && <Icon name="check_circle" size={22} fill color="var(--green)" />}
        </div>

        {pista && (
          <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 11px', borderRadius: 99, background: 'var(--amberS)', color: 'var(--amber)', font: '800 12.5px Manrope,sans-serif' }}>
            Código de prueba: <span style={{ fontFamily: "'IBM Plex Mono',monospace", letterSpacing: '.1em' }}>{pista}</span>
          </div>
        )}

        {/* Casillas del código: un toque en cualquiera abre el teclado */}
        <div
          onClick={() => campo.current?.focus()}
          style={{ position: 'relative', display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}
        >
          {casillas.map((d, i) => {
            const activa = i === foco && !enviando && !comprobando && codigo.length < largo;
            return (
              <span
                key={i}
                aria-hidden
                style={{
                  flex: 1, maxWidth: 52, height: 60, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  font: "800 26px 'IBM Plex Mono',monospace", background: 'var(--sf)',
                  border: `1.5px solid ${error ? 'var(--red)' : activa ? 'var(--green)' : 'transparent'}`,
                  boxShadow: activa ? '0 0 0 4px var(--greenS)' : 'none',
                  transition: 'border-color .15s, box-shadow .15s',
                }}
              >
                {d}
              </span>
            );
          })}
          <input
            ref={campo}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={largo}
            value={codigo}
            onChange={cambiar}
            disabled={enviando}
            aria-label="Código de verificación"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16 }}
          />
          {comprobando && (
            <span style={{ position: 'absolute', right: 8, top: -26 }}><Spinner size={18} /></span>
          )}
        </div>

        {error && (
          <div role="alert" style={{ display: 'flex', gap: 9, alignItems: 'center', marginTop: 14, padding: '11px 13px', borderRadius: 14, background: 'var(--redS)', color: 'var(--red)', font: '600 12.5px/1.4 Manrope,sans-serif' }}>
            <Icon name="error" size={18} fill /> {error}
          </div>
        )}

        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Button onClick={() => comprobar()} disabled={!listo} icon="verified_user" style={{ opacity: listo || comprobando ? 1 : 0.5 }}>
            {comprobando ? 'Verificando…' : 'Confirmar mi número'}
          </Button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            {!pista ? (
              <button
                type="button"
                onClick={enviar}
                disabled={espera > 0 || enviando}
                style={{ font: '700 13px Manrope,sans-serif', color: espera > 0 || enviando ? 'var(--mu)' : 'var(--tx)', padding: '8px 2px' }}
              >
                {espera > 0 ? `Reenviar en ${espera}s` : 'Reenviar código'}
              </button>
            ) : <span />}
            <button type="button" onClick={onCerrar} style={{ font: '700 13px Manrope,sans-serif', color: 'var(--mu)', padding: '8px 2px' }}>
              Verificar después
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 10, font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)' }}>
          <Icon name="lock" size={14} fill color="var(--mu)" />
          <span>Lo usamos para confirmar tu pedido y avisarte del viaje. Tu cuenta se crea con este número; tus datos los completas después. Si no verificas, tu pedido no se activa.</span>
        </div>
      </div>
    </div>
  );
}
