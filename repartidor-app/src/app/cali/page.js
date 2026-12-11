'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Icon, Spinner } from '../../components/ui';
import { Pantalla, Hero, KpisHero, Tarjeta, Seccion, FilaPro, Aviso, useRol, dinero, hora, diaCorto } from '../../components/pro';
import { cotizarEncomiendaCali, DEFAULT_TARIFA_ENCOMIENDA_CALI } from '../../lib/pricing';
import { supabase } from '../../lib/supabaseClient';

/* Viajes a Cali (y de regreso a Buenaventura) del conductor de placa blanca, más las encomiendas
   en camioneta de platón. Cada salida muestra sus puestos, el pasajero de cada uno, lo que le queda
   al conductor y los pasos para arrancar y cerrar el viaje. Por pasajero le quedan $63.000; de ahí
   paga la planilla de viaje, el combustible y los peajes. */

const wa = (tel) => `https://wa.me/57${String(tel || '').replace(/\D/g, '').slice(-10)}`;
const toLocalInput = (d = new Date(Date.now() + 3600000)) => {
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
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
  const [tarifasEnc, setTarifasEnc] = useState(DEFAULT_TARIFA_ENCOMIENDA_CALI);
  const [modalProg, setModalProg] = useState(false);
  const [modalEnc, setModalEnc] = useState(false);
  const [prog, setProg] = useState({
    origen: 'Cali',
    destino: 'Buenaventura',
    hora_inicio: toLocalInput(),
    ventana_min: '60',
    puestos: 4,
    placa: '',
  });
  const [encForm, setEncForm] = useState({
    tipo_ruta: 'traer_de_cali',
    descripcion_paquete: '',
    largo_cm: 20,
    alto_cm: 15,
    ancho_cm: 10,
    peso_kg: 1,
    declarado_valor: '',
    remitente_nombre: '',
    remitente_telefono: '',
    direccion_recogida: 'Terminal de Transportes, Cali',
    destinatario_nombre: '',
    destinatario_telefono: '',
    direccion_entrega: '',
  });

  const cargar = useCallback(async () => {
    const [r, s, t] = await Promise.all([
      supabase.rpc('cali_mis_salidas'),
      supabase.rpc('conductor_resumen', { p_dias: 30 }),
      supabase.rpc('cali_tarifas_encomienda'),
    ]);
    if (r.error) return setError('No se pudieron cargar tus viajes. Revisa tu conexión.');
    setError('');
    setDatos(r.data);
    if (s.data?.ok) setResumen(s.data);
    if (t.data && typeof t.data === 'object' && !Array.isArray(t.data)) {
      setTarifasEnc({ ...DEFAULT_TARIFA_ENCOMIENDA_CALI, ...t.data });
    }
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

  const abrirProgramar = (origenIni = 'Cali', placaDef = '') => {
    const destIni = origenIni === 'Cali' ? 'Buenaventura' : 'Cali';
    setProg({
      origen: origenIni,
      destino: destIni,
      hora_inicio: toLocalInput(new Date(Date.now() + 3600000)),
      ventana_min: '60',
      puestos: 4,
      placa: placaDef || datos?.vehiculo_placa || '',
    });
    setError('');
    setModalProg(true);
  };

  const guardarSalida = async (e) => {
    e.preventDefault();
    setError('');
    const ini = new Date(prog.hora_inicio);
    if (Number.isNaN(ini.getTime())) return setError('Elige una fecha y hora válida.');
    const vMin = Number(prog.ventana_min || 0);
    const finIso = vMin > 0 ? new Date(ini.getTime() + vMin * 60000).toISOString() : null;
    setBusy('programar');
    const { error: err } = await supabase.rpc('cali_programar_mi_salida', {
      p_origen: prog.origen,
      p_destino: prog.destino,
      p_hora_inicio: ini.toISOString(),
      p_hora_fin: finIso,
      p_puestos: Number(prog.puestos || 4),
      p_placa: prog.placa.trim().toUpperCase() || null,
    });
    setBusy('');
    if (err) return setError(err.message || 'No se pudo programar el turno.');
    setModalProg(false);
    cargar();
  };

  const guardarEncomienda = async (e) => {
    e.preventDefault();
    setError('');
    setBusy('enc_nueva');
    const { data, error: err } = await supabase.rpc('cali_conductor_crear_encomienda', {
      p: {
        ...encForm,
        declarado_valor: Number(encForm.declarado_valor || 0),
      },
    });
    setBusy('');
    if (err) return setError(err.message || 'No se pudo registrar la encomienda.');
    setModalEnc(false);
    setEncForm({
      tipo_ruta: 'traer_de_cali',
      descripcion_paquete: '',
      largo_cm: 20,
      alto_cm: 15,
      ancho_cm: 10,
      peso_kg: 1,
      declarado_valor: '',
      remitente_nombre: '',
      remitente_telefono: '',
      direccion_recogida: 'Terminal de Transportes, Cali',
      destinatario_nombre: '',
      destinatario_telefono: '',
      direccion_entrega: '',
    });
    window.alert(`Encomienda registrada.\nCódigo de entrega: ${data?.codigo_entrega || ''}\nTotal: ${dinero(data?.tarifa || 26000)}`);
    cargar();
  };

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
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <Pestana id="todas" texto="Todas" n={salidas.length} />
                <Pestana id="cali" texto="A Cali" n={aCali.length} />
                <Pestana id="bv" texto="Regreso" n={aBuen.length} />
              </div>
              {(datos.puede_programar_cali || datos.puede_crear_encomienda) && (
                <div style={{ display: 'flex', gap: 8 }}>
                  {datos.puede_programar_cali && (
                    <button
                      type="button"
                      onClick={() => abrirProgramar('Cali')}
                      className="dx-toque"
                      style={{
                        flex: 1, height: 48, borderRadius: 16,
                        background: `linear-gradient(135deg, ${rol.acento}, #0a6d54)`,
                        color: '#fff', font: '800 13px Manrope,sans-serif',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                        boxShadow: `0 8px 20px ${rol.acento}33`,
                      }}
                    >
                      <Icon name="add_circle" size={18} fill color="#fff" /> Programar salida
                    </button>
                  )}
                  {(datos.puede_crear_encomienda || datos.puede_programar_cali) && (
                    <button
                      type="button"
                      onClick={() => { setError(''); setModalEnc(true); }}
                      className="dx-toque"
                      style={{
                        flex: 1, height: 48, borderRadius: 16,
                        background: 'var(--surface-container)',
                        color: 'var(--on-surface)', font: '800 13px Manrope,sans-serif',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                      }}
                    >
                      <Icon name="inventory_2" size={18} fill color={rol.acento} /> + Encomienda
                    </button>
                  )}
                </div>
              )}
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
                    <div className="num" style={{ font: '800 28px/1.1 Manrope,sans-serif', letterSpacing: '-.04em', marginTop: 2 }}>
                      {hora(s.hora)}{s.hora_fin ? ` – ${hora(s.hora_fin)}` : ''}
                    </div>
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
                  <div style={{ marginTop: 18, padding: 14, borderRadius: 18, background: 'var(--surface-container)' }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>90% Conductor / pax</div>
                        <div className="num" style={{ font: '800 16px Manrope,sans-serif' }}>{dinero(s.ganancia_por_pasajero)}</div>
                        <div style={{ font: '500 10.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>{dinero(s.precio)} − {dinero(s.comision_playero)} Domix (10%)</div>
                      </div>
                      <div style={{ width: 1, background: 'var(--outline-variant)' }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>Te quedan ({pas.length} pax)</div>
                        <div className="num" style={{ font: '800 20px Manrope,sans-serif', color: rol.txt }}>{dinero(gana)}</div>
                        <div style={{ font: '500 10.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>antes de planilla y peajes</div>
                      </div>
                    </div>
                    {pas.length > 0 && (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--outline-variant)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                        <span>Al abordar (70%): <strong style={{ color: 'var(--on-surface)' }}>{dinero(pas.reduce((a, p) => a + Number(p.saldo || 0), 0))}</strong></span>
                        <span>
                          48h Domix (20%): <strong style={{ color: rol.txt }}>{dinero(Math.max(0, gana - pas.reduce((a, p) => a + Number(p.saldo || 0), 0)))}</strong>
                          {s.liquidacion_conductor_pagada ? ' · ✓ Dispersado' : ' · Pendiente'}
                        </span>
                      </div>
                    )}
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
                                {p.codigo}{Number(p.abono_pagado) > 0 ? ` · Abonó ${dinero(p.abono_pagado)}` : ''}{p.equipaje && p.equipaje !== 'ninguno' ? ` · equipaje ${p.equipaje === 'grande' ? 'grande' : 'pequeño'}` : ''}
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
                  {datos?.puede_programar_cali && (s.estado === 'en_ruta' || s.estado === 'completada') && (
                    <button
                      type="button"
                      onClick={() => abrirProgramar(s.destino === 'Cali' ? 'Cali' : 'Buenaventura', s.placa)}
                      className="dx-toque"
                      style={{ width: '100%', height: 46, marginTop: 10, borderRadius: 14, background: 'var(--surface-container)', color: 'var(--on-surface)', font: '800 13.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
                    >
                      <Icon name="sync_alt" size={18} color={rol.acento} /> Programar regreso a {s.origen}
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
                    <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 2 }}>
                      {e.largo_cm || 20}×{e.alto_cm || 15}×{e.ancho_cm || 1} cm · {e.peso_kg || 0.5} kg · Total {dinero(e.tarifa)}
                      {Number(e.pago_conductor) > 0 ? ` · Tu pago ${dinero(e.pago_conductor)}` : ''}
                    </span>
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

      {modalProg && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(6,10,16,.62)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ width: 'min(440px, 100%)', maxHeight: '90dvh', overflowY: 'auto', borderRadius: 24, background: 'var(--surface-lowest)', padding: 22, boxShadow: 'var(--elev-4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <span style={{ font: '800 18px Manrope,sans-serif' }}>Programar salida o regreso</span>
              <button type="button" onClick={() => setModalProg(false)} style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <form onSubmit={guardarSalida} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Sales desde</span>
                  <select
                    value={prog.origen}
                    onChange={(e) => setProg((p) => ({ ...p, origen: e.target.value, destino: e.target.value === 'Cali' ? 'Buenaventura' : 'Cali' }))}
                    style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700 }}
                  >
                    <option value="Cali">Cali</option>
                    <option value="Buenaventura">Buenaventura</option>
                  </select>
                </label>
                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Destino</span>
                  <input disabled value={prog.destino} style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700, opacity: 0.8 }} />
                </label>
              </div>

              <label>
                <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Fecha y hora de inicio</span>
                <input
                  type="datetime-local"
                  required
                  value={prog.hora_inicio}
                  onChange={(e) => setProg((p) => ({ ...p, hora_inicio: e.target.value }))}
                  style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700 }}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Franja horaria</span>
                  <select
                    value={prog.ventana_min}
                    onChange={(e) => setProg((p) => ({ ...p, ventana_min: e.target.value }))}
                    style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700 }}
                  >
                    <option value="0">Hora exacta</option>
                    <option value="30">+30 min</option>
                    <option value="60">+1 hora</option>
                    <option value="120">+2 horas</option>
                  </select>
                </label>
                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Puestos libres</span>
                  <input
                    type="number" min="1" max="8"
                    value={prog.puestos}
                    onChange={(e) => setProg((p) => ({ ...p, puestos: e.target.value }))}
                    style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700 }}
                  />
                </label>
              </div>

              <label>
                <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 5 }}>Placa</span>
                <input
                  required
                  value={prog.placa}
                  onChange={(e) => setProg((p) => ({ ...p, placa: e.target.value.toUpperCase() }))}
                  placeholder="Ej: WBG123"
                  style={{ width: '100%', height: 46, borderRadius: 14, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 800, textTransform: 'uppercase' }}
                />
              </label>

              <div style={{ padding: 12, borderRadius: 14, background: 'var(--surface-container)', font: '600 12px/1.45 Manrope,sans-serif', color: 'var(--on-surface-variant)' }}>
                Pasaje estándar <b>$70.000</b> · Recibes <b>90% ($63.000/pasajero)</b>: $49.000 directo al abordar y $14.000 dispersados en 48h.
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" onClick={() => setModalProg(false)} style={{ flex: 1, height: 48, borderRadius: 14, background: 'var(--surface-container)', font: '800 14px Manrope,sans-serif' }}>Cancelar</button>
                <button type="submit" disabled={busy === 'programar'} style={{ flex: 1.4, height: 48, borderRadius: 14, background: rol.acento, color: '#fff', font: '800 14px Manrope,sans-serif' }}>
                  {busy === 'programar' ? 'Publicando…' : 'Publicar salida'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalEnc && (() => {
        const cot = cotizarEncomiendaCali({
          largoCm: encForm.largo_cm,
          altoCm: encForm.alto_cm,
          anchoCm: encForm.ancho_cm,
          pesoKg: encForm.peso_kg,
          valorDeclarado: encForm.declarado_valor,
          reglas: tarifasEnc,
        });
        const aCali = encForm.tipo_ruta === 'enviar_a_cali';
        return (
          <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(6,10,16,.62)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div style={{ width: 'min(460px, 100%)', maxHeight: '92dvh', overflowY: 'auto', borderRadius: 24, background: 'var(--surface-lowest)', padding: 22, boxShadow: 'var(--elev-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <span style={{ font: '800 18px Manrope,sans-serif' }}>Registrar encomienda presencial</span>
                <button type="button" onClick={() => setModalEnc(false)} style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="close" size={18} />
                </button>
              </div>
              <form onSubmit={guardarEncomienda} style={{ display: 'grid', gap: 11 }}>
                <div style={{ display: 'flex', padding: 4, borderRadius: 14, background: 'var(--surface-container)' }}>
                  {[['traer_de_cali', 'Cali ➔ Buenaventura'], ['enviar_a_cali', 'Buenaventura ➔ Cali']].map(([v, txt]) => (
                    <button
                      key={v} type="button"
                      onClick={() => setEncForm((f) => ({
                        ...f,
                        tipo_ruta: v,
                        direccion_recogida: v === 'traer_de_cali' ? 'Terminal de Transportes, Cali' : 'Muelle El Piñal, Buenaventura',
                      }))}
                      style={{ flex: 1, height: 38, borderRadius: 10, font: '800 12.5px Manrope,sans-serif', background: encForm.tipo_ruta === v ? rol.acento : 'transparent', color: encForm.tipo_ruta === v ? '#fff' : 'var(--on-surface-variant)' }}
                    >
                      {txt}
                    </button>
                  ))}
                </div>

                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 4 }}>Descripción del producto</span>
                  <input required value={encForm.descripcion_paquete} onChange={(e) => setEncForm((f) => ({ ...f, descripcion_paquete: e.target.value }))} placeholder="Ej: caja repuestos / sobre documentos" style={{ width: '100%', height: 44, borderRadius: 12, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 600 }} />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[['largo_cm', 'Largo (cm)', 0.5], ['alto_cm', 'Alto (cm)', 0.5], ['ancho_cm', 'Ancho (cm)', 0.5], ['peso_kg', 'Peso (kg)', 0.1]].map(([k, lbl, m]) => (
                    <label key={k}>
                      <span style={{ display: 'block', fontSize: 11, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 4 }}>{lbl}</span>
                      <input type="number" required min={m} step={k === 'peso_kg' ? '0.1' : '0.5'} value={encForm[k]} onChange={(e) => setEncForm((f) => ({ ...f, [k]: e.target.value }))} style={{ width: '100%', height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 10px', fontWeight: 700 }} />
                    </label>
                  ))}
                </div>

                <label>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--on-surface-variant)', marginBottom: 4 }}>Valor declarado (opcional $)</span>
                  <input type="number" min="0" step="10000" value={encForm.declarado_valor} onChange={(e) => setEncForm((f) => ({ ...f, declarado_valor: e.target.value }))} placeholder="0" style={{ width: '100%', height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 700 }} />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input required placeholder="Quien envía" value={encForm.remitente_nombre} onChange={(e) => setEncForm((f) => ({ ...f, remitente_nombre: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 10px', fontWeight: 600 }} />
                  <input required placeholder="Celular remitente" value={encForm.remitente_telefono} onChange={(e) => setEncForm((f) => ({ ...f, remitente_telefono: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 10px', fontWeight: 600 }} />
                </div>
                <input required placeholder={`Dirección origen (${aCali ? 'Buenaventura' : 'Cali'})`} value={encForm.direccion_recogida} onChange={(e) => setEncForm((f) => ({ ...f, direccion_recogida: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 600 }} />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input required placeholder="Quien recibe" value={encForm.destinatario_nombre} onChange={(e) => setEncForm((f) => ({ ...f, destinatario_nombre: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 10px', fontWeight: 600 }} />
                  <input required placeholder="Celular destinatario" value={encForm.destinatario_telefono} onChange={(e) => setEncForm((f) => ({ ...f, destinatario_telefono: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 10px', fontWeight: 600 }} />
                </div>
                <input required placeholder={`Dirección destino (${aCali ? 'Cali' : 'Buenaventura'})`} value={encForm.direccion_entrega} onChange={(e) => setEncForm((f) => ({ ...f, direccion_entrega: e.target.value }))} style={{ height: 42, borderRadius: 12, background: 'var(--surface-container)', padding: '0 12px', fontWeight: 600 }} />

                <div style={{ padding: 12, borderRadius: 14, background: 'var(--surface-container)', font: '600 12.5px/1.45 Manrope,sans-serif' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tarifa al cliente:</span>
                    <strong style={{ color: rol.txt }}>{dinero(cot.total)}</strong>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 3 }}>
                    Tu ganancia ({100 - cot.margenDomixPct}%): <strong>{dinero(cot.conductor)}</strong> · Domix ({cot.margenDomixPct}%): {dinero(cot.domix)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                  <button type="button" onClick={() => setModalEnc(false)} style={{ flex: 1, height: 46, borderRadius: 14, background: 'var(--surface-container)', font: '800 14px Manrope,sans-serif' }}>Cancelar</button>
                  <button type="submit" disabled={busy === 'enc_nueva'} style={{ flex: 1.4, height: 46, borderRadius: 14, background: rol.acento, color: '#fff', font: '800 14px Manrope,sans-serif' }}>
                    {busy === 'enc_nueva' ? 'Registrando…' : `Registrar · ${dinero(cot.total)}`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </>
  );
}

export default function CaliConductorPage() {
  return <RequireSession><CaliContent /></RequireSession>;
}
