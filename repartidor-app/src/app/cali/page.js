'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Icon, Spinner } from '../../components/ui';
import { Pantalla, Hero, KpisHero, Tarjeta, Seccion, FilaPro, Aviso, useRol, dinero, hora, diaCorto } from '../../components/pro';
import { supabase } from '../../lib/supabaseClient';

/* Viajes a Cali (y de regreso a Buenaventura) del conductor de placa blanca, más las encomiendas
   en camioneta de platón. Cada salida muestra sus puestos, el pasajero de cada uno, lo que le queda
   al conductor y los pasos para arrancar y cerrar el viaje. Por pasajero le quedan $63.000; de ahí
   paga la planilla de viaje, el combustible y los peajes. */

const wa = (tel) => `https://wa.me/57${String(tel || '').replace(/\D/g, '').slice(-10)}`;
const ESTADO = {
  programada: ['Programada', '#64748b'], en_turno: ['En turno', '#64748b'], esperando_cupo: ['Juntando pasajeros', '#d97706'],
  lista_para_salir: ['Lista para salir', '#16a34a'], en_ruta: ['En ruta', '#2563eb'], completada: ['Completada', '#16a34a'],
};
const ESTADO_ENC = { pendiente: 'Pendiente', asignada: 'Por recoger en Cali', recolectada: 'Recogida', en_transito: 'En camino' };

/* Mapa de puestos: cada círculo es un asiento, con la inicial del pasajero cuando está reservado */
function Puestos({ total, pasajeros, acento }) {
  const por = Object.fromEntries(pasajeros.map((p) => [p.puesto, p]));
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const p = por[n];
        const a = p?.estado === 'abordado';
        return (
          <span key={n} title={p ? p.nombre : `Puesto ${n} libre`} style={{ width: 40, height: 40, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 14px Manrope,sans-serif', background: p ? (a ? acento : `${acento}26`) : 'var(--surface-container)', color: p ? (a ? '#fff' : acento) : 'var(--outline)', border: p ? `1.5px solid ${acento}` : '1.5px dashed var(--outline)' }}>
            {p ? (a ? <Icon name="check" size={20} color="#fff" /> : (p.nombre || '?')[0].toUpperCase()) : n}
          </span>
        );
      })}
    </div>
  );
}

