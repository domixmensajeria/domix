'use client';

import { useEffect, useState, useCallback } from 'react';
import { Icon, Spinner } from './ui';
import { Tarjeta, Seccion, Aviso, dinero } from './pro';
import { fetchWallet, iniciarRecargaWompi, estadoRecargaWompi } from '../lib/cuenta';

const PELDANOS = [20000, 30000, 50000, 100000];

/* "Tu saldo" del conductor de taxi / placa blanca: con la wallet prendida, Domix descuenta su
   comisión al recoger al pasajero y sin saldo no se aceptan servicios.
   Todas las recargas se pagan por Wompi (el conductor elige Nequi, tarjeta o PSE allá) y se acreditan solas. */
export default function WalletCard({ courierId, acento }) {
  const [w, setW] = useState(null);
  const [abierta, setAbierta] = useState(false);
  const [monto, setMonto] = useState(30000);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [confirmando, setConfirmando] = useState(false);

  const cargar = useCallback(async () => { if (courierId) setW(await fetchWallet(courierId)); }, [courierId]);
  useEffect(() => { cargar(); }, [cargar]);

  // Al volver de Wompi (?recarga=DX-...): se espera la confirmación y se muestra el resultado
  useEffect(() => {
    if (typeof window === 'undefined' || !courierId) return undefined;
    const referencia = new URLSearchParams(window.location.search).get('recarga');
    if (!referencia) return undefined;
    let vivo = true; let intentos = 0;
    setConfirmando(true);
    const limpiar = () => { try { window.history.replaceState({}, '', window.location.pathname); } catch { /* ignorar */ } };
    const ciclo = async () => {
      const e = await estadoRecargaWompi(referencia);
      if (!vivo) return;
      if (e.estado === 'aprobada') { setConfirmando(false); setMsg({ tipo: 'info', t: `¡Recarga de ${dinero(e.monto)} acreditada! Ya puedes recibir servicios.` }); limpiar(); return cargar(); }
      if (e.estado === 'rechazada') { setConfirmando(false); setMsg({ tipo: 'error', t: 'El pago no fue aprobado. No se te cobró. Intenta de nuevo.' }); limpiar(); return; }
      if (++intentos >= 20) { setConfirmando(false); setMsg({ tipo: 'info', t: 'Tu pago sigue en proceso. Apenas Wompi lo confirme, el saldo se acredita solo.' }); limpiar(); return; }
      setTimeout(ciclo, 3000);
    };
    ciclo();
    return () => { vivo = false; };
  }, [courierId, cargar]);

  if (!w?.activo) return null;
  const bajo = !w.puede_recibir || w.carreras <= 5;

  const pagarWompi = async () => {
    setBusy(true); setMsg(null);
    const r = await iniciarRecargaWompi(courierId, Number(monto));
    if (!r.ok) { setBusy(false); return setMsg({ tipo: 'error', t: r.mensaje }); }
    window.location.assign(r.url);   // se sale a Wompi; vuelve a /ganancias?recarga=...
  };

  return (
    <Seccion titulo="Tu saldo">
      <Tarjeta style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <span className="num" style={{ font: '800 30px Manrope,sans-serif', letterSpacing: '-.04em', color: w.puede_recibir ? 'inherit' : 'var(--error)' }}>{dinero(w.saldo)}</span>
          <span style={{ font: '600 13px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
            {w.puede_recibir ? `te alcanza para ~${w.carreras} carreras` : 'sin saldo para recibir servicios'}
          </span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: 'var(--surface-container)', marginTop: 12, overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, (w.carreras / 30) * 100)}%`, height: '100%', background: bajo ? 'var(--error)' : acento, borderRadius: 99 }} />
        </div>
        {confirmando && (
          <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', font: '700 13.5px Manrope,sans-serif' }}><Spinner size={18} /> Confirmando tu pago con Wompi…</div>
        )}
        {bajo && !confirmando && (
          <div style={{ marginTop: 12 }}>
            <Aviso tipo={w.puede_recibir ? 'aviso' : 'error'}>
              {w.puede_recibir ? 'Te quedan pocas carreras. Recarga para no quedarte sin servicios.' : `Recarga para seguir recibiendo servicios (mínimo ${dinero(w.minimo)}).`}
            </Aviso>
          </div>
        )}
        {w.pendientes > 0 && <div style={{ marginTop: 10, font: '700 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Recarga en revisión: {dinero(w.pendientes)}</div>}
        {msg && <div style={{ marginTop: 10 }}><Aviso tipo={msg.tipo}>{msg.t}</Aviso></div>}

        {!abierta ? (
          <button type="button" onClick={() => setAbierta(true)} className="dx-toque" style={{ width: '100%', height: 50, marginTop: 14, borderRadius: 16, background: acento, color: '#fff', font: '800 14.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name="add_card" size={19} fill color="#fff" /> Recargar saldo
          </button>
        ) : (
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ font: '700 13px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>¿Cuánto quieres recargar?</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {PELDANOS.map((p) => (
                <button key={p} type="button" onClick={() => setMonto(p)} className="dx-toque" style={{ height: 40, padding: '0 15px', borderRadius: 99, font: '800 13.5px Manrope,sans-serif', background: monto === p ? acento : 'var(--surface-container)', color: monto === p ? '#fff' : 'var(--on-surface)' }}>{dinero(p)}</button>
              ))}
            </div>

            <button type="button" disabled={busy} onClick={pagarWompi} className="dx-toque" style={{ height: 54, borderRadius: 16, background: acento, color: '#fff', font: '800 15px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, opacity: busy ? 0.6 : 1 }}>
              {busy ? <Spinner size={20} /> : <Icon name="lock" size={18} fill color="#fff" />} {busy ? 'Abriendo el pago…' : `Pagar ${dinero(monto)}`}
            </button>
            <div style={{ font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>Eliges cómo pagar en Wompi: Nequi, tarjeta o PSE. El saldo se acredita solo, en segundos.</div>
            <button type="button" onClick={() => setAbierta(false)} style={{ font: '700 13px Manrope,sans-serif', padding: 6 }}>Cancelar</button>
          </div>
        )}

        {w.movimientos?.length > 0 && (
          <div style={{ marginTop: 16, borderTop: '1px solid var(--outline-variant)', paddingTop: 8 }}>
            {w.movimientos.slice(0, 6).map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', font: '600 12.5px Manrope,sans-serif' }}>
                <span style={{ color: 'var(--on-surface-variant)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.referencia || m.tipo}</span>
                <b className="num" style={{ color: m.monto > 0 ? 'var(--secondary)' : 'inherit' }}>{m.monto > 0 ? '+' : ''}{dinero(m.monto)}</b>
              </div>
            ))}
          </div>
        )}
      </Tarjeta>
    </Seccion>
  );
}
