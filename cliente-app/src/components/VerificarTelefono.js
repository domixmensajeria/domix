'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon, Button, Spinner } from './ui';
import { enviarCodigo, comprobarCodigo, mensajeDe } from '../lib/verificacion';
import { mostrarTelefono } from './CampoTelefono';

/* Hoja inferior para verificar el celular con un código SMS de 6 dígitos.
   Se usa al final del pedido (el pedido ya quedó guardado, solo falta
   confirmar que el número es de quien pide) y para recuperar el historial
   en un dispositivo nuevo. */

const ESPERA_REENVIO = 30;

export default function VerificarTelefono({ telefono, titulo, subtitulo, onVerificado, onCerrar }) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(true);
  const [comprobando, setComprobando] = useState(false);
  const [error, setError] = useState('');
  const [espera, setEspera] = useState(0);
  const [pista, setPista] = useState(null); // modo provisional: código de prueba, sin SMS
  const [longitud, setLongitud] = useState(4);
  const largo = pista ? pista.length : longitud;
  const inicio = useRef(false);

  const enviar = async () => {
    setError('');
    setEnviando(true);
    const r = await enviarCodigo(telefono);
    setEnviando(false);
    if (r?.omitido) return onVerificado?.(r);
    if (!r?.ok) return setError(mensajeDe(r?.error));
    if (r.longitud) setLongitud(r.longitud);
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
  };

  const cambiar = (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, largo);
    setCodigo(v);
    if (v.length === largo) comprobar(v);
  };

  return (
    <div
      onClick={onCerrar}
      style={{ position: 'absolute', inset: 0, zIndex: 300, background: 'var(--scrim, rgba(0,0,0,.45))', display: 'flex', alignItems: 'flex-end', animation: 'dxFadeIn .15s ease' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', background: 'var(--bg)', borderRadius: '26px 26px 0 0', padding: '12px 20px 26px', boxShadow: '0 -14px 34px rgba(0,0,0,.18)', animation: 'dxSube .28s cubic-bezier(.2,.8,.2,1) both' }}
      >
        <span style={{ display: 'block', width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 18px' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <span style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--greenS)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <Icon name="sms" size={23} fill color="var(--green)" />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 19px Manrope,sans-serif', letterSpacing: '-.03em' }}>{titulo || 'Confirma tu celular'}</div>
            <div style={{ font: '500 12.5px/1.4 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
              {subtitulo || 'Tu pedido ya está guardado. Solo falta confirmar que el número es tuyo para enviarlo.'}
            </div>
          </div>
        </div>

        <div style={{ font: '600 13px Manrope,sans-serif', margin: '16px 0 10px' }}>
          {enviando
            ? 'Preparando verificación…'
            : pista
              ? <>Escribe el código de verificación: <b style={{ fontFamily: "'IBM Plex Mono',monospace", letterSpacing: '.12em' }}>{pista}</b></>
              : <>Enviamos un código de {largo} dígitos al <b>{mostrarTelefono(telefono) || telefono}</b></>}
        </div>

        <div style={{ position: 'relative' }}>
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={largo}
            value={codigo}
            onChange={cambiar}
            placeholder={'·'.repeat(largo)}
            aria-label="Código de verificación"
            style={{
              width: '100%', height: 62, borderRadius: 16, background: 'var(--sf)', textAlign: 'center',
              font: "800 30px 'IBM Plex Mono',monospace", letterSpacing: '.5em', paddingLeft: '.5em',
              border: error ? '1.5px solid var(--red)' : '1.5px solid transparent',
            }}
          />
          {comprobando && (
            <span style={{ position: 'absolute', right: 16, top: 0, bottom: 0, display: 'flex', alignItems: 'center' }}>
              <Spinner size={20} />
            </span>
          )}
        </div>

        {error && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 11, color: 'var(--red)', font: '600 12.5px Manrope,sans-serif' }}>
            <Icon name="error" size={17} fill /> {error}
          </div>
        )}

        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 9 }}>
          <Button onClick={() => comprobar()} disabled={codigo.length < largo || comprobando} icon="verified_user" style={{ opacity: codigo.length < largo ? 0.55 : 1 }}>
            Verificar y continuar
          </Button>
          {!pista && (
            <Button variant="outline" onClick={enviar} disabled={espera > 0 || enviando}>
              {espera > 0 ? `Reenviar código en ${espera}s` : 'Reenviar código'}
            </Button>
          )}
          <button type="button" onClick={onCerrar} style={{ font: '700 12.5px Manrope,sans-serif', color: 'var(--mu)', padding: 8 }}>
            Verificar después
          </button>
        </div>

        <div style={{ textAlign: 'center', font: '500 11px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 4 }}>
          Recordaremos este dispositivo para no pedirte el código otra vez. Tu historial de viajes te acompaña en cualquier aparato donde verifiques este número.
        </div>
      </div>
    </div>
  );
}
