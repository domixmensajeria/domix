'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Icon, Spinner } from './ui';
import { Tarjeta, Seccion, Aviso, dinero } from './pro';
import { fetchWallet, iniciarRecargaWompi, estadoRecargaWompi } from '../lib/cuenta';
import { medir } from '../lib/medir';

const PELDANOS = [
  { monto: 20000, tag: null },
  { monto: 30000, tag: 'Recomendado' },
  { monto: 50000, tag: null },
  { monto: 100000, tag: null },
];

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'recarga', label: 'Recargas' },
  { id: 'comision', label: 'Comisiones' },
];

function fechaCorta(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  } catch { return ''; }
}

/* "Tu saldo" del conductor (taxi / placa blanca): diseño tipo fintech.
   Todas las recargas se pagan por Wompi (Nequi, tarjeta, PSE o Bancolombia) y se acreditan solas. */
export default function WalletCard({ courierId, acento }) {
  const [w, setW] = useState(null);
  const [abierta, setAbierta] = useState(false);
  const [monto, setMonto] = useState(30000);
  const [filtro, setFiltro] = useState('todos');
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
      if (e.estado === 'aprobada') { medir('recarga_aprobada', { valor: Number(e.monto), currency: 'COP' }); setConfirmando(false); setMsg({ tipo: 'info', t: `¡Recarga de ${dinero(e.monto)} acreditada! Ya puedes recibir servicios.` }); limpiar(); return cargar(); }
      if (e.estado === 'rechazada') { setConfirmando(false); setMsg({ tipo: 'error', t: 'El pago no fue aprobado. No se te cobró. Intenta de nuevo.' }); limpiar(); return; }
      if (++intentos >= 20) { setConfirmando(false); setMsg({ tipo: 'info', t: 'Tu pago sigue en proceso. Apenas Wompi lo confirme, el saldo se acredita solo.' }); limpiar(); return; }
      setTimeout(ciclo, 3000);
    };
    ciclo();
    return () => { vivo = false; };
  }, [courierId, cargar]);

  const movimientos = useMemo(() => {
    const lista = w?.movimientos || [];
    if (filtro === 'todos') return lista.slice(0, 10);
    return lista.filter((m) => m.tipo === filtro).slice(0, 10);
  }, [w?.movimientos, filtro]);

  if (!w?.activo && !w?.piloto_activo && !(w?.viajes_piloto_restantes > 0)) return null;

  const critico = w.activo && !w.puede_recibir;
  const bajo = w.puede_recibir && w.carreras <= 5 && !(w.viajes_piloto_restantes > 0);
  const colorEstado = critico ? 'var(--error)' : bajo ? 'var(--tertiary)' : 'var(--secondary)';
  const textoEstado = critico ? 'Recarga requerida' : bajo ? 'Saldo bajo' : 'Activo';
  const carrerasPorMonto = Math.max(1, Math.floor(Number(monto || 0) / Math.max(Number(w.minimo || 960), 1)));

  const pagarWompi = async () => {
    setBusy(true); setMsg(null);
    const r = await iniciarRecargaWompi(courierId, Number(monto));
    if (!r.ok) { setBusy(false); return setMsg({ tipo: 'error', t: r.mensaje }); }
    medir('recarga_iniciada', { valor: Number(monto), currency: 'COP' });
    window.location.assign(r.url);
  };

  return (
    <Seccion titulo="Billetera Domix">
      <Tarjeta style={{ marginTop: 0 }}>
        {/* Cabecera: estado + saldo */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
            Billetera de comisiones (opcional)
          </span>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 99,
            background: 'var(--surface-container)', color: colorEstado, font: '800 11.5px Manrope,sans-serif',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: colorEstado }} />
            {textoEstado}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <span className="num" style={{ font: '800 34px/1.1 Manrope,sans-serif', letterSpacing: '-.04em', color: critico ? 'var(--error)' : 'inherit' }}>
            {dinero(w.saldo)}
          </span>
          <span style={{ font: '600 13px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
            {w.puede_recibir ? `~${w.carreras} carreras disponibles` : `mínimo ${dinero(w.minimo)}`}
          </span>
        </div>

        <div style={{ height: 8, borderRadius: 99, background: 'var(--surface-container)', marginTop: 14, overflow: 'hidden' }}>
          <div style={{
            width: `${Math.min(100, Math.max(critico ? 4 : 8, (w.carreras / 30) * 100))}%`,
            height: '100%', background: critico ? 'var(--error)' : bajo ? 'var(--tertiary)' : acento,
            borderRadius: 99, transition: 'width .3s ease',
          }} />
        </div>

        {(w.piloto_activo || w.viajes_piloto_restantes > 0) && (
          <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 16, background: 'linear-gradient(135deg, rgba(15,138,109,.12), rgba(15,138,109,.05))', border: '1px solid rgba(15,138,109,.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ font: '800 12.5px/1.35 Manrope,sans-serif', color: '#0f8a6d', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="local_taxi" size={16} fill color="#0f8a6d" />
                Plan Piloto Taxi · {dinero(w.piloto_monto || 20000)} = {w.piloto_viajes || 150} viajes
              </div>
              {w.viajes_piloto_restantes > 0 && (
                <span className="num" style={{ font: '800 12px Manrope,sans-serif', padding: '3px 10px', borderRadius: 99, background: '#0f8a6d', color: '#fff', flex: 'none' }}>
                  {w.viajes_piloto_restantes} disponibles
                </span>
              )}
            </div>
            {w.viajes_piloto_restantes > 0 && (
              <div style={{ height: 5, borderRadius: 99, background: 'rgba(15,138,109,.18)', marginTop: 8, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, Math.round((w.viajes_piloto_restantes / Math.max(1, w.piloto_viajes || 150)) * 100))}%`, height: '100%', background: '#0f8a6d', borderRadius: 99 }} />
              </div>
            )}
          </div>
        )}

        {confirmando && (
          <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', font: '700 13.5px Manrope,sans-serif' }}>
            <Spinner size={18} /> Confirmando tu pago con Wompi…
          </div>
        )}

        {(critico || bajo) && !confirmando && (
          <div style={{ marginTop: 12 }}>
            <Aviso tipo={critico ? 'error' : 'aviso'}>
              {critico
                ? `Recarga al menos ${dinero(w.minimo)} para volver a recibir servicios.`
                : 'Te quedan pocas carreras. Recarga ahora para no desconectarte en hora pico.'}
            </Aviso>
          </div>
        )}

        {w.pendientes > 0 && (
          <div style={{ marginTop: 10, font: '700 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
            Recarga en proceso: {dinero(w.pendientes)}
          </div>
        )}
        {msg && <div style={{ marginTop: 10 }}><Aviso tipo={msg.tipo}>{msg.t}</Aviso></div>}

        {!abierta ? (
          <button
            type="button"
            onClick={() => setAbierta(true)}
            className="dx-toque"
            style={{
              width: '100%', height: 52, marginTop: 16, borderRadius: 16, background: acento, color: '#fff',
              font: '800 14.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <Icon name="add_card" size={19} fill color="#fff" /> Recargar saldo con Wompi
          </button>
        ) : (
          <div style={{ marginTop: 16, padding: 14, borderRadius: 18, background: 'var(--surface-container)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ font: '800 13.5px Manrope,sans-serif' }}>Elige cuánto recargar</span>
              <button type="button" onClick={() => setAbierta(false)} style={{ font: '700 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Cerrar
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {PELDANOS.map((p) => {
                const sel = monto === p.monto;
                return (
                  <button
                    key={p.monto}
                    type="button"
                    onClick={() => setMonto(p.monto)}
                    className="dx-toque"
                    style={{
                      padding: '10px 12px', borderRadius: 14, textAlign: 'left',
                      background: sel ? acento : 'var(--surface)', color: sel ? '#fff' : 'var(--on-surface)',
                      border: sel ? 'none' : '1px solid var(--outline-variant)',
                    }}
                  >
                    <div className="num" style={{ font: '800 15px Manrope,sans-serif' }}>{dinero(p.monto)}</div>
                    {p.tag && (
                      <div style={{ font: '700 10.5px Manrope,sans-serif', opacity: sel ? 0.92 : 0.75, marginTop: 2 }}>
                        {p.tag}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ font: '600 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>
              Equivale a <b style={{ color: 'var(--on-surface)' }}>~{carrerasPorMonto} carreras mínimas</b>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={pagarWompi}
              className="dx-toque"
              style={{
                height: 52, borderRadius: 16, background: acento, color: '#fff',
                font: '800 15px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9,
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy ? <Spinner size={20} /> : <Icon name="lock" size={18} fill color="#fff" />}
              {busy ? 'Abriendo Wompi…' : `Pagar ${dinero(monto)}`}
            </button>

            <div style={{ font: '500 11.5px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)', textAlign: 'center' }}>
              Nequi · PSE · Tarjeta · Bancolombia · Acreditación automática en segundos
            </div>
          </div>
        )}

        {/* Extracto de movimientos */}
        {w.movimientos?.length > 0 && (
          <div style={{ marginTop: 18, borderTop: '1px solid var(--outline-variant)', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <span style={{ font: '800 12.5px Manrope,sans-serif' }}>Movimientos</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {FILTROS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltro(f.id)}
                    style={{
                      padding: '4px 10px', borderRadius: 99, font: '700 11.5px Manrope,sans-serif',
                      background: filtro === f.id ? acento : 'var(--surface-container)',
                      color: filtro === f.id ? '#fff' : 'var(--on-surface-variant)',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {movimientos.length === 0 ? (
              <div style={{ padding: '12px 0', font: '500 12.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Sin movimientos en esta categoría.
              </div>
            ) : (
              movimientos.map((m, i) => {
                const pos = m.monto > 0;
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: i > 0 ? '1px solid var(--outline-variant)' : 'none' }}>
                    <span style={{
                      width: 30, height: 30, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
                      background: 'var(--surface-container)', color: pos ? 'var(--secondary)' : 'var(--on-surface-variant)',
                    }}>
                      <Icon name={pos ? 'add_circle' : 'receipt_long'} size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ font: '700 12.5px Manrope,sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.referencia || m.tipo}
                      </div>
                      <div style={{ font: '500 11px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                        {fechaCorta(m.created_at)}
                      </div>
                    </div>
                    <b className="num" style={{ font: '800 13px Manrope,sans-serif', color: pos ? 'var(--secondary)' : 'inherit' }}>
                      {pos ? '+' : ''}{dinero(m.monto)}
                    </b>
                  </div>
                );
              })
            )}
          </div>
        )}
      </Tarjeta>
    </Seccion>
  );
}
