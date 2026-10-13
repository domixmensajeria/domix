'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import CaliCar from '../../components/CaliCar';
import { Icon, Button, Field, Pill, Spinner, EmptyState, TopBack } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import { aMapa, PUNTOS, salidasPublicas, reservar, consultarTicket, cancelarTicket, crearEncomienda, misTickets, tarifasEncomienda, TARIFAS_ENCOMIENDA_BASE } from '../../lib/cali';

/* Viajes Buenaventura ⇄ Cali por puesto.
   lista → puestos (carro) → resumen → TICKET (QR, hora, punto de encuentro)
   Además: "Mis tickets" y encomiendas intermunicipales. */

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true }) : '--:--');
const diaCorto = (iso) => {
  const d = new Date(iso);
  const hoy = new Date();
  const mismo = d.toDateString() === hoy.toDateString();
  const manana = new Date(hoy.getTime() + 86400000).toDateString() === d.toDateString();
  return mismo ? 'Hoy' : manana ? 'Mañana' : d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
};
const cuenta = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(r).padStart(2, '0')}`;
};

function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(id); }, []);
  return ahora;
}

const ESTADO_SALIDA = {
  programada: 'Programada', en_turno: 'En turno', esperando_cupo: 'Juntando pasajeros',
  lista_para_salir: 'Sale pronto', en_ruta: 'En ruta', completada: 'Completada',
};

export default function CaliPage() {
  const router = useRouter();
  const { client, saveClient } = useClientSession();
  const ahora = useAhora();

  // vista: lista | puestos | resumen | ticket | mis | encomienda
  const [vista, setVista] = useState('lista');
  const [origen, setOrigen] = useState('Buenaventura');
  const destino = origen === 'Buenaventura' ? 'Cali' : 'Buenaventura';

  const [salidas, setSalidas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [salida, setSalida] = useState(null);
  const [puesto, setPuesto] = useState(null);

  const [form, setForm] = useState({ nombre: client?.name || '', telefono: client?.phone || '', email: '', equipaje: 'ninguno', metodo_pago: 'efectivo' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);
  const [tickets, setTickets] = useState(null);

  const [enc, setEnc] = useState({
    tipo_ruta: 'traer_de_cali', tamano: 'mediano', referencia_recogida: '', referencia_entrega: '', remitente_nombre: client?.name || '', remitente_telefono: client?.phone || '', remitente_email: '',
    destinatario_nombre: '', destinatario_telefono: '', direccion_recogida: '', direccion_entrega: '', descripcion_paquete: '', declarado_valor: '',
  });
  const [encListo, setEncListo] = useState(null);
  const [tarifas, setTarifas] = useState(TARIFAS_ENCOMIENDA_BASE);
  useEffect(() => { tarifasEncomienda().then(setTarifas); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setE = (k) => (e) => setEnc((f) => ({ ...f, [k]: e.target.value }));

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      setSalidas(await salidasPublicas(origen));
      setErrorCarga('');
    } catch {
      setErrorCarga('No pudimos cargar las salidas. Revisa tu conexión.');
    }
    setCargando(false);
  }, [origen]);

  useEffect(() => { cargar(); }, [cargar]);
  // Los puestos se ocupan en vivo: se refresca mientras se mira la lista o el carro
  useEffect(() => {
    if (vista !== 'lista' && vista !== 'puestos') return;
    const id = setInterval(() => cargar(true), 10000);
    return () => clearInterval(id);
  }, [vista, cargar]);

  // Mantiene la salida elegida al día con los datos nuevos
  const salidaViva = useMemo(() => (salida ? salidas.find((s) => s.id === salida.id) || salida : null), [salida, salidas]);
  const ocupados = salidaViva?.ocupados || [];
  const libres = salidaViva ? salidaViva.puestos_totales - ocupados.length : 0;

  const abrirSalida = (s) => { setSalida(s); setPuesto(null); setError(''); setVista('puestos'); };

  const elegirPuesto = (n) => setPuesto((p) => (p === n ? null : n));

  const confirmar = async () => {
    setError('');
    if (form.nombre.trim().length < 2) return setError('Escribe tu nombre.');
    if (form.telefono.replace(/\D/g, '').length < 10) return setError('Revisa tu número de celular (10 dígitos).');
    setBusy(true);
    const r = await reservar({
      salida_id: salidaViva.id, puesto, nombre: form.nombre.trim(), telefono: form.telefono.trim(),
      email: form.email.trim(), equipaje: form.equipaje, metodo_pago: form.metodo_pago,
    });
    setBusy(false);
    if (!r.ok) {
      cargar(true);
      if (/reservado|disponible/i.test(r.mensaje)) setVista('puestos');
      setPuesto(null);
      return setError(r.mensaje);
    }
    saveClient({ ...(client || {}), name: form.nombre.trim(), phone: form.telefono.trim() });
    setTicket(r.ticket);
    setVista('ticket');
  };

  const abrirMisTickets = async () => {
    setVista('mis');
    setTickets(null);
    setTickets(await misTickets(client?.phone || form.telefono));
  };

  const cancelar = async () => {
    if (!ticket || !window.confirm('¿Cancelar este ticket? Tu puesto quedará libre para otra persona.')) return;
    setBusy(true);
    const r = await cancelarTicket(ticket.codigo, form.telefono || client?.phone);
    setBusy(false);
    if (!r.ok) return setError(r.mensaje);
    setTicket(null);
    setVista('lista');
    cargar(true);
  };

  const enviarEncomienda = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const r = await crearEncomienda({ ...enc, declarado_valor: Number(enc.declarado_valor) || 0 });
    setBusy(false);
    if (!r.ok) return setError(r.mensaje);
    setEncListo(r.encomienda);
  };

  const volver = () => {
    setError('');
    if (vista === 'puestos') return setVista('lista');
    if (vista === 'resumen') return setVista('puestos');
    if (vista === 'mis' || vista === 'encomienda') { setEncListo(null); return setVista('lista'); }
    if (vista === 'ticket') return setVista('lista');
    router.push('/');
  };

  const Tarjeta = ({ children, style }) => (
    <div style={{ background: 'var(--sf)', borderRadius: 18, padding: 16, ...style }}>{children}</div>
  );

  const AvisoError = () => error ? (
    <div style={{ display: 'flex', gap: 9, padding: 13, borderRadius: 13, background: 'var(--redS)', color: 'var(--red)', font: '600 12.5px/1.45 Manrope,sans-serif', margin: '12px 0' }}>
      <Icon name="error" size={18} fill /> <span>{error}</span>
    </div>
  ) : null;

  /* ============== TICKET ============== */
  if (vista === 'ticket' && ticket) {
    const faltaMs = new Date(ticket.hora).getTime() - ahora;
    return (
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '0 0 40px' }}>
        <TopBack title="Tu ticket" onBack={volver} />
        <div style={{ padding: '0 16px', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
          <div style={{ textAlign: 'center', padding: '6px 0 18px' }}>
            <span style={{ width: 58, height: 58, borderRadius: '50%', background: 'var(--green)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" size={32} color="#fff" />
            </span>
            <div style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 12 }}>Tu puesto está reservado</div>
            <div style={{ font: '500 13px Manrope,sans-serif', color: 'var(--mu)', marginTop: 4 }}>Muéstrale este código al conductor cuando subas.</div>
          </div>

          <div style={{ border: '1px solid var(--bd)', borderRadius: 24, background: 'var(--bg)', boxShadow: 'var(--sh)', overflow: 'hidden' }}>
            <div style={{ padding: '26px 20px 20px', textAlign: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=170x170&margin=0&data=${encodeURIComponent(ticket.codigo)}`} alt={`QR ${ticket.codigo}`} width={150} height={150} style={{ margin: '0 auto 14px', display: 'block', borderRadius: 6, background: '#fff', padding: 6 }} />
              <div style={{ font: '700 10.5px Manrope,sans-serif', color: 'var(--mu)', letterSpacing: '.12em' }}>CÓDIGO DE RESERVA</div>
              <div style={{ font: "800 28px 'IBM Plex Mono',monospace", letterSpacing: '.16em', marginTop: 5 }}>{ticket.codigo}</div>
            </div>
            <div style={{ borderTop: '2px dashed var(--bd)', display: 'flex', padding: '18px 8px' }}>
              {[['Puesto', ticket.puesto], ['Salida', hora(ticket.hora)], ['Día', diaCorto(ticket.hora)]].map(([k, v], i) => (
                <div key={k} style={{ flex: 1, textAlign: 'center', borderLeft: i ? '1px solid var(--bd)' : 'none' }}>
                  <div style={{ font: '600 10.5px Manrope,sans-serif', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{k}</div>
                  <div style={{ font: '800 18px Manrope,sans-serif', marginTop: 4 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 14, borderRadius: 18, background: 'var(--inv)', color: 'var(--invtx)', padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ font: '700 10px Manrope,sans-serif', opacity: 0.6, letterSpacing: '.08em' }}>{faltaMs > 0 ? 'SALE EN' : 'HORA DE SALIDA'}</div>
              <div style={{ font: '800 24px Manrope,sans-serif', marginTop: 2 }}>{faltaMs > 0 ? cuenta(faltaMs) : 'Ya es la hora'}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ font: '700 10px Manrope,sans-serif', opacity: 0.6, letterSpacing: '.08em' }}>PUNTO DE ENCUENTRO</div>
              <div style={{ font: '800 14px Manrope,sans-serif', marginTop: 2 }}>{(PUNTOS[ticket.origen] || PUNTOS.Buenaventura).nombre}</div>
            </div>
          </div>

          <Tarjeta style={{ marginTop: 14 }}>
            <div style={{ font: '800 14px Manrope,sans-serif', marginBottom: 8 }}>Cómo se paga</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '600 13px Manrope,sans-serif', padding: '3px 0' }}>
              <span style={{ color: 'var(--mu)' }}>Precio del puesto</span><span>{money(ticket.precio)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '600 13px Manrope,sans-serif', padding: '3px 0' }}>
              <span style={{ color: 'var(--mu)' }}>Abono sugerido (30%)</span><span>{money(ticket.abono_sugerido)}</span>
            </div>
            <div style={{ font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 8 }}>
              Domix te confirmará el abono por WhatsApp para asegurar el puesto. El resto lo pagas al abordar, en efectivo o por Nequi.
            </div>
          </Tarjeta>

          <Tarjeta style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 46, height: 46, borderRadius: '50%', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 16px Manrope,sans-serif', flex: 'none' }}>
              {(ticket.conductor || 'C').trim()[0]?.toUpperCase()}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', font: '800 15px Manrope,sans-serif' }}>{ticket.conductor || 'Conductor por confirmar'}</span>
              <span style={{ display: 'block', font: '500 12.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{[ticket.modelo, ticket.placa].filter(Boolean).join(' · ') || '—'}</span>
            </span>
            {ticket.conductor_tel && (
              <a href={`https://wa.me/57${String(ticket.conductor_tel).replace(/\D/g, '').slice(-10)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp del conductor"
                style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chat" size={19} fill color="#fff" />
              </a>
            )}
          </Tarjeta>

          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <a href={aMapa(ticket.origen)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><Button variant="soft" icon="near_me">Cómo llegar al punto de encuentro</Button></a>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Mi ticket Domix ${ticket.codigo}: ${ticket.origen} → ${ticket.destino}, ${diaCorto(ticket.hora)} ${hora(ticket.hora)}, puesto ${ticket.puesto}.`)}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
              <Button variant="green" icon="share">Compartir mi ticket</Button>
            </a>
            <Button variant="outline" onClick={abrirMisTickets}>Ver mis tickets</Button>
            <button onClick={cancelar} disabled={busy} style={{ font: '700 13px Manrope,sans-serif', color: 'var(--red)', padding: 12 }}>Cancelar este ticket</button>
          </div>
          <AvisoError />
        </div>
      </div>
    );
  }

  /* ============== RESTO DE VISTAS ============== */
  return (
    <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', paddingBottom: vista === 'puestos' || vista === 'resumen' ? 130 : 40 }}>
      <TopBack
        title={vista === 'puestos' ? 'Elige tu puesto' : vista === 'resumen' ? 'Resumen del viaje' : vista === 'mis' ? 'Mis tickets' : vista === 'encomienda' ? 'Encomienda Cali → Buenaventura' : 'Viajes a Cali'}
        onBack={volver}
        right={vista === 'lista' && <button onClick={abrirMisTickets} style={{ font: '800 12.5px Manrope,sans-serif', color: 'var(--green)', padding: '8px 4px' }}>Mis tickets</button>}
      />

      {/* ----------- LISTA ----------- */}
      {vista === 'lista' && (
        <div style={{ padding: '0 16px', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
          <div style={{ borderRadius: 24, background: '#0a0a0a', color: '#fff', padding: '20px 18px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: '600 13px Manrope,sans-serif', color: '#bbb' }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', border: '2px solid #5FBF45' }} /> {origen} · {PUNTOS[origen].nombre}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: '600 13px Manrope,sans-serif', color: '#bbb', marginTop: 7 }}>
                  <span style={{ width: 9, height: 9, background: '#fff' }} /> {destino} · {PUNTOS[destino].nombre}
                </div>
              </div>
              <button aria-label="Invertir sentido" onClick={() => { setOrigen(destino); }} style={{ width: 44, height: 44, borderRadius: '50%', background: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="swap_vert" size={22} color="#fff" />
              </button>
            </div>
            <div style={{ font: '500 12px/1.5 Manrope,sans-serif', color: '#999', marginTop: 12 }}>
              Placa blanca por puesto. Eliges tu asiento en el carro y recibes tu ticket al instante.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '4px 2px 12px' }}>
            <div style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.02em' }}>Próximas salidas</div>
            <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>{origen} → {destino}</div>
          </div>

          {cargando && <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}><Spinner /></div>}
          {errorCarga && !cargando && <AvisoError />}
          {!cargando && !errorCarga && salidas.length === 0 && (
            <EmptyState icon="airport_shuttle" title="No hay salidas programadas" body={`Por ahora no hay viajes de ${origen} a ${destino}. Vuelve más tarde o escríbenos y te avisamos cuando salga uno.`}
              action={<a href="https://wa.me/573157924906" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><Button full={false} variant="green" icon="chat">Escribir a Domix</Button></a>} />
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {salidas.map((s) => {
              const ocup = (s.ocupados || []).length;
              const lleno = ocup >= s.puestos_totales;
              const falta = Math.max(0, Math.round((new Date(s.hora).getTime() - ahora) / 60000));
              return (
                <div key={s.id} style={{ border: lleno ? '1px solid var(--bd)' : '1.5px solid var(--inv)', borderRadius: 20, padding: 15, opacity: lleno ? 0.55 : 1, background: 'var(--bg)' }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 62 }}>
                      <div style={{ font: '800 18px Manrope,sans-serif' }}>{hora(s.hora)}</div>
                      <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{diaCorto(s.hora)}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Pill tone={lleno ? 'default' : 'green'}>{lleno ? 'LLENO' : ESTADO_SALIDA[s.estado] || 'CON CUPOS'}</Pill>
                      <div style={{ font: '600 13px Manrope,sans-serif', color: 'var(--mu)', marginTop: 8 }}>
                        <b style={{ color: 'var(--tx)' }}>{s.conductor || 'Conductor'}</b> · {[s.modelo, s.placa].filter(Boolean).join(' · ')}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <span style={{ display: 'flex', gap: 4 }}>
                          {Array.from({ length: s.puestos_totales }, (_, i) => <span key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: i < ocup ? 'var(--green)' : 'var(--sf2)' }} />)}
                        </span>
                        <span style={{ font: '800 11.5px Manrope,sans-serif', color: lleno ? 'var(--mu)' : 'var(--green)' }}>
                          {lleno ? 'Sin cupos' : `${s.puestos_totales - ocup} cupo${s.puestos_totales - ocup === 1 ? '' : 's'}`}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ font: '800 17px Manrope,sans-serif' }}>{money(s.precio)}</div>
                      <div style={{ font: '600 10.5px Manrope,sans-serif', color: 'var(--mu)', margin: '2px 0 10px' }}>{falta > 0 ? `sale en ${falta < 60 ? `${falta} min` : cuenta(falta * 60000)}` : 'sale ya'}</div>
                      {!lleno && <button onClick={() => abrirSalida(s)} style={{ background: 'var(--inv)', color: 'var(--invtx)', padding: '10px 16px', borderRadius: 12, font: '800 13px Manrope,sans-serif' }}>Reservar</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={() => { setError(''); setVista('encomienda'); }} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', marginTop: 20, padding: 16, borderRadius: 18, background: 'var(--sf)', textAlign: 'left' }}>
            <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="inventory_2" size={22} fill /></span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', font: '800 14.5px Manrope,sans-serif' }}>Encomiendas de Cali a Buenaventura</span>
              <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>Camioneta de platón: la recogemos en Cali y la entregamos en tu dirección exacta · desde {money(Math.min(...Object.values(tarifas)))}</span>
            </span>
            <Icon name="chevron_right" size={22} color="var(--mu)" />
          </button>
        </div>
      )}

      {/* ----------- PUESTOS ----------- */}
      {vista === 'puestos' && salidaViva && (
        <div style={{ padding: '0 16px', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <div>
              <div style={{ font: '800 16px Manrope,sans-serif' }}>{salidaViva.origen} → {salidaViva.destino}</div>
              <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>{diaCorto(salidaViva.hora)} · {hora(salidaViva.hora)} · {money(salidaViva.precio)} por puesto</div>
            </div>
            <Pill tone={libres === 0 ? 'red' : 'green'}>{libres === 0 ? 'Lleno' : `${libres} libre${libres === 1 ? '' : 's'}`}</Pill>
          </div>

          <div style={{ padding: '14px 0 40px', opacity: libres === 0 ? 0.45 : 1 }}>
            <CaliCar total={salidaViva.puestos_totales} ocupados={ocupados} elegido={puesto} onElegir={elegirPuesto} placa={salidaViva.placa} modelo={salidaViva.modelo} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 14, borderRadius: 5, border: '2px solid var(--green)' }} /> Libre</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 14, borderRadius: 5, background: 'var(--inv)' }} /> Tuyo</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 14, borderRadius: 5, background: 'var(--red)' }} /> Ocupado</span>
          </div>
          <AvisoError />
        </div>
      )}

      {/* ----------- RESUMEN ----------- */}
      {vista === 'resumen' && salidaViva && (
        <div style={{ padding: '0 16px', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
          <Tarjeta style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 50, height: 50, borderRadius: 15, background: 'var(--inv)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="airport_shuttle" size={26} fill color="var(--invtx)" /></span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', font: '800 16px Manrope,sans-serif' }}>{salidaViva.origen} → {salidaViva.destino}</span>
              <span style={{ display: 'flex', gap: 7, marginTop: 6, flexWrap: 'wrap' }}>
                <Pill>{diaCorto(salidaViva.hora)} · {hora(salidaViva.hora)}</Pill><Pill tone="green">Puesto {puesto}</Pill>
              </span>
            </span>
          </Tarjeta>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, margin: '18px 0' }}>
            <Field required label="Tu nombre" icon="person" placeholder="Nombre y apellido" value={form.nombre} onChange={set('nombre')} />
            <Field required label="Tu celular" icon="call" type="tel" placeholder="315 792 4906" value={form.telefono} onChange={set('telefono')} />
            <Field label="Correo (opcional, para tu ticket)" icon="mail" type="email" placeholder="tu@correo.com" value={form.email} onChange={set('email')} />
          </div>

          <div style={{ font: '800 15px Manrope,sans-serif', margin: '4px 0 10px' }}>Equipaje</div>
          <div style={{ display: 'flex', gap: 9, marginBottom: 18 }}>
            {[['ninguno', 'Solo yo', 'block'], ['pequeno', 'Mochila', 'backpack'], ['grande', 'Maleta', 'luggage']].map(([v, t, ic]) => (
              <button key={v} type="button" onClick={() => setForm((f) => ({ ...f, equipaje: v }))} style={{ flex: 1, padding: '13px 6px', borderRadius: 15, background: form.equipaje === v ? 'var(--inv)' : 'var(--sf)', color: form.equipaje === v ? 'var(--invtx)' : 'var(--tx)', font: '700 12.5px Manrope,sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Icon name={ic} size={22} /> {t}
              </button>
            ))}
          </div>

          <div style={{ font: '800 15px Manrope,sans-serif', margin: '4px 0 10px' }}>Cómo pagarás</div>
          <div style={{ display: 'flex', gap: 9, marginBottom: 18 }}>
            {[['efectivo', 'Efectivo'], ['nequi', 'Nequi'], ['daviplata', 'Daviplata']].map(([v, t]) => (
              <button key={v} type="button" onClick={() => setForm((f) => ({ ...f, metodo_pago: v }))} style={{ flex: 1, height: 46, borderRadius: 13, background: form.metodo_pago === v ? 'var(--inv)' : 'var(--sf)', color: form.metodo_pago === v ? 'var(--invtx)' : 'var(--tx)', font: '700 13px Manrope,sans-serif' }}>{t}</button>
            ))}
          </div>

          <Tarjeta>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '600 13.5px Manrope,sans-serif', padding: '3px 0' }}><span style={{ color: 'var(--mu)' }}>Puesto {puesto}</span><span>{money(salidaViva.precio)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '600 13.5px Manrope,sans-serif', padding: '3px 0' }}><span style={{ color: 'var(--mu)' }}>Abono para asegurar (30%)</span><span>{money(Math.round(salidaViva.precio * 0.3 / 100) * 100)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '800 15px Manrope,sans-serif', paddingTop: 10, marginTop: 8, borderTop: '1px solid var(--bd)' }}><span>Pagas al abordar</span><span>{money(salidaViva.precio - Math.round(salidaViva.precio * 0.3 / 100) * 100)}</span></div>
          </Tarjeta>
          <AvisoError />
        </div>
      )}

      {/* ----------- MIS TICKETS ----------- */}
      {vista === 'mis' && (
        <div style={{ padding: '0 16px' }}>
          {tickets === null && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>}
          {tickets && tickets.length === 0 && (
            <EmptyState icon="confirmation_number" title="Aún no tienes tickets" body="Cuando reserves un puesto, tu ticket aparece aquí." action={<Button full={false} onClick={() => setVista('lista')}>Ver salidas</Button>} />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {(tickets || []).map((t) => (
              <button key={t.codigo} onClick={() => { setTicket(t); setForm((f) => ({ ...f, telefono: f.telefono || client?.phone || '' })); setVista('ticket'); }} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: 15, borderRadius: 18, background: 'var(--sf)', textAlign: 'left', width: '100%' }}>
                <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="confirmation_number" size={22} fill /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: '800 14.5px Manrope,sans-serif' }}>{t.origen} → {t.destino}</span>
                  <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{diaCorto(t.hora)} · {hora(t.hora)} · puesto {t.puesto} · {t.codigo}</span>
                </span>
                <Icon name="chevron_right" size={20} color="var(--mu)" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ----------- ENCOMIENDA ----------- */}
      {vista === 'encomienda' && !encListo && (
        <form onSubmit={enviarEncomienda} style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, background: 'var(--sf)' }}>
            <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="local_shipping" size={22} fill /></span>
            <span style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--mu)' }}>
              Una <b style={{ color: 'var(--tx)' }}>camioneta de platón</b> recoge tu encomienda en <b style={{ color: 'var(--tx)' }}>Cali</b> y la entrega en la <b style={{ color: 'var(--tx)' }}>dirección exacta</b> que indiques en <b style={{ color: 'var(--tx)' }}>Buenaventura</b>.
            </span>
          </div>

          <Field required label="¿Qué artículo vas a enviar?" icon="inventory_2" rows={3} value={enc.descripcion_paquete} onChange={setE('descripcion_paquete')} placeholder="Ej: nevera pequeña marca X con caja original / 2 cajas de ropa de 20 kg" />
          <div style={{ font: '800 14px Manrope,sans-serif', margin: '2px 0 0' }}>Tamaño</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            {[['pequeno', 'Pequeño', 'Cabe en una bolsa'], ['mediano', 'Mediano', 'Una caja'], ['grande', 'Grande', 'Varias cajas'], ['platon', 'Platón', 'Electrodoméstico o mueble']].map(([v, t, d]) => (
              <button key={v} type="button" onClick={() => setEnc((f) => ({ ...f, tamano: v }))} style={{ padding: '12px 10px', borderRadius: 14, textAlign: 'left', background: enc.tamano === v ? 'var(--inv)' : 'var(--sf)', color: enc.tamano === v ? 'var(--invtx)' : 'var(--tx)' }}>
                <span style={{ display: 'block', font: '800 13.5px Manrope,sans-serif' }}>{t}</span>
                <span style={{ display: 'block', font: '500 11px Manrope,sans-serif', opacity: 0.7, marginTop: 2 }}>{d}</span>
                <span style={{ display: 'block', font: '800 12.5px Manrope,sans-serif', marginTop: 5 }}>{money(tarifas[v])}</span>
              </button>
            ))}
          </div>
          <Field label="Valor declarado (opcional)" icon="payments" type="number" value={enc.declarado_valor} onChange={setE('declarado_valor')} placeholder="0" />

          <div style={{ font: '800 14px Manrope,sans-serif', margin: '8px 0 0' }}>Recogida en Cali</div>
          <Field required label="Dirección exacta donde recogemos" icon="trip_origin" value={enc.direccion_recogida} onChange={setE('direccion_recogida')} placeholder="Calle, número, barrio" />
          <Field label="Referencias (local, portería, piso, quién entrega)" icon="info" value={enc.referencia_recogida} onChange={setE('referencia_recogida')} placeholder="Ej: local 12, pregunta por Marta" />
          <Field required label="Nombre de quien entrega en Cali" icon="person" value={enc.remitente_nombre} onChange={setE('remitente_nombre')} />
          <Field required label="Celular de quien entrega" icon="call" type="tel" value={enc.remitente_telefono} onChange={setE('remitente_telefono')} />
          <Field label="Tu correo (opcional)" icon="mail" type="email" value={enc.remitente_email} onChange={setE('remitente_email')} />

          <div style={{ font: '800 14px Manrope,sans-serif', margin: '8px 0 0' }}>Entrega en Buenaventura</div>
          <Field required label="Dirección exacta de entrega" icon="location_on" value={enc.direccion_entrega} onChange={setE('direccion_entrega')} placeholder="Barrio, calle y número de la casa" />
          <Field label="Referencias (color de la casa, punto cercano)" icon="info" value={enc.referencia_entrega} onChange={setE('referencia_entrega')} placeholder="Ej: casa azul frente a la tienda" />
          <Field required label="Quién recibe" icon="person_pin" value={enc.destinatario_nombre} onChange={setE('destinatario_nombre')} />
          <Field required label="Celular de quien recibe" icon="call" type="tel" value={enc.destinatario_telefono} onChange={setE('destinatario_telefono')} />

          <Tarjeta style={{ display: 'flex', justifyContent: 'space-between', font: '800 15px Manrope,sans-serif' }}><span>Tarifa de envío ({enc.tamano})</span><span>{money(tarifas[enc.tamano])}</span></Tarjeta>
          <AvisoError />
          <Button type="submit" variant="green" icon="send" disabled={busy}>{busy ? 'Enviando…' : 'Solicitar encomienda'}</Button>
        </form>
      )}

      {vista === 'encomienda' && encListo && (
        <div style={{ padding: '0 16px', textAlign: 'center' }}>
          <span style={{ width: 58, height: 58, borderRadius: '50%', background: 'var(--green)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={32} color="#fff" /></span>
          <div style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em', margin: '12px 0 4px' }}>Encomienda solicitada</div>
          <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: 'var(--mu)' }}>Domix te contactará por WhatsApp para coordinar la recogida en Cali y la entrega en Buenaventura.</div>
          <Tarjeta style={{ margin: '18px 0' }}>
            <div style={{ font: '700 10.5px Manrope,sans-serif', color: 'var(--mu)', letterSpacing: '.12em' }}>CÓDIGO DE ENTREGA</div>
            <div style={{ font: "800 34px 'IBM Plex Mono',monospace", letterSpacing: '.2em', marginTop: 6 }}>{String(encListo.codigo_entrega).toUpperCase()}</div>
            <div style={{ font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 8 }}>Quien reciba debe dárselo al conductor. Tarifa: {money(encListo.tarifa)}.</div>
          </Tarjeta>
          <Button onClick={() => { setEncListo(null); setVista('lista'); }}>Listo</Button>
        </div>
      )}

      {/* Barra de acción fija */}
      {(vista === 'puestos' || vista === 'resumen') && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '12px 16px 20px', background: 'var(--bg)', borderTop: '1px solid var(--bd2)', zIndex: 40 }}>
          {vista === 'puestos' ? (
            libres === 0
              ? <Button onClick={() => setVista('lista')}>Ver otras salidas</Button>
              : <Button onClick={() => { setError(''); setVista('resumen'); }} disabled={!puesto} style={{ opacity: puesto ? 1 : 0.5 }}>{puesto ? `Continuar con el puesto ${puesto}` : 'Elige un puesto'}</Button>
          ) : (
            <Button variant="green" icon="confirmation_number" onClick={confirmar} disabled={busy}>{busy ? 'Reservando…' : `Reservar puesto ${puesto} · ${money(salidaViva?.precio)}`}</Button>
          )}
        </div>
      )}
    </div>
  );
}
