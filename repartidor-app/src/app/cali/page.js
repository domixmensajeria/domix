'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Icon, Card, Button, Chip, EmptyState, Spinner } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';

/* Mis viajes a Cali (placa blanca) y encomiendas en camioneta de platón.
   El conductor ve cada salida con el pasajero de cada puesto, marca quién abordó,
   arranca y cierra el viaje. Por pasajero le quedan $63.000 limpios; de ahí paga la
   planilla de viaje, el combustible y los peajes. */

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;
const hora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true });
const dia = (iso) => {
  const d = new Date(iso); const h = new Date();
  return d.toDateString() === h.toDateString() ? 'Hoy' : new Date(h.getTime() + 86400000).toDateString() === d.toDateString() ? 'Mañana' : d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
};
const wa = (tel) => `https://wa.me/57${String(tel || '').replace(/\D/g, '').slice(-10)}`;

const ESTADO = {
  programada: ['Programada', 'var(--surface-container)'], en_turno: ['En turno', 'var(--surface-container)'],
  esperando_cupo: ['Juntando pasajeros', 'var(--tertiary-container)'], lista_para_salir: ['Lista para salir', 'var(--secondary-container)'],
  en_ruta: ['En ruta', 'var(--primary-container)'], completada: ['Completada', 'var(--secondary-container)'],
};
const ESTADO_ENC = { pendiente: 'Pendiente', asignada: 'Por recoger en Cali', recolectada: 'Recogida', en_transito: 'En camino' };

