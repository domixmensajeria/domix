'use client';

import { useCallback, useEffect, useState } from 'react';
import TopBar from '../../components/TopBar';
import { Icon, Card, Button, Pill, Spinner, EmptyState } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';

/* Solicitudes de conductores (taxi, placa blanca, moto, bici).
   Las crea la Edge Function 'registro-conductor' con ticket. Aquí se revisan
   los documentos y se aprueba o se pide cambios. Al aprobar, el conductor ya
   puede iniciar sesión en la app del repartidor. */

const TIPO = {
  taxi: { label: 'Taxi urbano', icon: 'local_taxi' },
  motorraton: { label: 'Motorratón', icon: 'moped' },
  camioneta_platon: { label: 'Camioneta de platón', icon: 'local_shipping' },
  placa_blanca: { label: 'Placa blanca · Cali', icon: 'airport_shuttle' },
  moto: { label: 'Moto', icon: 'two_wheeler' },
  bicicleta: { label: 'Bicicleta', icon: 'pedal_bike' },
};
const ESTADO = {
  pendiente: { label: 'En revisión', tone: 'amber' },
  borrador: { label: 'Incompleta', tone: 'default' },
  aprobada: { label: 'Aprobada', tone: 'green' },
  rechazada: { label: 'Con cambios', tone: 'red' },
};
const DOC = {
  cedula: 'Cédula', licencia: 'Licencia de conducción', soat: 'SOAT', tarjeta_propiedad: 'Tarjeta de propiedad',
  tecnomecanica: 'Técnico-mecánica', tarjeta_operacion: 'Tarjeta de operación', selfie: 'Selfie',
};
const FILTROS = [
  { id: 'pendiente', label: 'En revisión' }, { id: 'aprobada', label: 'Aprobadas' },
  { id: 'rechazada', label: 'Con cambios' }, { id: 'borrador', label: 'Incompletas' }, { id: 'todas', label: 'Todas' },
];

