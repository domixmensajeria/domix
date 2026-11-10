'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './ui';
import { supabase } from '../lib/supabaseClient';

/* Chat del pedido: mensajes, notas de voz y llamada, entre el cliente y su conductor o repartidor.

   Es el mismo componente en las dos apps. El conductor se identifica con su sesión; el cliente con
   su código de seguimiento y su celular. Las respuestas se piden cada 3 segundos mientras el chat
   está abierto, y las notas de voz se descargan solo cuando alguien las reproduce. */

const MAX_SEG = 45;

const RAPIDAS = {
  conductor: ['Ya voy en camino', 'Ya llegué', 'Estoy afuera', '¿Dónde te encuentras?', 'Gracias'],
  cliente: ['¿Ya vienes?', 'Ya salgo', 'Estoy en la puerta', 'Te espero aquí', 'Gracias'],
};

const hora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true });
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Una nota de voz: se descarga al pulsar play, con barra de avance */
function NotaDeVoz({ msg, mio, pedir }) {
  const [estado, setEstado] = useState('quieta'); // quieta | cargando | sonando
  const [avance, setAvance] = useState(0);
  const audio = useRef(null);

  useEffect(() => () => { audio.current?.pause(); }, []);

  const alternar = async () => {
    if (estado === 'sonando') { audio.current?.pause(); return setEstado('quieta'); }
    if (!audio.current) {
      setEstado('cargando');
      const r = await pedir(msg.id);
      if (!r?.ok) return setEstado('quieta');
      const a = new Audio(`data:${r.mime || 'audio/webm'};base64,${r.b64}`);
      a.ontimeupdate = () => setAvance(a.duration ? a.currentTime / a.duration : 0);
      a.onended = () => { setEstado('quieta'); setAvance(0); };
      audio.current = a;
    }
    try { await audio.current.play(); setEstado('sonando'); } catch { setEstado('quieta'); }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 190 }}>
      <button type="button" onClick={alternar} aria-label="Reproducir nota de voz" style={{ width: 38, height: 38, borderRadius: '50%', flex: 'none', background: mio ? 'rgba(255,255,255,.22)' : 'var(--sf2, rgba(0,0,0,.08))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'inherit' }}>
        <Icon name={estado === 'sonando' ? 'pause' : estado === 'cargando' ? 'sync' : 'play_arrow'} size={22} fill />
      </button>
      <div style={{ flex: 1 }}>
        <div style={{ height: 4, borderRadius: 99, background: mio ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.14)', overflow: 'hidden' }}>
          <div style={{ width: `${avance * 100}%`, height: '100%', background: mio ? '#fff' : 'currentColor', transition: 'width .2s linear' }} />
        </div>
        <div style={{ font: '600 11px Manrope,sans-serif', opacity: 0.75, marginTop: 5 }}>{mmss(msg.seg || 0)}</div>
      </div>
    </div>
  );
}

export default function ChatPedido({ codigo, phone = null, token = null, otro = 'tu conductor', telefono = null, acento = '#16a34a', onClose, onLeidos }) {
  const [mensajes, setMensajes] = useState([]);
  const [rol, setRol] = useState(null);
  const [abierto, setAbierto] = useState(true);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [grabando, setGrabando] = useState(false);
  const [seg, setSeg] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const fin = useRef(null);
  const ultimo = useRef(0);
  const rec = useRef(null);
  const trozos = useRef([]);
  const reloj = useRef(null);
  const cancelado = useRef(false);

  const args = useCallback((extra = {}) => ({ p_codigo: codigo, p_phone: phone, p_token: token, ...extra }), [codigo, phone, token]);

  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc('chat_listar', args({ p_desde: ultimo.current }));
    if (!data?.ok) return;
    setRol(data.rol);
    setAbierto(!!data.abierto);
    if (data.mensajes?.length) {
      ultimo.current = data.mensajes[data.mensajes.length - 1].id;
      setMensajes((m) => [...m, ...data.mensajes.filter((x) => !m.some((y) => y.id === x.id))]);
    }
    onLeidos?.();
  }, [args, onLeidos]);

  useEffect(() => {
    cargar();
    const id = setInterval(() => { if (document.visibilityState === 'visible') cargar(); }, 3000);
    return () => clearInterval(id);
  }, [cargar]);

  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [mensajes.length, grabando]);

  const pedirAudio = useCallback(async (id) => {
    const { data } = await supabase.rpc('chat_audio', args({ p_id: id }));
    return data;
  }, [args]);

  const enviar = async ({ t = null, audio = null, mime = null, dur = null } = {}) => {
    setError('');
    setEnviando(true);
    const { data, error: err } = await supabase.rpc('chat_enviar', args({ p_texto: t, p_audio: audio, p_mime: mime, p_seg: dur }));
    setEnviando(false);
    if (err || !data?.ok) {
      setError(data?.error === 'chat_cerrado' ? 'Este chat ya se cerró.' : data?.error === 'demasiados' ? 'Vas muy rápido. Espera un momento.' : 'No se pudo enviar. Intenta de nuevo.');
      return false;
    }
    cargar();
    return true;
  };

  const enviarTexto = async (e, directo) => {
    e?.preventDefault();
    const t = (directo ?? texto).trim();
    if (!t || enviando) return;
    if (await enviar({ t })) setTexto('');
  };

  /* ---- Nota de voz ---- */
  const empezar = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setError('Tu celular no permite grabar notas de voz desde el navegador.');
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const tipo = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported?.(m));
      const r = new MediaRecorder(flujo, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 24000 });
      trozos.current = [];
      cancelado.current = false;
      r.ondataavailable = (ev) => { if (ev.data?.size) trozos.current.push(ev.data); };
      r.onstop = async () => {
        flujo.getTracks().forEach((p) => p.stop());
        clearInterval(reloj.current);
        setGrabando(false);
        if (cancelado.current || !trozos.current.length) return;
        const mime = (r.mimeType || tipo || 'audio/webm').split(';')[0];
        const blob = new Blob(trozos.current, { type: mime });
        const dur = Math.max(1, Math.round((Date.now() - r.inicio) / 1000));
        const b64 = await new Promise((ok) => { const f = new FileReader(); f.onloadend = () => ok(String(f.result).split(',')[1] || ''); f.readAsDataURL(blob); });
        if (b64.length > 255000) return setError('La nota quedó muy larga. Graba una más corta.');
        await enviar({ audio: b64, mime, dur });
      };
      r.inicio = Date.now();
      r.start();
      rec.current = r;
      setSeg(0);
      setGrabando(true);
      reloj.current = setInterval(() => {
        const s = Math.round((Date.now() - r.inicio) / 1000);
        setSeg(s);
        if (s >= MAX_SEG && r.state === 'recording') r.stop();
      }, 250);
    } catch {
      setError('Permite el micrófono para enviar notas de voz.');
    }
  };
  const terminar = () => { if (rec.current?.state === 'recording') rec.current.stop(); };
  const descartar = () => { cancelado.current = true; if (rec.current?.state === 'recording') rec.current.stop(); else setGrabando(false); };
  useEffect(() => () => { cancelado.current = true; clearInterval(reloj.current); if (rec.current?.state === 'recording') rec.current.stop(); }, []);

  const rapidas = RAPIDAS[rol === 'conductor' ? 'conductor' : 'cliente'];

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 700, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(8,10,14,.5)', backdropFilter: 'blur(3px)', animation: 'dxFade .2s both' }}>
      <button type="button" aria-label="Cerrar chat" onClick={onClose} style={{ flex: 1 }} />
      <div style={{ display: 'flex', flexDirection: 'column', height: '82%', background: 'var(--bg, var(--surface, #fff))', color: 'var(--tx, var(--on-surface, #111))', borderRadius: '26px 26px 0 0', boxShadow: '0 -14px 40px rgba(0,0,0,.3)', overflow: 'hidden', animation: 'dxSubeHoja .3s cubic-bezier(.2,.8,.2,1) both' }}>
        {/* Cabecera */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--bd2, rgba(0,0,0,.08))' }}>
          <span style={{ width: 42, height: 42, borderRadius: '50%', background: acento, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 16px Manrope,sans-serif', flex: 'none' }}>{(otro || 'D')[0].toUpperCase()}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{otro}</div>
            <div style={{ font: '600 11.5px Manrope,sans-serif', color: abierto ? '#16a34a' : 'var(--mu, #888)', marginTop: 1 }}>{abierto ? 'Chat del pedido' : 'Chat cerrado'}</div>
          </div>
          {telefono && (
            <a href={`tel:${telefono}`} aria-label="Llamar" style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(34,197,94,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <Icon name="call" size={20} fill color="#16a34a" />
            </a>
          )}
          <button type="button" onClick={onClose} aria-label="Cerrar" style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--sf, rgba(0,0,0,.06))', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', color: 'inherit' }}>
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Mensajes */}
        <div className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 14px 6px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {mensajes.length === 0 && (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--mu, #888)', font: '500 13px/1.5 Manrope,sans-serif', maxWidth: 250 }}>
              <Icon name="forum" size={34} fill color={acento} />
              <div style={{ font: '800 15px Manrope,sans-serif', color: 'var(--tx, inherit)', margin: '8px 0 4px' }}>Escríbele o mándale una nota de voz</div>
              Aquí pueden coordinar la entrega sin compartir sus números.
            </div>
          )}
          {mensajes.map((m) => {
            const mio = m.rol === rol;
            return (
              <div key={m.id} style={{ display: 'flex', justifyContent: mio ? 'flex-end' : 'flex-start' }}>
                <div style={{ maxWidth: '82%', padding: '9px 13px 7px', borderRadius: mio ? '18px 18px 5px 18px' : '18px 18px 18px 5px', background: mio ? acento : 'var(--sf, rgba(0,0,0,.07))', color: mio ? '#fff' : 'inherit' }}>
                  {m.audio ? <NotaDeVoz msg={m} mio={mio} pedir={pedirAudio} /> : <div style={{ font: '500 14.5px/1.4 Manrope,sans-serif', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.texto}</div>}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, font: '600 10px Manrope,sans-serif', opacity: 0.7, marginTop: 3 }}>
                    {hora(m.creado_at)}
                    {mio && <Icon name={m.leido ? 'done_all' : 'check'} size={13} />}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={fin} />
        </div>

        {/* Pie: respuestas rápidas + escribir/grabar */}
        <div style={{ padding: '8px 12px 14px', borderTop: '1px solid var(--bd2, rgba(0,0,0,.08))' }}>
          {error && <div role="alert" style={{ font: '600 12px Manrope,sans-serif', color: '#dc2626', padding: '0 4px 8px' }}>{error}</div>}
          {!abierto ? (
            <div style={{ textAlign: 'center', font: '600 13px Manrope,sans-serif', color: 'var(--mu, #888)', padding: '10px 0' }}>El chat se cerró porque el pedido ya terminó.</div>
          ) : grabando ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button type="button" onClick={descartar} aria-label="Descartar" style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--sf, rgba(0,0,0,.07))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', flex: 'none' }}>
                <Icon name="delete" size={22} fill />
              </button>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, height: 48, padding: '0 16px', borderRadius: 99, background: 'rgba(220,38,38,.1)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#dc2626', animation: 'dxGlow 1s infinite' }} />
                <span className="num" style={{ font: '800 15px Manrope,sans-serif', color: '#dc2626' }}>{mmss(seg)}</span>
                <span style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu, #888)', marginLeft: 'auto' }}>máx. {MAX_SEG}s</span>
              </div>
              <button type="button" onClick={terminar} aria-label="Enviar nota de voz" style={{ width: 48, height: 48, borderRadius: '50%', background: acento, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="send" size={21} fill color="#fff" />
              </button>
            </div>
          ) : (
            <>
              <div className="sb" style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 9 }}>
                {rapidas.map((q) => (
                  <button key={q} type="button" onClick={() => enviarTexto(null, q)} style={{ flex: 'none', padding: '8px 13px', borderRadius: 99, background: 'var(--sf, rgba(0,0,0,.07))', font: '700 12px Manrope,sans-serif', color: 'inherit', whiteSpace: 'nowrap' }}>{q}</button>
                ))}
              </div>
              <form onSubmit={enviarTexto} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <input
                  value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe un mensaje" maxLength={600}
                  style={{ flex: 1, minWidth: 0, height: 48, padding: '0 16px', borderRadius: 99, background: 'var(--sf, rgba(0,0,0,.07))', font: '500 15px Manrope,sans-serif', color: 'inherit' }}
                />
                {texto.trim() ? (
                  <button type="submit" disabled={enviando} aria-label="Enviar" style={{ width: 48, height: 48, borderRadius: '50%', background: acento, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', opacity: enviando ? 0.6 : 1 }}>
                    <Icon name="send" size={21} fill color="#fff" />
                  </button>
                ) : (
                  <button type="button" onClick={empezar} aria-label="Grabar nota de voz" style={{ width: 48, height: 48, borderRadius: '50%', background: acento, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name="mic" size={23} fill color="#fff" />
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Cuántos mensajes sin leer hay en un pedido (para la insignia del botón de chat) */
export function useChatNoLeidos({ codigo, phone = null, token = null, activo = true }) {
  const [n, setN] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const recargar = useCallback(async () => {
    if (!codigo) return;
    const { data } = await supabase.rpc('chat_no_leidos', { p_codigo: codigo, p_phone: phone, p_token: token });
    if (data?.ok) { setN(Number(data.no_leidos) || 0); setAbierto(!!data.abierto); }
  }, [codigo, phone, token]);
  useEffect(() => {
    if (!activo || !codigo) return undefined;
    recargar();
    // También con la pestaña en segundo plano (el navegador la frena a ~1 vez por minuto): así el aviso de mensaje nuevo llega
    const id = setInterval(() => recargar(), 8000);
    return () => clearInterval(id);
  }, [activo, codigo, recargar]);
  return { noLeidos: n, abierto, recargar };
}