function CaliContent() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [codigos, setCodigos] = useState({});

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase.rpc('cali_mis_salidas');
    if (err) return setError('No se pudieron cargar tus viajes. Revisa tu conexión.');
    setError('');
    setDatos(data);
  }, []);

  useEffect(() => {
    cargar();
    const id = setInterval(cargar, 15000);
    return () => clearInterval(id);
  }, [cargar]);

  const accion = async (clave, fn, args) => {
    setBusy(clave);
    setError('');
    const { error: err } = await supabase.rpc(fn, args);
    setBusy('');
    if (err) return setError(err.message || 'No se pudo completar la acción.');
    cargar();
  };

  const confirmar = (msg, fn) => { if (window.confirm(msg)) fn(); };

  return (
    <>
      <header className="dx-topbar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
        <span className="dsp" style={{ fontWeight: 800, fontSize: 25 }}>Mis viajes a Cali</span>
        <span style={{ fontSize: 12.5, color: 'var(--on-surface-variant)' }}>Salidas, pasajeros por puesto y encomiendas</span>
      </header>

      <div className="dx-page sc">
        {datos === null && !error && <div style={{ display: 'flex', justifyContent: 'center', padding: 50 }}><Spinner /></div>}
        {error && (
          <div style={{ display: 'flex', gap: 9, padding: 13, borderRadius: 14, background: 'var(--error-container)', color: 'var(--on-error-container)', font: '600 12.5px/1.45 Manrope,sans-serif', marginBottom: 12 }}>
            <Icon name="error" size={18} fill /> <span>{error}</span>
          </div>
        )}

        {datos && datos.salidas.length === 0 && datos.encomiendas.length === 0 && (
          <EmptyState icon="airport_shuttle" title="Aún no tienes viajes asignados" body="Cuando Domix te programe una salida a Cali o te asigne una encomienda, aparece aquí." />
        )}

        {(datos?.salidas || []).map((s) => {
          const e = ESTADO[s.estado] || ESTADO.programada;
          const pas = s.pasajeros || [];
          const aBordo = pas.filter((p) => p.estado === 'abordado').length;
          const gana = pas.length * Number(s.ganancia_por_pasajero || 0);
          return (
            <Card key={s.id} elevation={1} style={{ padding: 15, marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--primary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Icon name="airport_shuttle" size={23} fill color="var(--on-primary-container)" />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 800, fontSize: 15 }}>{s.origen} → {s.destino}</span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 2 }}>{dia(s.hora)} · {hora(s.hora)} · {s.placa}</span>
                </span>
                <Chip bg={e[1]}>{e[0]}</Chip>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 13 }}>
                {[['Pasajeros', `${pas.length}/${s.puestos_totales}`], ['A bordo', `${aBordo}`], ['Te quedan', money(gana)]].map(([k, v]) => (
                  <span key={k} style={{ flex: 1, padding: '9px 10px', borderRadius: 12, background: 'var(--surface-container)', textAlign: 'center' }}>
                    <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--on-surface-variant)' }}>{k}</span>
                    <span className="num" style={{ display: 'block', fontSize: 15, fontWeight: 800, marginTop: 2 }}>{v}</span>
                  </span>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--on-surface-variant)', lineHeight: 1.5, margin: '9px 2px 0' }}>
                Por pasajero: {money(s.precio)} − comisión del playero {money(s.comision_playero)} = <b style={{ color: 'var(--on-surface)' }}>{money(s.ganancia_por_pasajero)}</b>.
                De ahí pagas la planilla de viaje, el combustible y los peajes.
              </div>

              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pas.length === 0 && <div style={{ fontSize: 12.5, color: 'var(--on-surface-variant)' }}>Todavía no hay pasajeros reservados.</div>}
                {pas.map((p) => (
                  <div key={p.codigo} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: 11, borderRadius: 14, background: p.estado === 'abordado' ? 'var(--secondary-container)' : 'var(--surface-container)' }}>
                    <span style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{p.puesto}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 700, fontSize: 13.5 }}>{p.nombre}</span>
                      <span style={{ display: 'block', fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 1 }}>
                        {p.codigo}{p.equipaje && p.equipaje !== 'ninguno' ? ` · equipaje ${p.equipaje === 'grande' ? 'grande' : 'pequeño'}` : ''} · {p.metodo_pago}
                      </span>
                    </span>
                    <a href={wa(p.telefono)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${p.nombre}`} style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="chat" size={17} fill />
                    </a>
                    {p.estado !== 'abordado' && s.estado !== 'completada' && (
                      <button disabled={busy === p.codigo} onClick={() => accion(p.codigo, 'cali_marcar_abordado', { p_codigo: p.codigo })} style={{ padding: '8px 11px', borderRadius: 10, background: 'var(--primary)', color: 'var(--on-primary)', fontSize: 12, fontWeight: 800 }}>
                        Abordó
                      </button>
                    )}
                    {p.estado === 'abordado' && <Icon name="check_circle" size={22} fill color="var(--secondary)" />}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 13, fontSize: 12, color: 'var(--on-surface-variant)', display: 'flex', gap: 7, alignItems: 'center' }}>
                <Icon name="place" size={16} /> Punto de encuentro: {s.punto_encuentro}
              </div>

              {s.estado !== 'en_ruta' && s.estado !== 'completada' && (
                <div style={{ marginTop: 12 }}>
                  <Button full icon="navigation" disabled={pas.length === 0 || busy === `s${s.id}`}
                    onClick={() => confirmar(`¿Iniciar el viaje con ${pas.length} pasajero${pas.length === 1 ? '' : 's'}?`, () => accion(`s${s.id}`, 'cali_cambiar_estado_salida', { p_id: s.id, p_estado: 'en_ruta' }))}
                    style={{ opacity: pas.length === 0 ? 0.5 : 1 }}>
                    Iniciar viaje
                  </Button>
                </div>
              )}
              {s.estado === 'en_ruta' && (
                <div style={{ marginTop: 12 }}>
                  <Button full icon="flag" disabled={busy === `s${s.id}`}
                    onClick={() => confirmar('¿Llegaste a tu destino y terminas el viaje?', () => accion(`s${s.id}`, 'cali_cambiar_estado_salida', { p_id: s.id, p_estado: 'completada' }))}>
                    Terminar viaje
                  </Button>
                </div>
              )}
            </Card>
          );
        })}

        {(datos?.encomiendas || []).length > 0 && (
          <div style={{ font: '800 12px Manrope,sans-serif', letterSpacing: '.08em', color: 'var(--on-surface-variant)', margin: '18px 2px 10px' }}>ENCOMIENDAS · CALI → BUENAVENTURA</div>
        )}
        {(datos?.encomiendas || []).map((e) => (
          <Card key={e.id} elevation={1} style={{ padding: 15, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--tertiary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="local_shipping" size={22} fill color="var(--on-tertiary-container)" />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 800, fontSize: 14.5 }}>{e.articulo}</span>
                <span style={{ display: 'block', fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 2 }}>Tamaño {e.tamano} · {money(e.tarifa)}</span>
              </span>
              <Chip>{ESTADO_ENC[e.estado] || e.estado}</Chip>
            </div>

            <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: 'var(--surface-container)', fontSize: 13, lineHeight: 1.5 }}>
              <div><b>Recoger en Cali:</b> {e.recogida}{e.ref_recogida ? ` (${e.ref_recogida})` : ''}</div>
              <div style={{ marginTop: 3, fontSize: 12, color: 'var(--on-surface-variant)' }}>Entrega: {e.remitente} · <a href={wa(e.remitente_tel)} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>WhatsApp</a></div>
              <div style={{ marginTop: 10 }}><b>Entregar en Buenaventura:</b> {e.entrega}{e.ref_entrega ? ` (${e.ref_entrega})` : ''}</div>
              <div style={{ marginTop: 3, fontSize: 12, color: 'var(--on-surface-variant)' }}>Recibe: {e.destinatario} · <a href={wa(e.destinatario_tel)} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>WhatsApp</a></div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 9, flexWrap: 'wrap' }}>
              {e.estado !== 'recolectada' && e.estado !== 'en_transito' && (
                <Button icon="inventory" disabled={busy === `e${e.id}`} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'recolectada' })}>La recogí en Cali</Button>
              )}
              {e.estado === 'recolectada' && (
                <Button icon="navigation" disabled={busy === `e${e.id}`} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'en_transito' })}>Voy en camino</Button>
              )}
            </div>
            {(e.estado === 'recolectada' || e.estado === 'en_transito') && (
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <input
                  value={codigos[e.id] || ''} onChange={(ev) => setCodigos((c) => ({ ...c, [e.id]: ev.target.value.toUpperCase() }))}
                  placeholder="Código de quien recibe" maxLength={8}
                  style={{ flex: 1, height: 46, borderRadius: 12, background: 'var(--surface-container)', padding: '0 14px', font: "700 15px 'IBM Plex Mono',monospace", letterSpacing: '.12em' }}
                />
                <Button icon="task_alt" disabled={busy === `e${e.id}` || (codigos[e.id] || '').length < 3} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'entregada', p_codigo: codigos[e.id] })}>Entregué</Button>
              </div>
            )}
          </Card>
        ))}
      </div>

      <BottomNav />
    </>
  );
}

export default function CaliConductorPage() {
  return <RequireSession><CaliContent /></RequireSession>;
}