function CaliContent() {
  const rol = useRol();
  const [datos, setDatos] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [codigos, setCodigos] = useState({});
  const [sentido, setSentido] = useState('todas');

  const cargar = useCallback(async () => {
    const [r, s] = await Promise.all([supabase.rpc('cali_mis_salidas'), supabase.rpc('conductor_resumen', { p_dias: 30 })]);
    if (r.error) return setError('No se pudieron cargar tus viajes. Revisa tu conexión.');
    setError('');
    setDatos(r.data);
    if (s.data?.ok) setResumen(s.data);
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

  const salidas = datos?.salidas || [];
  const hoy = new Date().toDateString();
  const deHoy = salidas.filter((s) => new Date(s.hora).toDateString() === hoy);
  const pasajerosHoy = deHoy.reduce((n, s) => n + (s.pasajeros || []).length, 0);
  const porCobrar = deHoy.reduce((n, s) => n + (s.pasajeros || []).length * Number(s.ganancia_por_pasajero || 0), 0);
  const aCali = salidas.filter((s) => s.destino === 'Cali');
  const aBuen = salidas.filter((s) => s.destino === 'Buenaventura');
  const lista = sentido === 'cali' ? aCali : sentido === 'bv' ? aBuen : salidas;
  const recientes = (resumen?.recientes || []).filter((m) => m.tipo === 'cali').slice(0, 5);
  const proxima = salidas.find((s) => !['completada', 'en_ruta'].includes(s.estado));

  const Pestana = ({ id, texto, n }) => {
    const on = sentido === id;
    return (
      <button type="button" onClick={() => setSentido(id)} style={{ flex: 1, height: 44, borderRadius: 14, font: '800 13px Manrope,sans-serif', background: on ? rol.acento : 'var(--surface-container)', color: on ? '#fff' : 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        {texto} <span className="num" style={{ padding: '1px 7px', borderRadius: 99, background: on ? 'rgba(255,255,255,.25)' : 'var(--surface-highest)', font: '800 11px Manrope,sans-serif' }}>{n}</span>
      </button>
    );
  };

  return (
    <>
      <Pantalla>
        <Hero rol={rol} titulo="Viajes a Cali" sub="Buenaventura ⇄ Cali, por puesto. Tus salidas, pasajeros y ganancias." alto={30}>
          <KpisHero items={[{ v: deHoy.length, l: 'Salidas hoy' }, { v: pasajerosHoy, l: 'Pasajeros' }, { v: dinero(porCobrar), l: 'Te quedan' }]} />
        </Hero>

        <div style={{ padding: '14px 16px 0' }}>
          {error && <div style={{ marginBottom: 12 }}><Aviso tipo="error">{error}</Aviso></div>}
          {datos === null && !error && <div style={{ display: 'flex', justifyContent: 'center', padding: 50 }}><Spinner /></div>}

          {datos && (
            <div style={{ display: 'flex', gap: 8 }}>
              <Pestana id="todas" texto="Todas" n={salidas.length} />
              <Pestana id="cali" texto="A Cali" n={aCali.length} />
              <Pestana id="bv" texto="Regreso" n={aBuen.length} />
            </div>
          )}

          {datos && lista.length === 0 && datos.encomiendas.length === 0 && (
            <Tarjeta style={{ textAlign: 'center', padding: '30px 22px' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={rol.img} alt="" width={120} height={120} style={{ width: 120, height: 120, objectFit: 'contain', margin: '0 auto', display: 'block' }} />
              <div style={{ font: '800 19px Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 8 }}>Aún no tienes salidas</div>
              <p style={{ font: '500 13.5px/1.5 Manrope,sans-serif', color: 'var(--on-surface-variant)', margin: '6px 0 16px' }}>Domix te programa las salidas por turno. Cuando haya una para ti, aparece aquí con sus pasajeros.</p>
              <a href="https://wa.me/573157924906?text=Hola%20Domix%2C%20soy%20conductor%20de%20placa%20blanca%20y%20quiero%20mi%20turno%20a%20Cali" target="_blank" rel="noreferrer" className="dx-toque" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 48, padding: '0 22px', borderRadius: 16, background: rol.acento, color: '#fff', font: '800 14px Manrope,sans-serif', textDecoration: 'none' }}>
                <Icon name="chat" size={18} fill color="#fff" /> Pedir mi turno por WhatsApp
              </a>
            </Tarjeta>
          )}
        </div>

        {lista.map((s) => {
          const [etq, colorEtq] = ESTADO[s.estado] || ESTADO.programada;
          const pas = s.pasajeros || [];
          const aBordo = pas.filter((p) => p.estado === 'abordado').length;
          const gana = pas.length * Number(s.ganancia_por_pasajero || 0);
          const esProxima = proxima?.id === s.id;
          return (
            <div key={s.id} style={{ padding: '0 16px' }}>
              <Tarjeta style={{ padding: 0, overflow: 'hidden', border: esProxima ? `1.5px solid ${rol.acento}` : undefined, boxShadow: esProxima ? `0 12px 30px ${rol.acento}2e` : undefined }}>
                {/* Cabecera: hora y estado */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', background: esProxima ? rol.suave : 'transparent' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.1em', color: rol.txt }}>{esProxima ? 'PRÓXIMA SALIDA' : diaCorto(s.hora).toUpperCase()}</div>
                    <div className="num" style={{ font: '800 30px/1.1 Manrope,sans-serif', letterSpacing: '-.04em', marginTop: 2 }}>{hora(s.hora)}</div>
                  </div>
                  <span style={{ padding: '6px 12px', borderRadius: 99, background: `${colorEtq}1f`, color: colorEtq, font: '800 11.5px Manrope,sans-serif' }}>{etq}</span>
                </div>

                <div style={{ padding: '4px 18px 18px' }}>
                  {/* Ruta */}
                  <div style={{ display: 'flex', gap: 14, marginTop: 8 }}>
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 5 }}>
                      <span style={{ width: 12, height: 12, borderRadius: '50%', border: '3px solid #FF5A1F' }} />
                      <span style={{ width: 2, flex: 1, minHeight: 26, background: 'var(--outline-variant)' }} />
                      <Icon name="flag" size={15} fill />
                    </span>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                      <span>
                        <span style={{ display: 'block', font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>{s.origen}</span>
                        <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>{s.punto_encuentro}</span>
                      </span>
                      <span style={{ font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>{s.destino}</span>
                    </span>
                    <span style={{ textAlign: 'right', font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                      <span style={{ display: 'block', font: "800 13px 'IBM Plex Mono',monospace", color: 'var(--on-surface)' }}>{s.placa}</span>
                      ≈ 3 h de viaje
                    </span>
                  </div>

                  {/* Puestos */}
                  <div style={{ marginTop: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', font: '700 11px Manrope,sans-serif', letterSpacing: '.08em', color: 'var(--on-surface-variant)', marginBottom: 9 }}>
                      <span>PUESTOS · {pas.length} DE {s.puestos_totales}</span>
                      <span>{aBordo} A BORDO</span>
                    </div>
                    <Puestos total={s.puestos_totales} pasajeros={pas} acento={rol.acento} />
                    {pas.length < (s.minimo || 3) && <div style={{ font: '600 12px Manrope,sans-serif', color: '#d97706', marginTop: 10 }}>Salen con mínimo {s.minimo || 3} pasajeros: faltan {(s.minimo || 3) - pas.length}.</div>}
                  </div>

                  {/* Plata */}
                  <div style={{ display: 'flex', gap: 10, marginTop: 18, padding: 14, borderRadius: 18, background: 'var(--surface-container)' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Por pasajero</div>
                      <div className="num" style={{ font: '800 16px Manrope,sans-serif' }}>{dinero(s.ganancia_por_pasajero)}</div>
                      <div style={{ font: '500 10.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>{dinero(s.precio)} − {dinero(s.comision_playero)} despacho</div>
                    </div>
                    <div style={{ width: 1, background: 'var(--outline-variant)' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Te quedan</div>
                      <div className="num" style={{ font: '800 20px Manrope,sans-serif', color: rol.txt }}>{dinero(gana)}</div>
                      <div style={{ font: '500 10.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>antes de planilla y peajes</div>
                    </div>
                  </div>

                  {/* Pasajeros */}
                  {pas.length > 0 && (
                    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 9 }}>
                      {pas.map((p) => (
                        <div key={p.codigo} style={{ padding: 12, borderRadius: 18, background: p.estado === 'abordado' ? `${rol.acento}14` : 'var(--surface-container)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                            <span style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 15px Manrope,sans-serif', flex: 'none' }}>{p.puesto}</span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ display: 'block', font: '800 14.5px Manrope,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.nombre}</span>
                              <span style={{ display: 'block', font: '500 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>
                                {p.codigo}{p.equipaje && p.equipaje !== 'ninguno' ? ` · equipaje ${p.equipaje === 'grande' ? 'grande' : 'pequeño'}` : ''}
                              </span>
                            </span>
                            <span style={{ padding: '4px 10px', borderRadius: 99, background: Number(p.saldo) > 0 ? '#fef3c7' : '#dcfce7', color: Number(p.saldo) > 0 ? '#92400e' : '#166534', font: '800 11px Manrope,sans-serif', whiteSpace: 'nowrap' }}>{Number(p.saldo) > 0 ? `Cobrar ${dinero(p.saldo)}` : 'Pagado'}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 11 }}>
                            <a href={`tel:${p.telefono}`} aria-label={`Llamar a ${p.nombre}`} className="dx-toque" style={{ flex: 1, height: 42, borderRadius: 13, background: 'var(--surface-lowest)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--on-surface)', font: '800 12.5px Manrope,sans-serif' }}><Icon name="call" size={17} fill /> Llamar</a>
                            <a href={wa(p.telefono)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${p.nombre}`} className="dx-toque" style={{ flex: 1, height: 42, borderRadius: 13, background: 'rgba(34,197,94,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#16a34a', font: '800 12.5px Manrope,sans-serif' }}><Icon name="chat" size={17} fill color="#16a34a" /> WhatsApp</a>
                            {p.estado !== 'abordado' && s.estado !== 'completada' ? (
                              <button disabled={busy === p.codigo} onClick={() => accion(p.codigo, 'cali_marcar_abordado', { p_codigo: p.codigo })} className="dx-toque" style={{ flex: 1.2, height: 42, borderRadius: 13, background: rol.acento, color: '#fff', font: '800 13px Manrope,sans-serif' }}>Abordó</button>
                            ) : (
                              <span style={{ flex: 1.2, height: 42, borderRadius: 13, background: '#dcfce7', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, font: '800 12.5px Manrope,sans-serif' }}><Icon name="check_circle" size={17} fill color="#16a34a" /> A bordo</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Acción principal */}
                  {s.estado !== 'en_ruta' && s.estado !== 'completada' && (
                    <button
                      disabled={pas.length === 0 || busy === `s${s.id}`} className="dx-toque"
                      onClick={() => confirmar(`¿Iniciar el viaje con ${pas.length} pasajero${pas.length === 1 ? '' : 's'}?`, () => accion(`s${s.id}`, 'cali_cambiar_estado_salida', { p_id: s.id, p_estado: 'en_ruta' }))}
                      style={{ width: '100%', height: 56, marginTop: 18, borderRadius: 18, background: rol.acento, color: '#fff', font: '800 16px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, opacity: pas.length === 0 ? 0.45 : 1, boxShadow: pas.length ? `0 12px 26px ${rol.acento}55` : 'none' }}
                    >
                      <Icon name="navigation" size={21} fill color="#fff" /> {pas.length === 0 ? 'Esperando pasajeros' : 'Iniciar viaje'}
                    </button>
                  )}
                  {s.estado === 'en_ruta' && (
                    <button disabled={busy === `s${s.id}`} className="dx-toque" onClick={() => confirmar('¿Llegaste a tu destino y terminas el viaje?', () => accion(`s${s.id}`, 'cali_cambiar_estado_salida', { p_id: s.id, p_estado: 'completada' }))} style={{ width: '100%', height: 56, marginTop: 18, borderRadius: 18, background: '#16a34a', color: '#fff', font: '800 16px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
                      <Icon name="flag" size={21} fill color="#fff" /> Terminar viaje
                    </button>
                  )}
                </div>
              </Tarjeta>
            </div>
          );
        })}

        {/* Encomiendas entre Buenaventura y Cali, en los dos sentidos */}
        {(datos?.encomiendas || []).length > 0 && (
          <Seccion titulo="Encomiendas" derecha={<span style={{ font: '700 12px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Buenaventura ⇄ Cali</span>}>
            {datos.encomiendas.map((e) => (
              <Tarjeta key={e.id} style={{ marginTop: 0, marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 46, height: 46, borderRadius: 15, background: `${rol.acento}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="local_shipping" size={23} fill color={rol.acento} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '800 15px Manrope,sans-serif' }}>{e.articulo}</span>
                    <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>Tamaño {e.tamano} · {dinero(e.tarifa)}</span>
                  </span>
                  <span style={{ padding: '5px 11px', borderRadius: 99, background: `${rol.acento}1f`, color: rol.txt, font: '800 11px Manrope,sans-serif' }}>{ESTADO_ENC[e.estado] || e.estado}</span>
                </div>
                <div style={{ marginTop: 14, padding: 14, borderRadius: 18, background: 'var(--surface-container)', font: '500 13px/1.5 Manrope,sans-serif' }}>
                  <div><b>Recoger en {e.tipo_ruta === 'enviar_a_cali' ? 'Buenaventura' : 'Cali'}:</b> {e.recogida}{e.ref_recogida ? ` (${e.ref_recogida})` : ''}</div>
                  <div style={{ marginTop: 3, fontSize: 12, color: 'var(--on-surface-variant)' }}>Entrega: {e.remitente} · <a href={wa(e.remitente_tel)} target="_blank" rel="noreferrer" style={{ color: '#16a34a', fontWeight: 800 }}>WhatsApp</a></div>
                  <div style={{ marginTop: 10 }}><b>Entregar en {e.tipo_ruta === 'enviar_a_cali' ? 'Cali' : 'Buenaventura'}:</b> {e.entrega}{e.ref_entrega ? ` (${e.ref_entrega})` : ''}</div>
                  <div style={{ marginTop: 3, fontSize: 12, color: 'var(--on-surface-variant)' }}>Recibe: {e.destinatario} · <a href={wa(e.destinatario_tel)} target="_blank" rel="noreferrer" style={{ color: '#16a34a', fontWeight: 800 }}>WhatsApp</a></div>
                </div>
                <div style={{ marginTop: 12, display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                  {e.estado !== 'recolectada' && e.estado !== 'en_transito' && (
                    <button disabled={busy === `e${e.id}`} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'recolectada' })} className="dx-toque" style={{ flex: 1, height: 50, borderRadius: 16, background: rol.acento, color: '#fff', font: '800 14px Manrope,sans-serif' }}>La recogí en {e.tipo_ruta === 'enviar_a_cali' ? 'Buenaventura' : 'Cali'}</button>
                  )}
                  {e.estado === 'recolectada' && (
                    <button disabled={busy === `e${e.id}`} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'en_transito' })} className="dx-toque" style={{ flex: 1, height: 50, borderRadius: 16, background: rol.acento, color: '#fff', font: '800 14px Manrope,sans-serif' }}>Voy en camino</button>
                  )}
                </div>
                {(e.estado === 'recolectada' || e.estado === 'en_transito') && (
                  <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                    <input value={codigos[e.id] || ''} onChange={(ev) => setCodigos((c) => ({ ...c, [e.id]: ev.target.value.toUpperCase() }))} placeholder="Código de quien recibe" maxLength={8} style={{ flex: 1, minWidth: 0, height: 50, borderRadius: 16, background: 'var(--surface-container)', padding: '0 14px', font: "700 15px 'IBM Plex Mono',monospace", letterSpacing: '.12em' }} />
                    <button disabled={busy === `e${e.id}` || (codigos[e.id] || '').length < 3} onClick={() => accion(`e${e.id}`, 'cali_encomienda_avanzar', { p_id: e.id, p_estado: 'entregada', p_codigo: codigos[e.id] })} className="dx-toque" style={{ height: 50, padding: '0 18px', borderRadius: 16, background: '#16a34a', color: '#fff', font: '800 14px Manrope,sans-serif', opacity: (codigos[e.id] || '').length < 3 ? 0.5 : 1 }}>Entregué</button>
                  </div>
                )}
              </Tarjeta>
            ))}
          </Seccion>
        )}

        {/* Historial reciente */}
        {recientes.length > 0 && (
          <Seccion titulo="Viajes recientes">
            <Tarjeta style={{ marginTop: 0, padding: '4px 16px' }}>
              {recientes.map((m, i) => (
                <FilaPro key={i} icono="airport_shuttle" color={rol.acento} titulo={m.detalle} detalle={`${diaCorto(m.cuando)} · ${hora(m.cuando)} · ${m.destino}p`} derecha={<span className="num" style={{ font: '800 15px Manrope,sans-serif', color: '#16a34a' }}>+{dinero(m.monto)}</span>} ultima={i === recientes.length - 1} />
              ))}
            </Tarjeta>
          </Seccion>
        )}
      </Pantalla>

      <BottomNav />
    </>
  );
}

export default function CaliConductorPage() {
  return <RequireSession><CaliContent /></RequireSession>;
}
