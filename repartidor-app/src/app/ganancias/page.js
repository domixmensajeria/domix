'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Icon, Spinner } from '../../components/ui';
import { useCourierSession } from '../../context/CourierSessionProvider';
import HojaRetiro from '../../components/HojaRetiro';
import WalletCard from '../../components/WalletCard';
import { Pantalla, Hero, Tarjeta, Seccion, Segmentos, GraficoBarras, FilaPro, Aviso, useRol, dinero, hora, diaCorto } from '../../components/pro';
import { serviceLabel, SERVICE_ICON } from '../../lib/serviceRequests';
import { fetchSaldo, fetchRetiros, ESTADO_RETIRO, METODOS_RETIRO } from '../../lib/cuenta';
import { supabase } from '../../lib/supabaseClient';

/* Ganancias al estilo de un panel de pagos: lo disponible arriba, el rango (7 o 30 días), la gráfica
   por día, las cifras que importan y cada movimiento. Para placa blanca separa lo de Viajes a Cali. */

function GananciasContent() {
  const rol = useRol();
  const { courierProfile } = useCourierSession();
  const id = courierProfile?.id;
  const [rango, setRango] = useState('7');
  const [res, setRes] = useState(null);
  const [saldo, setSaldo] = useState({ ganado: 0, retirado: 0, pendiente: 0, disponible: 0, entregas: 0 });
  const [retiros, setRetiros] = useState([]);
  const [hoja, setHoja] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    if (!id) return;
    const [r, s, rt] = await Promise.all([
      supabase.rpc('conductor_resumen', { p_dias: Number(rango) }),
      fetchSaldo(id).catch(() => null),
      fetchRetiros(id).catch(() => []),
    ]);
    if (r.error || !r.data?.ok) setError('No pudimos cargar tus ganancias. Revisa tu conexión.'); else { setError(''); setRes(r.data); }
    if (s) setSaldo(s);
    setRetiros(rt || []);
  }, [id, rango]);

  useEffect(() => { cargar(); }, [cargar]);

  const total = res?.total || { ganado: 0, viajes: 0, propinas: 0 };
  const dias = res?.dias || [];
  const mejor = dias.reduce((m, d) => (d.ganado > (m?.ganado || 0) ? d : m), null);
  const promedio = total.viajes ? total.ganado / total.viajes : 0;
  const enCurso = retiros.find((r) => r.status === 'pending');
  const metodo = METODOS_RETIRO.find((m) => m.id === courierProfile?.payout_method);
  const esPlaca = rol.tipo === 'placa_blanca';
  const unidad = esPlaca ? 'viajes' : rol.trabajo;

  return (
    <>
      <Pantalla>
        <Hero rol={rol} titulo="Ganancias" sub={courierProfile?.payout_account ? `Se consigna a tu ${metodo?.label || 'cuenta'} ${courierProfile.payout_account}` : 'Registra tu cuenta de retiro en Cuenta'} imagen={false} alto={60}>
          <div style={{ marginTop: 18 }}>
            <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.12em', opacity: 0.85 }}>DISPONIBLE PARA RETIRAR</div>
            <div className="num" style={{ font: '800 44px/1.05 Manrope,sans-serif', letterSpacing: '-.05em', marginTop: 4 }}>{dinero(saldo.disponible)}</div>
            <div style={{ display: 'flex', gap: 16, marginTop: 10, font: '600 12px Manrope,sans-serif', opacity: 0.9 }}>
              <span>Neto ganado <b className="num">{dinero(saldo.ganado)}</b></span>
              <span>Retirado <b className="num">{dinero(saldo.retirado)}</b></span>
              {saldo.pendiente > 0 && <span>En camino <b className="num">{dinero(saldo.pendiente)}</b></span>}
            </div>
          </div>
        </Hero>

        <div style={{ padding: '0 16px' }}>
          <Tarjeta sube style={{ padding: 14 }}>
            <button
              type="button" onClick={() => !enCurso && saldo.disponible > 0 && setHoja(true)} disabled={!!enCurso || saldo.disponible <= 0} className="dx-toque"
              style={{ width: '100%', height: 54, borderRadius: 18, background: rol.acento, color: '#fff', font: '800 15px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, opacity: enCurso || saldo.disponible <= 0 ? 0.5 : 1, boxShadow: `0 10px 24px ${rol.acento}44` }}
            >
              <Icon name="account_balance_wallet" size={20} fill color="#fff" />
              {enCurso ? 'Tienes un retiro en camino' : saldo.disponible > 0 ? 'Retirar mi dinero' : 'Aún no tienes saldo'}
            </button>
          </Tarjeta>

          {enCurso && (
            <div style={{ marginTop: 12 }}>
              <Aviso tipo="aviso">Retiro de <b>{dinero(enCurso.amount)}</b> pedido el {new Date(enCurso.requested_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · {enCurso.account}. Se dispersa por Wompi en máximo 48 horas hábiles.</Aviso>
            </div>
          )}
          {!enCurso && (
            <div style={{ marginTop: 10, padding: '12px 14px', borderRadius: 16, background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', display: 'flex', alignItems: 'center', gap: 10, maxWidth: 680, marginLeft: 'auto', marginRight: 'auto' }}>
              <span style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="schedule" size={18} color={rol.acento} />
              </span>
              <div style={{ font: '600 12px/1.4 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                <b style={{ color: 'var(--on-surface)' }}>Dispersión automática cada 48h vía Wompi</b> · {courierProfile?.payout_account ? `${metodo?.label || 'Cuenta'} ${courierProfile.payout_account}` : 'Configura tu cuenta en Cuenta'}
              </div>
            </div>
          )}
          {error && <div style={{ marginTop: 12 }}><Aviso tipo="error">{error}</Aviso></div>}
        </div>

        <WalletCard courierId={id} acento={rol.acento} />

        {/* Rango y gráfica */}
        <Seccion titulo="Tus ingresos">
          <Tarjeta style={{ marginTop: 0 }}>
            <Segmentos opciones={[{ id: '7', label: '7 días' }, { id: '30', label: '30 días' }]} valor={rango} onChange={setRango} acento={rol.acento} />
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '18px 0 14px' }}>
              <span className="num" style={{ font: '800 32px Manrope,sans-serif', letterSpacing: '-.04em' }}>{dinero(total.ganado)}</span>
              <span style={{ font: '600 13px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>en {rango} días</span>
            </div>
            {res ? <GraficoBarras dias={dias} acento={rol.acento} /> : <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>}
          </Tarjeta>
        </Seccion>

        {/* Cifras */}
        <div style={{ padding: '14px 16px 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            { icono: rol.tipo === 'taxi' ? 'local_taxi' : esPlaca ? 'airport_shuttle' : 'two_wheeler', v: total.viajes, l: `${unidad[0].toUpperCase()}${unidad.slice(1)} ${esPlaca ? 'completados' : 'completadas'}` },
            { icono: 'payments', v: dinero(promedio), l: `Promedio por ${rol.una}` },
            { icono: 'volunteer_activism', v: dinero(total.propinas), l: 'Propinas' },
            { icono: 'emoji_events', v: mejor && mejor.ganado > 0 ? diaCorto(`${mejor.fecha}T12:00:00`) : '—', l: mejor && mejor.ganado > 0 ? `Mejor día · ${dinero(mejor.ganado)}` : 'Mejor día' },
          ].map((k) => (
            <div key={k.l} style={{ padding: 15, borderRadius: 22, background: 'var(--surface-lowest)', border: '1px solid var(--outline-variant)' }}>
              <span style={{ width: 38, height: 38, borderRadius: 12, background: `${rol.acento}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={k.icono} size={20} fill color={rol.acento} /></span>
              <div className="num" style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 12 }}>{k.v}</div>
              <div style={{ font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>{k.l}</div>
            </div>
          ))}
        </div>

        {/* Placa blanca: separa Viajes a Cali de lo demás */}
        {esPlaca && res?.cali && (
          <Seccion titulo="Viajes a Cali">
            <Tarjeta style={{ marginTop: 0 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                {[['Viajes', res.cali.viajes], ['Pasajeros', res.cali.pasajeros], ['Ganado', dinero(res.cali.ganado)]].map(([l, v]) => (
                  <div key={l} style={{ flex: 1 }}>
                    <div className="num" style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em', color: rol.txt }}>{v}</div>
                    <div style={{ font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14, font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Por pasajero te quedan $63.000: el pasaje de $70.000 menos la comisión de despacho. De ahí pagas planilla, combustible y peajes.
              </div>
            </Tarjeta>
          </Seccion>
        )}

        {/* Movimientos */}
        <Seccion titulo="Movimientos">
          <Tarjeta style={{ marginTop: 0, padding: '4px 16px' }}>
            {(res?.recientes || []).length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                <span style={{ width: 54, height: 54, borderRadius: '50%', background: `${rol.acento}1f`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="receipt_long" size={26} fill color={rol.acento} /></span>
                <div style={{ font: '800 15px Manrope,sans-serif', marginTop: 10 }}>Aún no hay movimientos</div>
                <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 3 }}>Cada {rol.una} que termines aparece aquí con su valor.</div>
              </div>
            )}
            {(res?.recientes || []).map((m, i, arr) => (
              <FilaPro
                key={`${m.tipo}${m.cuando}${i}`}
                icono={m.tipo === 'cali' ? 'airport_shuttle' : (SERVICE_ICON[m.detalle] || 'inventory_2')} color={rol.acento}
                titulo={m.tipo === 'cali' ? m.detalle : serviceLabel(m.detalle)}
                detalle={`${diaCorto(m.cuando)} · ${hora(m.cuando)}${m.tipo === 'cali' ? ` · ${m.destino} pas.` : ''}`}
                derecha={<span className="num" style={{ font: '800 15px Manrope,sans-serif', color: '#16a34a' }}>+{dinero(m.monto)}</span>}
                ultima={i === arr.length - 1}
              />
            ))}
          </Tarjeta>
        </Seccion>

        {/* Retiros */}
        {retiros.length > 0 && (
          <Seccion titulo="Mis retiros">
            <Tarjeta style={{ marginTop: 0, padding: '4px 16px' }}>
              {retiros.map((r, i) => {
                const st = ESTADO_RETIRO[r.status] || ESTADO_RETIRO.pending;
                return (
                  <FilaPro
                    key={r.id} icono={st.icon} color={st.color} titulo={st.label}
                    detalle={`${new Date(r.requested_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}${r.reference ? ` · ${r.reference}` : r.account ? ` · ${r.account}` : ''}`}
                    derecha={<span className="num" style={{ font: '800 15px Manrope,sans-serif' }}>−{dinero(r.amount)}</span>}
                    ultima={i === retiros.length - 1}
                  />
                );
              })}
            </Tarjeta>
          </Seccion>
        )}
      </Pantalla>

      <HojaRetiro abierta={hoja} disponible={saldo.disponible} perfil={courierProfile} courierId={id} onClose={() => setHoja(false)} onListo={cargar} />
      <BottomNav />
    </>
  );
}

export default function GananciasPage() {
  return <RequireSession><GananciasContent /></RequireSession>;
}
