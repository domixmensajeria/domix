'use client';

import { useEffect, useState, useCallback } from 'react';
import { Icon } from './ui';
import { Tarjeta, Seccion, Aviso, dinero } from './pro';
import { fetchWallet, solicitarRecarga } from '../lib/cuenta';

const PELDANOS = [20000, 30000, 50000, 100000];

/* "Tu saldo" del conductor de taxi / placa blanca: con la wallet prendida, Domix descuenta su
   comisión al recoger al pasajero y sin saldo no se aceptan servicios. Si está apagada no aparece. */
export default function WalletCard({ courierId, acento }) {
  const [w, setW] = useState(null);
  const [abierta, setAbierta] = useState(false);
  const [monto, setMonto] = useState(30000);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const cargar = useCallback(async () => { if (courierId) setW(await fetchWallet(courierId)); }, [courierId]);
  useEffect(() => { cargar(); }, [cargar]);

  if (!w?.activo) return null;
  const bajo = !w.puede_recibir || w.carreras <= 5;

  const enviar = async () => {
    setBusy(true); setMsg(null);
    const r = await solicitarRecarga(courierId, Number(monto), ref.trim());
    setBusy(false);
    if (!r.ok) return setMsg({ tipo: 'error', t: r.mensaje });
    setMsg({ tipo: 'info', t: 'Listo. Domix revisa tu pago y te carga el saldo en minutos.' });
    setRef(''); setAbierta(false); cargar();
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
        {bajo && (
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
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {PELDANOS.map((p) => (
                <button key={p} type="button" onClick={() => setMonto(p)} className="dx-toque" style={{ height: 38, padding: '0 14px', borderRadius: 99, font: '800 13px Manrope,sans-serif', background: monto === p ? acento : 'var(--surface-container)', color: monto === p ? '#fff' : 'var(--on-surface)' }}>{dinero(p)}</button>
              ))}
            </div>
            <div style={{ font: '600 12.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
              Transfiere el valor por Nequi o Bancolombia al <b>315 792 4906</b> y escribe aquí el número del comprobante.
            </div>
            <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Número del comprobante" aria-label="Número del comprobante" style={{ height: 50, borderRadius: 14, background: 'var(--surface-container)', padding: '0 14px', font: '700 14px Manrope,sans-serif' }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setAbierta(false)} className="dx-toque" style={{ flex: 1, height: 48, borderRadius: 14, background: 'var(--surface-container)', font: '800 14px Manrope,sans-serif' }}>Cancelar</button>
              <button type="button" disabled={busy || ref.trim().length < 4} onClick={enviar} className="dx-toque" style={{ flex: 2, height: 48, borderRadius: 14, background: acento, color: '#fff', font: '800 14px Manrope,sans-serif', opacity: busy || ref.trim().length < 4 ? 0.5 : 1 }}>{busy ? 'Enviando…' : `Enviar recarga de ${dinero(monto)}`}</button>
            </div>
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