export default function SolicitudesPage() {
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('pendiente');
  const [abierta, setAbierta] = useState(null);
  const [nota, setNota] = useState('');
  const [msg, setMsg] = useState(null);
  const [trabajando, setTrabajando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase.from('solicitudes_conductor').select('*').order('created_at', { ascending: false }).limit(150);
    if (error) setMsg({ tono: 'red', texto: 'No se pudieron cargar las solicitudes. ¿Tu sesión de administrador sigue activa?' });
    setFilas(data || []);
    setCargando(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const lista = filas.filter((f) => filtro === 'todas' || f.estado === filtro);
  const conteo = (e) => filas.filter((f) => f.estado === e).length;

  const verDoc = async (path) => {
    const { data, error } = await supabase.storage.from('documentos').createSignedUrl(path, 600);
    if (error || !data?.signedUrl) return setMsg({ tono: 'red', texto: 'No se pudo abrir el documento.' });
    window.open(data.signedUrl, '_blank', 'noopener');
  };

  const aprobar = async (s) => {
    setTrabajando(true);
    const { error } = await supabase.rpc('aprobar_solicitud_conductor', { p_id: s.id });
    setTrabajando(false);
    if (error) return setMsg({ tono: 'red', texto: error.message || 'No se pudo aprobar.' });
    setMsg({
      tono: 'green',
      texto: `${s.nombre} ${s.apellido} quedó aprobado y ya puede iniciar sesión.${s.email ? ` Se disparó notificación a ${s.email}.` : ''}`,
    });
    setAbierta(null);
    cargar();
  };

  const rechazar = async (s) => {
    if (nota.trim().length < 4) return setMsg({ tono: 'red', texto: 'Explícale al conductor qué debe corregir.' });
    setTrabajando(true);
    const { error } = await supabase.rpc('rechazar_solicitud_conductor', { p_id: s.id, p_nota: nota });
    setTrabajando(false);
    if (error) return setMsg({ tono: 'red', texto: error.message || 'No se pudo rechazar.' });
    setMsg({ tono: 'amber', texto: 'Solicitud devuelta con tu nota. El conductor la ve al consultar su ticket.' });
    setNota('');
    setAbierta(null);
    cargar();
  };

  return (
    <>
      <TopBar title="Solicitudes de conductores" subtitle="Taxis, placa blanca y mensajería que quieren unirse a Domix" />
      <div className="dx-content sb" style={{ animation: 'trFade .3s ease' }}>

        {msg && (
          <div onClick={() => setMsg(null)} style={{ cursor: 'pointer', padding: '12px 15px', borderRadius: 12, marginBottom: 14, font: '600 13px Manrope,sans-serif',
            background: `var(--${msg.tono === 'default' ? 'sf' : msg.tono + 'S'})`, color: `var(--${msg.tono === 'default' ? 'tx' : msg.tono})` }}>
            {msg.texto}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {FILTROS.map((f) => {
            const on = filtro === f.id;
            const n = f.id === 'todas' ? filas.length : conteo(f.id);
            return (
              <button key={f.id} onClick={() => setFiltro(f.id)} style={{
                height: 36, padding: '0 14px', borderRadius: 99, font: '700 12.5px Manrope,sans-serif',
                background: on ? 'var(--inv)' : 'var(--sf)', color: on ? 'var(--invtx)' : 'var(--tx)',
              }}>
                {f.label} <span style={{ opacity: .6, marginLeft: 4 }}>{n}</span>
              </button>
            );
          })}
        </div>

        {cargando && <div style={{ display: 'flex', justifyContent: 'center', padding: 50 }}><Spinner /></div>}

        {!cargando && lista.length === 0 && (
          <EmptyState icon="how_to_reg" title="Nada por aquí" body="Cuando alguien se inscriba desde app.domixmensajeria.com/registro, aparece en esta lista." />
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {lista.map((s) => {
            const t = TIPO[s.tipo] || TIPO.moto;
            const e = ESTADO[s.estado] || ESTADO.pendiente;
            const open = abierta === s.id;
            const docs = Object.entries(s.documentos || {});
            const v = s.vehiculo || {};
            return (
              <Card key={s.id} padding={0}>
                <button onClick={() => { setAbierta(open ? null : s.id); setNota(''); }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, width: '100%', textAlign: 'left' }}>
                  <span style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name={t.icon} size={23} fill />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '800 15px Manrope,sans-serif' }}>{s.nombre} {s.apellido}</span>
                    <span style={{ display: 'block', font: '500 12.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
                      {t.label}{v.placa ? ` · ${v.placa}` : ''} · {s.telefono} · {s.ticket}
                    </span>
                  </span>
                  <Pill tone={e.tone}>{e.label}</Pill>
                  {['pendiente', 'rechazada'].includes(s.estado) && (
                    <span style={{ font: '800 11px Manrope,sans-serif', color: 'var(--green)', background: 'var(--greenS)', padding: '4px 9px', borderRadius: 99 }}>
                      Revisar / Aprobar
                    </span>
                  )}
                  <Icon name={open ? 'expand_less' : 'expand_more'} size={22} color="var(--mu)" />
                </button>

                {open && (
                  <div style={{ padding: '4px 16px 18px', borderTop: '1px solid var(--bd2)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, margin: '14px 0' }}>
                      {[
                        ['Cédula', s.cedula],
                        ['WhatsApp / Celular', s.telefono || '—'],
                        ['Correo', s.email || '—'],
                        ['Vehículo', [v.marca, v.modelo, v.anio].filter(Boolean).join(' ') || '—'],
                        ['Color (vs tarjeta)', v.color || 'Sin registrar'],
                        ['Puestos', ['placa_blanca', 'taxi'].includes(s.tipo) ? (v.puestos || '4') : 'N/A (moto/bici)'],
                        ['Enviada', s.enviada_at ? new Date(s.enviada_at).toLocaleString('es-CO') : '—'],
                      ].map(([k, val]) => (
                        <div key={k}>
                          <div style={{ font: '700 10.5px Manrope,sans-serif', color: 'var(--mu)', letterSpacing: '.08em', textTransform: 'uppercase' }}>{k}</div>
                          <div style={{ font: '700 13.5px Manrope,sans-serif', marginTop: 2 }}>{val}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ font: '800 12px Manrope,sans-serif', color: 'var(--mu)', letterSpacing: '.08em', marginBottom: 8 }}>DOCUMENTOS</div>
                    {docs.length === 0 ? (
                      <div style={{ font: '500 13px Manrope,sans-serif', color: 'var(--mu)' }}>Aún no subió documentos.</div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {docs.map(([k, path]) => (
                          <Button key={k} variant="outline" icon="open_in_new" onClick={() => verDoc(path)}>{DOC[k] || k}</Button>
                        ))}
                      </div>
                    )}

                    {s.notas && s.estado === 'rechazada' && (
                      <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: 'var(--redS)', color: 'var(--red)', font: '600 12.5px/1.5 Manrope,sans-serif' }}>Nota enviada: {s.notas}</div>
                    )}

                    {['pendiente', 'rechazada'].includes(s.estado) ? (
                      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <textarea
                          value={nota} onChange={(e) => setNota(e.target.value)} rows={2}
                          placeholder="Si algo está mal, escribe qué debe corregir (ej: el color o la foto de la licencia no coinciden)"
                          style={{ width: '100%', padding: 12, borderRadius: 12, background: 'var(--sf)', font: '500 13px Manrope,sans-serif', resize: 'none' }}
                        />
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <Button variant="green" icon="check_circle" disabled={trabajando} onClick={() => aprobar(s)}>Aprobar y activar cuenta</Button>
                          {s.estado === 'pendiente' && <Button variant="outline" icon="undo" disabled={trabajando} onClick={() => rechazar(s)}>Pedir cambios</Button>}
                          <a href={`https://wa.me/57${String(s.telefono || '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hola ${s.nombre || ''}, revisamos tu solicitud ${s.ticket} en Domix:`)}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                            <Button variant="soft" icon="chat">WhatsApp</Button>
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <a href={`https://wa.me/57${String(s.telefono || '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`¡Hola ${s.nombre || ''}! Tu cuenta en Domix Mensajería está aprobada. Ingresa a https://app.domixmensajeria.com`)}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                          <Button variant="soft" icon="chat">Enviar WhatsApp de bienvenida</Button>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
