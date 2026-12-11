'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import CaliCar from '../../components/CaliCar';
import MapView from '../../components/MapView';
import AddressField from '../../components/AddressField';
import { medir } from '../../lib/medir';
import CampoTelefono, { telefonoValido } from '../../components/CampoTelefono';
import VerificarTelefono from '../../components/VerificarTelefono';
import { ofrecerInstalar } from '../../lib/instalar';
import { Icon, Button, Field, Spinner, EmptyState, TopBack } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import {
  aMapa, PUNTOS, salidasPublicas, reservar, consultarTicket, cancelarTicket, crearEncomienda, misTickets,
  tarifasEncomienda, TARIFAS_ENCOMIENDA_BASE,
} from '../../lib/cali';
import { cotizarEncomiendaCali } from '../../lib/pricing';

/* Viajes Buenaventura ⇄ Cali por puesto. Diseño fiel al de Turapp:
   lista de salidas → elige tu puesto (carro) → resumen del viaje → ticket con QR → seguimiento.
   Los datos son reales: puestos ocupados en vivo, ticket con código, estado de la salida. */

const JADE = '#0f8a6d';
const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '--:--');
const diaCorto = (iso) => {
  const d = new Date(iso); const h = new Date();
  return d.toDateString() === h.toDateString() ? 'Hoy' : new Date(h.getTime() + 86400000).toDateString() === d.toDateString() ? 'Mañana' : d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
};
const cuenta = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(r).padStart(2, '0')}`;
};
const abono30 = (p) => Math.round((Number(p) || 0) * 0.3 / 100) * 100;

function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(id); }, []);
  return ahora;
}

const Flecha = ({ color = '#111' }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
);
const Equis = ({ size = 16, color = '#111' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg>
);

export default function CaliPage() {
  const router = useRouter();
  const { client, saveClient } = useClientSession();
  const ahora = useAhora();

  // vista: list | seats | payment | confirmed | track | mis | encomienda
  const [vista, setVista] = useState('list');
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
  const [verificando, setVerificando] = useState(false);

  const [enc, setEnc] = useState({
    tipo_ruta: 'traer_de_cali', tamano: 'mediano', referencia_recogida: '', referencia_entrega: '',
    largo_cm: 20, alto_cm: 15, ancho_cm: 10, peso_kg: 1,
    remitente_nombre: client?.name || '', remitente_telefono: client?.phone || '', remitente_email: '',
    destinatario_nombre: '', destinatario_telefono: '', direccion_recogida: '', direccion_entrega: '', descripcion_paquete: '', declarado_valor: '',
  });
  const [encListo, setEncListo] = useState(null);
  const [tarifas, setTarifas] = useState(TARIFAS_ENCOMIENDA_BASE);
  useEffect(() => { tarifasEncomienda().then(setTarifas); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setE = (k) => (e) => setEnc((f) => ({ ...f, [k]: e.target.value }));

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try { setSalidas(await salidasPublicas(origen)); setErrorCarga(''); }
    catch { setErrorCarga('No pudimos cargar las salidas. Revisa tu conexión.'); }
    setCargando(false);
  }, [origen]);

  useEffect(() => { cargar(); }, [cargar]);
  // Los puestos se ocupan en vivo
  useEffect(() => {
    if (vista !== 'list' && vista !== 'seats') return;
    const id = setInterval(() => cargar(true), 10000);
    return () => clearInterval(id);
  }, [vista, cargar]);

  // El seguimiento consulta el ticket real (estado de la salida) cada 10 s
  useEffect(() => {
    if (vista !== 'track' || !ticket) return;
    const tel = form.telefono || client?.phone;
    const id = setInterval(async () => { const t = await consultarTicket(ticket.codigo, tel); if (t) setTicket(t); }, 10000);
    return () => clearInterval(id);
  }, [vista, ticket, form.telefono, client?.phone]);

  const salidaViva = useMemo(() => (salida ? salidas.find((s) => s.id === salida.id) || salida : null), [salida, salidas]);
  const ocupados = salidaViva?.ocupados || [];
  const totalPuestos = salidaViva?.puestos_totales || 4;
  const libres = salidaViva ? totalPuestos - ocupados.length : 0;
  const llena = salidaViva ? libres <= 0 : false;

  const abrirSalida = (s) => { setSalida(s); setPuesto(null); setError(''); setVista('seats'); };
  const elegirPuesto = (n) => setPuesto((p) => (p === n ? null : n));

  const confirmar = async () => {
    setError('');
    if (form.nombre.trim().length < 2) return setError('Escribe tu nombre.');
    if (!telefonoValido(form.telefono)) return setError('Revisa tu número de celular.');
    setBusy(true);
    const r = await reservar({
      salida_id: salidaViva.id, puesto, nombre: form.nombre.trim(), telefono: form.telefono.trim(),
      email: form.email.trim(), equipaje: form.equipaje, metodo_pago: form.metodo_pago,
    });
    setBusy(false);
    if (!r.ok) {
      cargar(true);
      if (/reservado|disponible/i.test(r.mensaje)) setVista('seats');
      setPuesto(null);
      return setError(r.mensaje);
    }
    saveClient({ ...(client || {}), name: form.nombre.trim(), phone: form.telefono.trim() });
    medir('cali_puesto_reservado');
    setTicket(r.ticket);
    setVista('confirmed');
    if (r.ticket.estado === 'por_verificar') setVerificando(true); else ofrecerInstalar();
  };

  // Al verificar el celular el puesto queda confirmado: se vuelve a pedir el ticket real
  const alVerificar = async () => {
    setVerificando(false);
    if (ticket) {
      const t = await consultarTicket(ticket.codigo, form.telefono || client?.phone);
      setTicket(t || { ...ticket, estado: 'confirmada' });
    }
    if (encListo) setEncListo({ ...encListo, estado: 'pendiente' });
    ofrecerInstalar();
  };

  const abrirMisTickets = async () => {
    setVista('mis');
    setTickets(null);
    try {
      const res = await misTickets(client?.phone || form.telefono);
      setTickets(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Error al abrir mis tickets:', err);
      setTickets([]);
    }
  };

  const cancelar = async () => {
    if (!ticket || !window.confirm('¿Cancelar este ticket? Tu puesto quedará libre para otra persona.')) return;
    setBusy(true);
    const r = await cancelarTicket(ticket.codigo, form.telefono || client?.phone);
    setBusy(false);
    if (!r.ok) return setError(r.mensaje);
    setTicket(null); setVista('list'); cargar(true);
  };

  const enviarEncomienda = async (e) => {
    e.preventDefault(); setError('');
    if (!telefonoValido(enc.remitente_telefono) || !telefonoValido(enc.destinatario_telefono)) return setError('Revisa los celulares de quien entrega y de quien recibe.');
    setBusy(true);
    const r = await crearEncomienda({ ...enc, declarado_valor: Number(enc.declarado_valor) || 0 });
    setBusy(false);
    if (!r.ok) return setError(r.mensaje);
    medir('cali_encomienda_creada', { tamano: enc.tamano, sentido: enc.tipo_ruta });
    setEncListo(r.encomienda);
    if (r.encomienda.estado === 'por_verificar') setVerificando(true); else ofrecerInstalar();
  };

  const Tarjeta = ({ children, style }) => (<div style={{ background: 'var(--sf)', borderRadius: 18, padding: 16, ...style }}>{children}</div>);
  const AvisoError = () => (error ? (
    <div style={{ display: 'flex', gap: 9, padding: 13, borderRadius: 14, background: '#FFEBEB', color: '#c0392b', font: '600 13px/1.5 Manrope,sans-serif', margin: '12px 0' }}>
      <Icon name="error" size={18} fill /> <span>{error}</span>
    </div>
  ) : null);

  const lienzo = { position: 'absolute', inset: 0, overflowY: 'auto', background: 'var(--bg)', color: 'var(--tx)', fontFamily: 'Manrope, sans-serif' };

  /* ======================= 1. LISTA DE SALIDAS ======================= */
  if (vista === 'list') {
    const proxima = salidas.find((s) => (s.ocupados || []).length < s.puestos_totales) || salidas[0];
    const precioRef = proxima?.precio || 70000;
    return (
      <div key="list" className="sb" style={lienzo}>
        <div style={{ animation: 'trFade .3s ease', paddingBottom: 40 }}>
          <div style={{ position: 'relative', overflow: 'hidden', padding: '56px 16px 32px', background: '#0a0a0a', borderBottomLeftRadius: 32, borderBottomRightRadius: 32, marginBottom: 24, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
            <div style={{ position: 'absolute', top: -100, right: -50, width: 300, height: 300, background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 70%)', borderRadius: '50%' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, position: 'relative', zIndex: 2 }}>
              <button aria-label="Volver" onClick={() => router.push('/')} style={{ width: 40, height: 40, borderRadius: '50%', background: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Flecha color="#fff" /></button>
              <div style={{ background: '#222', borderRadius: 12, padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6, font: '800 10px Manrope,sans-serif', color: '#fff' }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', border: `2px solid ${JADE}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ width: 4, height: 4, background: JADE, borderRadius: '50%' }} /></span>
                Estás en {origen}
              </div>
              <span style={{ flex: 1 }} />
              <button onClick={abrirMisTickets} style={{ background: '#222', color: '#fff', borderRadius: 12, padding: '8px 12px', font: '800 11px Manrope,sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="confirmation_number" size={15} color="#fff" /> Mis tickets
              </button>
            </div>
            <div style={{ font: '800 36px Manrope,sans-serif', marginBottom: 16, color: '#fff', position: 'relative', zIndex: 2, letterSpacing: '-0.03em' }}>Viajes a {destino}</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: '600 13px Manrope,sans-serif', color: '#aaa' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', border: `2px solid ${JADE}` }} /> {origen} · {PUNTOS[origen].nombre}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: '600 13px Manrope,sans-serif', color: '#aaa', marginTop: 6 }}>
                  <div style={{ width: 8, height: 8, background: '#fff' }} /> {destino} · {PUNTOS[destino].nombre}
                </div>
              </div>
              <button aria-label="Invertir sentido" onClick={() => setOrigen(destino)} style={{ width: 40, height: 40, borderRadius: '50%', background: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L21 16M17 20L13 16" /></svg>
              </button>
            </div>
          </div>

          <div style={{ padding: '0 16px' }}>
            {/* Tarjeta de pasaje */}
            <div style={{ background: '#FFF7E6', borderRadius: 24, padding: 24, boxShadow: '0 8px 32px rgba(0,0,0,0.05)', marginBottom: 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                <div style={{ display: 'inline-flex', color: '#c98a1e', font: '800 11px Manrope,sans-serif', letterSpacing: '0.05em' }}>⚡ PASAJE POR PUESTO</div>
                <div style={{ font: '800 12px Manrope,sans-serif', color: '#c98a1e' }}>Reserva con el 30%</div>
              </div>
              <div style={{ font: '800 48px Manrope,sans-serif', color: '#c98a1e', letterSpacing: '-0.03em', display: 'flex', alignItems: 'baseline', gap: 8 }}>
                {money(precioRef)} <span style={{ font: '600 14px Manrope,sans-serif', letterSpacing: 0 }}>por puesto</span>
              </div>
              <div style={{ display: 'flex', gap: 4, margin: '16px 0 12px' }}>
                <div style={{ height: 4, flex: 3, background: '#c98a1e', borderRadius: 2 }} /><div style={{ height: 4, flex: 7, background: '#F0E5D1', borderRadius: 2 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', font: '800 12px Manrope,sans-serif', color: '#c98a1e' }}>
                <div>Abono {money(abono30(precioRef))}</div>
                <div>Resto al abordar {money(precioRef - abono30(precioRef))}</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
              <div style={{ font: '800 22px Manrope,sans-serif', color: 'var(--tx)', letterSpacing: '-0.02em' }}>Próximas salidas</div>
              <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>{new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</div>
            </div>

            <div style={{ background: 'var(--bg)', borderRadius: 24, padding: 8, border: '1px solid var(--bd)' }}>
              {cargando ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--mu)', font: '600 13px Manrope,sans-serif' }}>Cargando salidas...</div>
              ) : errorCarga ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#c0392b', font: '600 13px Manrope,sans-serif' }}>{errorCarga}</div>
              ) : salidas.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--mu)', font: '600 13px/1.5 Manrope,sans-serif' }}>
                  No hay salidas programadas por ahora. Vuelve a intentarlo más tarde o <a href="https://wa.me/573157924906" target="_blank" rel="noreferrer" style={{ color: JADE, fontWeight: 800 }}>escríbenos</a> y te avisamos cuando salga una.
                </div>
              ) : salidas.map((s, idx) => {
                const occ = (s.ocupados || []).length;
                const full = occ >= s.puestos_totales;
                const falta = Math.max(0, Math.round((new Date(s.hora).getTime() - ahora) / 60000));
                return (
                  <div key={s.id}>
                    {idx > 0 && <div style={{ height: 1, background: 'var(--bd)', margin: '0 16px' }} />}
                    <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 16, opacity: full ? 0.5 : 1, borderRadius: full ? 0 : 16, border: full ? 'none' : '1.5px solid var(--inv)', margin: full ? 0 : 8, background: full ? 'transparent' : 'var(--bg)' }}>
                      <div style={{ font: '800 17px Manrope,sans-serif', minWidth: 54, color: 'var(--tx)' }}>
                        <div>{hora(s.hora)}</div>
                        {s.hora_fin && <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)' }}>a {hora(s.hora_fin)}</div>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'inline-flex', background: full ? 'var(--sf2)' : '#e7f3ef', color: full ? 'var(--mu)' : JADE, font: '800 9px Manrope,sans-serif', padding: '4px 8px', borderRadius: 6, marginBottom: 4, letterSpacing: '0.05em' }}>{full ? 'LLENO' : 'CON CUPOS'}</div>
                        <div style={{ font: '600 13px Manrope,sans-serif', color: 'var(--mu)' }}><span style={{ color: 'var(--tx)', fontWeight: 800 }}>{s.conductor || 'Conductor'}</span> · {[s.modelo, s.placa].filter(Boolean).join(' ') || 'Vehículo'}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {Array.from({ length: s.puestos_totales }, (_, n) => <div key={n} style={{ width: 8, height: 8, borderRadius: '50%', background: n < occ ? JADE : 'var(--sf2)' }} />)}
                          </div>
                          <div style={{ font: '800 11px Manrope,sans-serif', color: full ? 'var(--mu)' : JADE }}>{occ}/{s.puestos_totales} <span style={{ fontWeight: 500, color: 'var(--mu)' }}>{full ? 'Sin cupos' : `quedan ${s.puestos_totales - occ} cupos`}</span></div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ font: '800 16px Manrope,sans-serif', color: full ? 'var(--mu)' : 'var(--tx)', marginBottom: 4 }}>{money(s.precio)}</div>
                        <div style={{ font: '600 10px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 12 }}>{falta > 0 ? `sale en ${falta < 60 ? `${falta} min` : cuenta(falta * 60000)}` : 'sale ya'}</div>
                        {full ? (
                          <div style={{ background: 'var(--sf2)', color: 'var(--mu)', padding: '10px 16px', borderRadius: 12, font: '800 12px Manrope,sans-serif', display: 'inline-block' }}>Lleno</div>
                        ) : (
                          <button onClick={() => abrirSalida(s)} style={{ background: 'var(--inv)', color: 'var(--invtx)', padding: '10px 16px', borderRadius: 12, font: '800 13px Manrope,sans-serif', display: 'inline-block' }}>Reservar</button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={() => { setError(''); setEncListo(null); setVista('encomienda'); }} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', marginTop: 22, padding: 16, borderRadius: 18, background: 'var(--sf)', textAlign: 'left' }}>
              <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="inventory_2" size={22} fill /></span>
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', font: '800 14.5px Manrope,sans-serif' }}>Encomiendas Buenaventura ⇄ Cali</span>
                <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>Placa blanca / platón · desde {money(tarifas.baseMinima || 26000)}</span>
              </span>
              <Icon name="chevron_right" size={22} color="var(--mu)" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ======================= 2. ELIGE TU PUESTO ======================= */
  if (vista === 'seats' && salidaViva) {
    const faltaMs = new Date(salidaViva.hora).getTime() - ahora;
    const usuarioVerificado = Boolean(client?.phone || form.telefono);
    const nombreCond = salidaViva.conductor || 'Conductor asignado';
    const inicialCond = (nombreCond.charAt(0) || 'C').toUpperCase();
    const telCond = String(salidaViva.conductor_tel || '3157924906').replace(/\D/g, '').slice(-10);

    return (
      <div key="seats" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#F8FAFC', color: '#0F172A', fontFamily: 'Manrope, sans-serif', animation: 'trFade .25s ease', overflow: 'hidden' }}>
        {/* Header compacto estilo Material Design 3 */}
        <div style={{ padding: '38px 16px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 'none' }}>
          <button aria-label="Volver" onClick={() => setVista('list')} style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}><Flecha /></button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ font: '800 16px Manrope,sans-serif', letterSpacing: '-0.01em' }}>Elige tu puesto</div>
            <div style={{ font: '600 11.5px Manrope,sans-serif', color: '#64748B' }}>{salidaViva.origen} → {salidaViva.destino} · {hora(salidaViva.hora)}</div>
          </div>
          <div style={{ background: '#FEF3C7', color: '#B45309', padding: '5px 10px', borderRadius: 20, font: '800 11px Manrope,sans-serif', display: 'flex', alignItems: 'center', gap: 4 }}>⏱ {cuenta(faltaMs)}</div>
        </div>

        {/* Tarjeta Conductor M3 con desbloqueo de teléfono */}
        <div style={{ margin: '0 16px 8px', background: '#FFFFFF', borderRadius: 16, padding: '10px 14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.02)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flex: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div style={{ position: 'relative', width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, #1E293B, #0F172A)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 15px Manrope,sans-serif', flex: 'none', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
              {inicialCond}
              <div style={{ position: 'absolute', bottom: -2, right: -2, width: 12, height: 12, borderRadius: '50%', background: JADE, border: '2px solid #fff' }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: '800 13px Manrope,sans-serif', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {nombreCond} <span style={{ color: JADE, fontSize: 10.5, fontWeight: 700, marginLeft: 2 }}>✓ Verificado</span>
              </div>
              <div style={{ font: '600 11px Manrope,sans-serif', color: '#64748B' }}>
                {[salidaViva.modelo, salidaViva.placa].filter(Boolean).join(' · ') || 'Placa blanca'} · ⭐ 4.9
              </div>
            </div>
          </div>

          {/* Desbloqueo de teléfono para usuarios con número verificado */}
          {usuarioVerificado ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>
              <a href={`tel:+57${telCond}`} title="Llamar al conductor" style={{ width: 34, height: 34, borderRadius: 10, background: '#F1F5F9', border: '1px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0F172A', textDecoration: 'none' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              </a>
              <a href={`https://wa.me/57${telCond}`} target="_blank" rel="noreferrer" title="WhatsApp conductor" style={{ width: 34, height: 34, borderRadius: 10, background: '#E7F5EE', border: '1px solid #B8E4D0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: JADE, textDecoration: 'none' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
              </a>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setVerificando(true)}
              title="El contacto directo se desbloquea al verificar tu número"
              style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: 99, padding: '5px 9px', display: 'flex', alignItems: 'center', gap: 4, font: '700 10px Manrope,sans-serif', color: '#475569', flex: 'none', cursor: 'pointer' }}
            >
              <span>🔒</span> <span>Desbloquear contacto</span>
            </button>
          )}
        </div>

        {/* Barra de progreso de cupos M3 */}
        <div style={{ padding: '0 16px', marginBottom: 6, flex: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <div style={{ font: '700 13px Manrope,sans-serif', color: '#1E293B' }}>
              {llena ? 'Salida completa' : `Quedan ${libres} cupo${libres === 1 ? '' : 's'}`} <span style={{ color: '#64748B', fontWeight: 500, fontSize: 11 }}>· se llena rápido</span>
            </div>
            <div style={{ font: '800 13px Manrope,sans-serif', color: llena ? '#EF4444' : JADE }}>
              {ocupados.length}/{totalPuestos} <span style={{ fontSize: 9.5, color: '#94A3B8' }}>CUPOS</span>
            </div>
          </div>
          <div style={{ height: 4, background: '#E2E8F0', borderRadius: 2, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${(ocupados.length / totalPuestos) * 100}%`, background: llena ? '#EF4444' : JADE, borderRadius: 2, transition: 'width 0.3s ease' }} />
          </div>
        </div>

        {/* Carro compacto que cabe en el viewport */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', padding: '4px 0', opacity: llena ? 0.4 : 1, transition: 'opacity 0.3s ease' }}>
          <CaliCar total={totalPuestos} ocupados={ocupados} elegido={puesto} onElegir={elegirPuesto} placa={salidaViva.placa} modelo={salidaViva.modelo} />
        </div>

        {llena ? (
          <div style={{ flex: 'none', background: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: '20px 20px 24px', boxShadow: '0 -4px 24px rgba(0,0,0,0.06)' }}>
            <div style={{ font: '800 16px Manrope,sans-serif', marginBottom: 4 }}>Esta salida ya está completa</div>
            <div style={{ font: '500 12.5px/1.4 Manrope,sans-serif', color: '#64748B', marginBottom: 14 }}>Todos los puestos fueron reservados. Revisa la lista para elegir la siguiente salida.</div>
            <button onClick={() => setVista('list')} style={{ width: '100%', height: 48, borderRadius: 14, background: '#0F172A', color: '#fff', font: '800 14px Manrope,sans-serif' }}>Ver otras salidas</button>
          </div>
        ) : (
          <div style={{ flex: 'none', padding: '10px 16px 20px', borderTop: '1px solid #E2E8F0', background: '#FFFFFF' }}>
            {/* Leyenda Material 3 */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginBottom: 10, font: '600 11px Manrope,sans-serif', color: '#64748B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 4, background: '#F8FAFC', border: '1px solid #CBD5E1' }} /> Disponible</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 4, background: JADE }} /> Seleccionado</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 4, background: '#EFEFEF' }} /> Ocupado</div>
            </div>
            <button
              onClick={() => { setError(''); setVista('payment'); }}
              disabled={!puesto}
              style={{
                width: '100%',
                height: 50,
                borderRadius: 14,
                background: puesto ? 'linear-gradient(135deg, #0F8A6D 0%, #0B6B54 100%)' : '#E2E8F0',
                color: puesto ? '#ffffff' : '#94A3B8',
                font: '800 15px Manrope,sans-serif',
                boxShadow: puesto ? '0 8px 20px rgba(15,138,109,0.3)' : 'none',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: puesto ? 'pointer' : 'default',
              }}
            >
              {puesto ? `Continuar con el puesto ${puesto}` : 'Elige un puesto disponible'}
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ======================= 3. RESUMEN DEL VIAJE ======================= */
  if (vista === 'payment' && salidaViva && puesto) {
    const precio = Number(salidaViva.precio) || 0;
    const abono = abono30(precio);
    const entrada = { width: '100%', height: 50, borderRadius: 14, background: '#f5f5f5', padding: '0 16px', font: '600 15px Manrope,sans-serif', color: '#111' };
    return (
      <div key="payment" className="sb" style={{ ...lienzo, background: '#fcfcfc', color: '#111', animation: 'trFade .3s ease' }}>
        <div style={{ position: 'sticky', top: 0, background: 'rgba(252,252,252,0.85)', backdropFilter: 'blur(12px)', zIndex: 10, padding: '40px 24px 20px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button aria-label="Volver" onClick={() => setVista('seats')} style={{ width: 40, height: 40, borderRadius: 12, background: '#fff', border: '1px solid #eaeaea', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}><Flecha /></button>
            <div style={{ font: '800 22px/1 Manrope,sans-serif', letterSpacing: '-0.03em' }}>Resumen del viaje</div>
          </div>
        </div>

        <div style={{ padding: 24 }}>
          <div style={{ background: '#fff', borderRadius: 24, padding: 24, marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20, boxShadow: '0 8px 24px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.02)' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, #1a1a1a, #333)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}><span style={{ fontSize: 28 }}>🚙</span></div>
            <div style={{ flex: 1 }}>
              <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-0.02em', color: '#111', marginBottom: 4 }}>{salidaViva.origen} → {salidaViva.destino}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, font: '600 13px Manrope,sans-serif', color: '#666', flexWrap: 'wrap' }}>
                <div style={{ background: '#f5f5f5', padding: '4px 8px', borderRadius: 6 }}>{diaCorto(salidaViva.hora)}, {hora(salidaViva.hora)}{salidaViva.hora_fin ? ` – ${hora(salidaViva.hora_fin)}` : ''}</div>
                <div style={{ background: '#e0f2f1', color: JADE, padding: '4px 8px', borderRadius: 6 }}>Puesto {puesto}</div>
              </div>
            </div>
          </div>

          <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-0.02em', marginBottom: 20 }}>Estructura de pago</div>
          <div style={{ background: '#fff', borderRadius: 24, padding: 24, marginBottom: 32, boxShadow: '0 8px 24px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, position: 'relative' }}>
              <div style={{ position: 'absolute', left: 15, top: 32, bottom: -8, width: 2, background: '#e0f2f1' }} />
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: JADE, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 14px Manrope,sans-serif', zIndex: 2, boxShadow: '0 4px 12px rgba(15,138,109,0.3)' }}>1</div>
              <div style={{ flex: 1, paddingBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ font: '800 16px Manrope,sans-serif' }}>Reserva ahora</div>
                  <div style={{ font: '800 16px Manrope,sans-serif', color: JADE }}>{money(abono)}</div>
                </div>
                <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: '#666' }}>Aseguras tu puesto en el vehículo para viajar a la hora indicada. Domix te confirma el abono por WhatsApp.</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f5f5f5', color: '#888', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 14px Manrope,sans-serif', zIndex: 2 }}>2</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ font: '800 16px Manrope,sans-serif' }}>Pagas al abordar</div>
                  <div style={{ font: '800 16px Manrope,sans-serif' }}>{money(precio - abono)}</div>
                </div>
                <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: '#666' }}>El resto lo pagas en efectivo o Nequi directamente al conductor.</div>
              </div>
            </div>
          </div>

          <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-0.02em', marginBottom: 14 }}>Tus datos</div>
          <div style={{ background: '#fff', borderRadius: 24, padding: 20, marginBottom: 32, boxShadow: '0 8px 24px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input placeholder="Nombre y apellido" value={form.nombre} onChange={set('nombre')} autoComplete="name" style={entrada} />
            <CampoTelefono estilo="claro" value={form.telefono} onChange={(v) => setForm((f) => ({ ...f, telefono: v }))} />
            <input placeholder="Correo (opcional, para tu ticket)" value={form.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" style={entrada} />
          </div>

          <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-0.02em', marginBottom: 16 }}>Equipaje (Opcional)</div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
            {[{ v: 'ninguno', lbl: 'Ninguno', icon: '🚫', desc: 'Solo tú' }, { v: 'pequeno', lbl: 'Pequeño', icon: '🎒', desc: 'Mochila' }, { v: 'grande', lbl: 'Grande', icon: '🧳', desc: 'Bodega' }].map((l) => (
              <button key={l.v} onClick={() => setForm((f) => ({ ...f, equipaje: l.v }))} style={{ flex: 1, padding: '16px 8px', borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, border: '2px solid', borderColor: form.equipaje === l.v ? '#111' : 'transparent', background: form.equipaje === l.v ? '#f9f9f9' : '#fff', color: '#111', transition: 'all 0.2s ease', boxShadow: form.equipaje === l.v ? 'none' : '0 4px 12px rgba(0,0,0,0.03)' }}>
                <div style={{ width: 48, height: 48, borderRadius: 16, background: form.equipaje === l.v ? '#111' : '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 24 }}>{l.icon}</span></div>
                <div style={{ font: '800 14px Manrope,sans-serif' }}>{l.lbl}</div>
                <div style={{ font: '500 11px Manrope,sans-serif', color: '#888' }}>{l.desc}</div>
              </button>
            ))}
          </div>

          <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-0.02em', marginBottom: 14 }}>Cómo pagarás</div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
            {[['efectivo', 'Efectivo'], ['nequi', 'Nequi'], ['daviplata', 'Daviplata']].map(([v, t]) => (
              <button key={v} onClick={() => setForm((f) => ({ ...f, metodo_pago: v }))} style={{ flex: 1, height: 48, borderRadius: 14, background: form.metodo_pago === v ? '#111' : '#fff', color: form.metodo_pago === v ? '#fff' : '#111', border: '1px solid #eaeaea', font: '800 13px Manrope,sans-serif' }}>{t}</button>
            ))}
          </div>

          {error && <div style={{ background: '#FFEBEB', color: '#c0392b', padding: '14px 16px', borderRadius: 14, font: '600 13px/1.5 Manrope,sans-serif', marginBottom: 20 }}>{error}</div>}

          <button onClick={confirmar} disabled={busy} style={{ width: '100%', height: 60, borderRadius: 20, background: busy ? '#888' : 'linear-gradient(135deg, #111, #333)', color: '#fff', font: '800 17px Manrope,sans-serif', boxShadow: '0 12px 24px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 30 }}>
            {busy ? 'Reservando...' : `Reservar puesto · ${money(abono)}`}
            {!busy && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>}
          </button>
        </div>
      </div>
    );
  }

  /* ======================= 4. TICKET ======================= */
  if (vista === 'confirmed' && ticket) {
    const faltaMs = new Date(ticket.hora).getTime() - ahora;
    const nombreCond = ticket.conductor || 'Conductor';
    const iniciales = nombreCond.split(' ').filter(Boolean).slice(0, 1).map((w) => w[0]).join('').toUpperCase() || 'C';
    const telCond = String(ticket.conductor_tel || '').replace(/\D/g, '').slice(-10);
    const iconBtn = { width: 40, height: 40, borderRadius: '50%', background: '#fff', border: '1px solid #eaeae8', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' };
    return (
      <div key="confirmed" className="sb" style={{ ...lienzo, background: '#fff', color: '#111', display: 'flex', flexDirection: 'column', animation: 'trFade .3s ease' }}>
        <button aria-label="Cerrar" onClick={() => { setVista('list'); cargar(true); }} style={{ position: 'absolute', top: 56, right: 20, width: 36, height: 36, borderRadius: '50%', background: '#f4f4f3', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}><Equis /></button>

        <div style={{ padding: '60px 24px 24px', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: JADE, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
          </div>
          <div style={{ font: '800 24px Manrope,sans-serif', letterSpacing: '-0.02em', marginBottom: 8 }}>{ticket.estado === 'por_verificar' ? 'Tu puesto está apartado' : 'Tu puesto está asegurado'}</div>
          <div style={{ font: '500 14px Manrope,sans-serif', color: '#666' }}>{ticket.estado === 'por_verificar' ? 'Confirma tu celular con el código para asegurarlo.' : 'Muéstrale este código al conductor cuando subas al carro.'}</div>
          {ticket.estado === 'por_verificar' && (
            <button onClick={() => setVerificando(true)} style={{ marginTop: 16, height: 48, padding: '0 22px', borderRadius: 14, background: '#111', color: '#fff', font: '800 14px Manrope,sans-serif' }}>Verificar mi celular</button>
          )}
        </div>

        <div style={{ margin: '0 24px 24px', border: '1px solid #eaeae8', borderRadius: 24, background: '#fff', boxShadow: '0 12px 32px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '32px 24px', textAlign: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=0&data=${encodeURIComponent(ticket.codigo)}`} alt={`QR ${ticket.codigo}`} width={160} height={160} style={{ display: 'block', margin: '0 auto 24px' }} />
            <div style={{ font: '700 11px Manrope,sans-serif', color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>CÓDIGO DE RESERVA</div>
            <div style={{ font: '800 26px Manrope,sans-serif', letterSpacing: '0.25em', color: '#111' }}>{ticket.codigo}</div>
          </div>
          <div style={{ borderTop: '2px dashed #eaeae8', position: 'relative' }}>
            <div style={{ position: 'absolute', top: -10, left: -10, width: 20, height: 20, background: '#f8f8f8', borderRadius: '50%', borderRight: '1px solid #eaeae8' }} />
            <div style={{ position: 'absolute', top: -10, right: -10, width: 20, height: 20, background: '#f8f8f8', borderRadius: '50%', borderLeft: '1px solid #eaeae8' }} />
            <div style={{ display: 'flex', padding: 24 }}>
              <div style={{ flex: 1, borderRight: '1px solid #eaeae8' }}>
                <div style={{ font: '600 11px Manrope,sans-serif', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Puesto</div>
                <div style={{ font: '800 18px Manrope,sans-serif' }}>{ticket.puesto}</div>
              </div>
              <div style={{ flex: 1, paddingLeft: 16, borderRight: '1px solid #eaeae8' }}>
                <div style={{ font: '600 11px Manrope,sans-serif', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Salida</div>
                <div style={{ font: '800 18px Manrope,sans-serif' }}>{hora(ticket.hora)}</div>
              </div>
              <div style={{ flex: 1.2, paddingLeft: 16 }}>
                <div style={{ font: '600 11px Manrope,sans-serif', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Pendiente</div>
                <div style={{ font: '800 18px Manrope,sans-serif', color: '#c98a1e' }}>{money(Number(ticket.precio) - Number(ticket.abono_sugerido))}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ margin: '0 24px 24px', background: '#111', borderRadius: 20, padding: '20px 24px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            <div>
              <div style={{ font: '700 10px Manrope,sans-serif', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{faltaMs > 0 ? 'SALE EN' : 'HORA DE SALIDA'}</div>
              <div style={{ font: '800 24px Manrope,sans-serif' }}>{faltaMs > 0 ? cuenta(faltaMs) : 'Ya es la hora'}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ font: '700 10px Manrope,sans-serif', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Punto de encuentro</div>
            <div style={{ font: '800 15px Manrope,sans-serif', color: '#74c0e3' }}>{(PUNTOS[ticket.origen] || PUNTOS.Buenaventura).nombre}</div>
          </div>
        </div>

        <div style={{ margin: '0 24px 24px', borderRadius: 24, border: '1px solid #eaeae8', overflow: 'hidden' }}>
          <div style={{ padding: 20, background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ font: '800 15px Manrope,sans-serif', marginBottom: 4 }}>{ticket.origen} · {(PUNTOS[ticket.origen] || PUNTOS.Buenaventura).nombre}</div>
              <div style={{ font: '500 12px Manrope,sans-serif', color: '#666' }}>Llega 10 minutos antes de la hora de salida.</div>
            </div>
            <a href={aMapa(ticket.origen)} target="_blank" rel="noreferrer" style={{ background: '#f4f4f3', color: '#111', font: '800 13px Manrope,sans-serif', padding: '12px 16px', borderRadius: 12, textDecoration: 'none', flex: 'none' }}>Cómo llegar</a>
          </div>
        </div>

        <div style={{ margin: '0 24px 24px', background: '#f8f8f8', borderRadius: 24, padding: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#eaeae8', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 16px Manrope,sans-serif', color: '#111', flex: 'none' }}>{iniciales}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 16px Manrope,sans-serif' }}>{nombreCond}</div>
            <div style={{ font: '500 13px Manrope,sans-serif', color: '#666' }}>{[ticket.modelo, ticket.placa].filter(Boolean).join(' · ') || '—'}</div>
          </div>
          {telCond && (
            <div style={{ display: 'flex', gap: 8 }}>
              <a href={`tel:+57${telCond}`} aria-label="Llamar al conductor" style={iconBtn}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              </a>
              <a href={`https://wa.me/57${telCond}`} target="_blank" rel="noreferrer" aria-label="WhatsApp del conductor" style={iconBtn}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
              </a>
            </div>
          )}
        </div>

        <div style={{ padding: '0 24px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            onClick={abrirMisTickets}
            style={{
              width: '100%',
              height: 52,
              borderRadius: 16,
              background: JADE,
              color: '#fff',
              font: '800 15px Manrope,sans-serif',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 6px 18px rgba(15,138,109,0.25)',
              cursor: 'pointer',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><rect x="7" y="7" width="3" height="3"/><rect x="14" y="7" width="3" height="3"/><rect x="7" y="14" width="3" height="3"/><rect x="14" y="14" width="3" height="3"/></svg>
            Ver mis tickets y recibos QR
          </button>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setVista('track')} style={{ flex: 1.5, height: 50, borderRadius: 14, background: '#f4f4f3', color: '#111', font: '800 15px Manrope,sans-serif', cursor: 'pointer' }}>Seguir el viaje</button>
            <button onClick={cancelar} disabled={busy} style={{ flex: 1, height: 50, borderRadius: 14, background: '#fff', border: '1px solid #FF7F7F', color: '#FF4D4D', font: '800 15px Manrope,sans-serif', cursor: 'pointer' }}>Cancelar</button>
          </div>
        </div>
        <div style={{ padding: '0 24px 32px', display: 'flex', justifyContent: 'center', gap: 24, font: '700 13px Manrope,sans-serif' }}>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Mi ticket Domix ${ticket.codigo}: ${ticket.origen} → ${ticket.destino}, ${diaCorto(ticket.hora)} ${hora(ticket.hora)}, puesto ${ticket.puesto}.`)}`} target="_blank" rel="noreferrer" style={{ color: JADE, textDecoration: 'none' }}>Compartir ticket</a>
          <button onClick={() => setVista('list')} style={{ color: '#666', background: 'none', border: 'none', font: 'inherit', cursor: 'pointer' }}>Volver al listado</button>
        </div>
        {error && <div style={{ margin: '0 24px 24px', background: '#FFEBEB', color: '#c0392b', padding: '14px 16px', borderRadius: 14, font: '600 13px/1.5 Manrope,sans-serif' }}>{error}</div>}
        {verificando && <VerificarTelefono telefono={form.telefono || client?.phone || ''} titulo="Confirma tu celular" subtitulo="Para asegurar tu puesto, escribe el código que te enviamos." onVerificado={alVerificar} onCerrar={() => setVerificando(false)} />}
      </div>
    );
  }

  /* ======================= 5. SEGUIMIENTO (estado real de la salida) ======================= */
  if (vista === 'track' && ticket) {
    const enRuta = ticket.estado_salida === 'en_ruta';
    const terminado = ticket.estado_salida === 'completada';
    const nombreCond = ticket.conductor || 'Conductor';
    const iniciales = nombreCond.split(' ').filter(Boolean).slice(0, 1).map((w) => w[0]).join('').toUpperCase() || 'C';
    const faltaMs = new Date(ticket.hora).getTime() - ahora;
    const pasoActual = enRuta ? 3 : ticket.estado_salida === 'lista_para_salir' ? 2 : 1;
    const A = PUNTOS[ticket.origen] || PUNTOS.Buenaventura;
    const B = PUNTOS[ticket.destino] || PUNTOS.Cali;

    if (terminado) {
      return (
        <div key="fin" className="sb" style={{ ...lienzo, background: '#fff', color: '#111', display: 'flex', flexDirection: 'column', animation: 'trFade .3s ease' }}>
          <div style={{ padding: '56px 24px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ width: 40, height: 40 }} />
            <div style={{ font: '800 16px Manrope,sans-serif' }}>Tu viaje</div>
            <button aria-label="Cerrar" onClick={() => setVista('list')} style={{ width: 40, height: 40, borderRadius: '50%', background: '#f4f4f3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Equis size={20} /></button>
          </div>
          <div style={{ flex: 1, padding: '0 24px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: JADE, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
            <div style={{ font: '800 28px Manrope,sans-serif', marginBottom: 8, letterSpacing: '-0.02em' }}>Llegaste a {ticket.destino}</div>
            <div style={{ font: '500 14px/1.4 Manrope,sans-serif', color: '#666', textAlign: 'center', marginBottom: 36 }}>Tu viaje terminó. ¡Gracias por viajar con Domix!</div>
            <div style={{ width: '100%', borderTop: '1px solid #eaeae8', borderBottom: '1px solid #eaeae8', padding: '24px 0', marginBottom: 36 }}>
              {[['Puesto', ticket.puesto], ['Reserva (abono)', money(ticket.abono_sugerido)], ['Pagado al conductor', money(Number(ticket.precio) - Number(ticket.abono_sugerido))]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ font: '600 14px Manrope,sans-serif', color: '#666' }}>{k}</div><div style={{ font: '800 14px Manrope,sans-serif' }}>{v}</div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 16, borderTop: '1px dashed #eaeae8' }}>
                <div style={{ font: '800 18px Manrope,sans-serif' }}>Total</div><div style={{ font: '800 18px Manrope,sans-serif' }}>{money(ticket.precio)}</div>
              </div>
            </div>
            <button onClick={() => { setOrigen(ticket.destino); setVista('list'); }} style={{ width: '100%', height: 56, borderRadius: 16, background: '#111', color: '#fff', font: '800 16px Manrope,sans-serif', marginBottom: 16 }}>Reservar el regreso</button>
            <button onClick={() => router.push('/')} style={{ font: '700 14px Manrope,sans-serif', color: '#666' }}>Volver al inicio</button>
          </div>
        </div>
      );
    }

    return (
      <div key="track" style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#fff', color: '#111', fontFamily: 'Manrope, sans-serif', animation: 'trFade .3s ease' }}>
        <div style={{ position: 'absolute', inset: 0, bottom: enRuta ? 200 : 380, zIndex: 1, background: '#f0f0f0' }}>
          <MapView
            height="100%" interactive={false} style={{ borderRadius: 0, border: 'none', height: '100%' }}
            center={enRuta ? { lat: (A.lat + B.lat) / 2, lon: (A.lon + B.lon) / 2 } : { lat: A.lat, lon: A.lon }}
            pickup={{ lat: A.lat, lon: A.lon }} dropoff={enRuta ? { lat: B.lat, lon: B.lon } : null}
            route={enRuta ? [{ lat: A.lat, lon: A.lon }, { lat: B.lat, lon: B.lon }] : []}
          />
        </div>

        <div style={{ position: 'absolute', top: 56, left: 16, right: 16, zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <button aria-label="Volver al ticket" onClick={() => setVista('confirmed')} style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', flex: 'none' }}><Flecha /></button>
          <div style={{ background: '#fff', borderRadius: 99, padding: '12px 16px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: JADE }} />
            <div style={{ font: '800 13px Manrope,sans-serif' }}>
              {enRuta ? `En ruta a ${ticket.destino}` : `${nombreCond.split(' ')[0]} llega al punto de encuentro`}
            </div>
            {!enRuta && <div style={{ font: '800 13px Manrope,sans-serif', color: JADE, marginLeft: 4 }}>{faltaMs > 0 ? cuenta(faltaMs) : 'ya'}</div>}
          </div>
        </div>

        <div className="sb" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight: '65dvh', overflowY: 'auto', zIndex: 10, background: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: '28px 24px 32px', boxShadow: '0 -4px 32px rgba(0,0,0,0.1)' }}>
          {!enRuta && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginBottom: 26, position: 'relative' }}>
              <div style={{ position: 'absolute', left: 7, top: 10, bottom: 20, width: 2, background: '#e0e0e0' }} />
              {[
                ['Reserva confirmada', `${hora(ticket.hora)} · puesto ${ticket.puesto}`, 1],
                ['Juntando pasajeros', ticket.estado_salida === 'lista_para_salir' ? 'Ya hay cupo mínimo para salir' : 'Esperando que se llenen los puestos', 2],
                ['En ruta', `~3 h hasta ${ticket.destino}`, 3],
              ].map(([t, d, n]) => {
                const hecho = n < pasoActual || n === 1; const activo = n === pasoActual && n !== 1;
                return (
                  <div key={t} style={{ display: 'flex', gap: 16, position: 'relative', zIndex: 1, opacity: n > pasoActual ? 0.5 : 1 }}>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', background: hecho ? JADE : activo ? '#fff' : '#e0e0e0', border: activo ? `4px solid ${JADE}` : 'none', marginTop: 2, flex: 'none' }} />
                    <div>
                      <div style={{ font: '800 15px Manrope,sans-serif' }}>{t}</div>
                      <div style={{ font: '500 13px Manrope,sans-serif', color: '#888' }}>{d}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {enRuta && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f4f4f3', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 18px Manrope,sans-serif', flex: 'none' }}>{iniciales}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: '800 18px Manrope,sans-serif' }}>{nombreCond}</div>
                <div style={{ font: '500 13px Manrope,sans-serif', color: '#666' }}>{ticket.placa} · Puesto {ticket.puesto}</div>
              </div>
              <div style={{ background: '#e7f3ef', color: JADE, font: '800 11px Manrope,sans-serif', padding: '6px 12px', borderRadius: 8 }}>EN RUTA</div>
            </div>
          )}

          <div style={{ background: '#FFF4E0', color: '#c98a1e', padding: 16, borderRadius: 12, font: '800 13px Manrope,sans-serif', marginBottom: 20 }}>
            {money(Number(ticket.precio) - Number(ticket.abono_sugerido))} <span style={{ font: '600 12px Manrope,sans-serif', color: '#888' }}>Es lo que le pagas al conductor al subir.</span>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <a href="https://wa.me/573157924906" target="_blank" rel="noreferrer" style={{ flex: 1, height: 56, borderRadius: 16, background: '#FFF4E0', color: '#c98a1e', font: '800 15px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg> Seguridad
            </a>
            <button onClick={() => setVista('confirmed')} style={{ flex: 1.3, height: 56, borderRadius: 16, background: '#111', color: '#fff', font: '800 16px Manrope,sans-serif' }}>Ver mi ticket</button>
          </div>
        </div>
      </div>
    );
  }

  /* ======================= MIS TICKETS / ENCOMIENDAS ======================= */
  return (
    <div key={vista} className="sb" style={{ ...lienzo, paddingBottom: 40 }}>
      <TopBack title={vista === 'mis' ? 'Mis tickets' : 'Encomienda Cali → Buenaventura'} onBack={() => { setError(''); setEncListo(null); setVista('list'); }} />

      {vista === 'mis' && (
        <div style={{ padding: '0 16px' }}>
          {tickets === null && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>}
          {tickets && tickets.length === 0 && (
            <EmptyState icon="confirmation_number" title="Aún no tienes tickets" body="Cuando reserves un puesto, tu ticket aparece aquí." action={<Button full={false} onClick={() => setVista('list')}>Ver salidas</Button>} />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {(tickets || []).map((t) => (
              <button key={t.codigo} onClick={() => { setTicket(t); setForm((f) => ({ ...f, telefono: f.telefono || client?.phone || '' })); setVista('confirmed'); }} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: 15, borderRadius: 18, background: 'var(--sf)', textAlign: 'left', width: '100%' }}>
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

      {vista === 'encomienda' && !encListo && (() => {
        const aCali = enc.tipo_ruta === 'enviar_a_cali';
        const origenC = aCali ? 'Buenaventura' : 'Cali';
        const destinoC = aCali ? 'Cali' : 'Buenaventura';
        const cotEnc = cotizarEncomiendaCali({
          largoCm: enc.largo_cm,
          altoCm: enc.alto_cm,
          anchoCm: enc.ancho_cm,
          pesoKg: enc.peso_kg,
          valorDeclarado: enc.declarado_valor,
          reglas: tarifas,
        });
        return (
        <form onSubmit={enviarEncomienda} style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', padding: 4, borderRadius: 16, background: 'var(--sf)' }}>
            {[['enviar_a_cali', 'Buenaventura → Cali'], ['traer_de_cali', 'Cali → Buenaventura']].map(([v, t]) => (
              <button key={v} type="button" onClick={() => setEnc((f) => ({ ...f, tipo_ruta: v }))} style={{ flex: 1, height: 42, borderRadius: 12, font: '800 13px Manrope,sans-serif', background: enc.tipo_ruta === v ? 'var(--inv)' : 'transparent', color: enc.tipo_ruta === v ? 'var(--invtx)' : 'var(--mu)' }}>{t}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, background: 'var(--sf)' }}>
            <span style={{ width: 44, height: 44, borderRadius: 13, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="local_shipping" size={22} fill /></span>
            <span style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--mu)' }}>
              Recogemos en <b style={{ color: 'var(--tx)' }}>{origenC}</b> y entregamos en tu dirección exacta en <b style={{ color: 'var(--tx)' }}>{destinoC}</b>. Tarifa mínima <b style={{ color: 'var(--tx)' }}>{money(cotEnc.baseMinima)}</b> según medidas y peso.
            </span>
          </div>

          <Field required label="¿Qué artículo vas a enviar?" icon="inventory_2" rows={3} value={enc.descripcion_paquete} onChange={setE('descripcion_paquete')} placeholder="Ej: caja con ropa / documento / repuesto / equipo electrónico" />
          <div style={{ font: '800 14px Manrope,sans-serif' }}>Medidas y peso del paquete</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Field required label="Largo (cm)" type="number" min="0.5" step="0.5" value={enc.largo_cm} onChange={setE('largo_cm')} />
            <Field required label="Alto (cm)" type="number" min="0.5" step="0.5" value={enc.alto_cm} onChange={setE('alto_cm')} />
            <Field required label="Ancho (cm)" type="number" min="0.5" step="0.5" value={enc.ancho_cm} onChange={setE('ancho_cm')} />
            <Field required label="Peso (kg)" type="number" min="0.1" step="0.1" value={enc.peso_kg} onChange={setE('peso_kg')} />
          </div>
          <div style={{ font: '500 11.5px Manrope,sans-serif', color: 'var(--mu)' }}>
            Para sobres livianos usa mínimo <b>0.5 cm</b> por lado y <b>0.1 kg</b> de peso (nunca 0).
          </div>
          <Field label="Valor declarado del producto (opcional, $)" icon="payments" type="number" min="0" step="10000" value={enc.declarado_valor} onChange={setE('declarado_valor')} placeholder="Ej: 300000" />

          <div style={{ font: '800 14px Manrope,sans-serif', marginTop: 6 }}>Recogida en {origenC}</div>
          <AddressField required label="Dirección exacta donde recogemos" icon="trip_origin" ciudad={aCali ? 'Buenaventura' : 'Cali'} placeholder={aCali ? 'Barrio, calle y número' : 'Ej: Calle 5 # 38-70, San Fernando'} value={enc.direccion_recogida} onChange={({ address }) => setEnc((f) => ({ ...f, direccion_recogida: address }))} />
          <Field label="Referencias (local, portería, piso, quién entrega)" icon="info" value={enc.referencia_recogida} onChange={setE('referencia_recogida')} placeholder="Ej: local 12, pregunta por Marta" />
          <Field required label={`Nombre de quien entrega en ${origenC}`} icon="person" value={enc.remitente_nombre} onChange={setE('remitente_nombre')} />
          <CampoTelefono label="Celular de quien entrega" value={enc.remitente_telefono} onChange={(v) => setEnc((f) => ({ ...f, remitente_telefono: v }))} />
          <Field label="Tu correo (opcional)" icon="mail" type="email" value={enc.remitente_email} onChange={setE('remitente_email')} />

          <div style={{ font: '800 14px Manrope,sans-serif', marginTop: 6 }}>Entrega en {destinoC}</div>
          <AddressField required label="Dirección exacta de entrega" icon="location_on" ciudad={aCali ? 'Cali' : 'Buenaventura'} placeholder={aCali ? 'Ej: Carrera 100 # 5-30, Ciudad Jardín' : 'Barrio, calle y número'} value={enc.direccion_entrega} onChange={({ address }) => setEnc((f) => ({ ...f, direccion_entrega: address }))} />
          <Field label="Referencias (color de la casa, punto cercano)" icon="info" value={enc.referencia_entrega} onChange={setE('referencia_entrega')} placeholder="Ej: casa azul frente a la tienda" />
          <Field required label="Quién recibe" icon="person_pin" value={enc.destinatario_nombre} onChange={setE('destinatario_nombre')} />
          <CampoTelefono label="Celular de quien recibe" value={enc.destinatario_telefono} onChange={(v) => setEnc((f) => ({ ...f, destinatario_telefono: v }))} />

          <Tarjeta style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', font: '800 16px Manrope,sans-serif' }}>
              <span>Tarifa total de envío</span>
              <span style={{ color: JADE }}>{money(cotEnc.total)}</span>
            </div>
            <div style={{ font: '500 11.5px Manrope,sans-serif', color: 'var(--mu)' }}>
              Base mínima {money(cotEnc.baseMinima)} + volumen/peso {money(cotEnc.volumenSobrePeso)}{cotEnc.seguroDeclarado > 0 ? ` + seguro valor declarado ${money(cotEnc.seguroDeclarado)}` : ''}.
            </div>
          </Tarjeta>
          <AvisoError />
          <Button type="submit" variant="green" icon="send" disabled={busy}>{busy ? 'Enviando…' : `Solicitar encomienda · ${money(cotEnc.total)}`}</Button>
        </form>
        );
      })()}

      {vista === 'encomienda' && encListo && (
        <div style={{ padding: '0 16px', textAlign: 'center' }}>
          <span style={{ width: 58, height: 58, borderRadius: '50%', background: JADE, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={32} color="#fff" /></span>
          <div style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em', margin: '12px 0 4px' }}>Encomienda solicitada</div>
          <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: 'var(--mu)' }}>Domix te contactará por WhatsApp para coordinar la recogida en Cali y la entrega en Buenaventura.</div>
          <Tarjeta style={{ margin: '18px 0' }}>
            <div style={{ font: '700 10.5px Manrope,sans-serif', color: 'var(--mu)', letterSpacing: '.12em' }}>CÓDIGO DE ENTREGA</div>
            <div style={{ font: "800 34px 'IBM Plex Mono',monospace", letterSpacing: '.2em', marginTop: 6 }}>{String(encListo.codigo_entrega).toUpperCase()}</div>
            <div style={{ font: '500 12px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 8 }}>Quien reciba debe dárselo al conductor. Tarifa: {money(encListo.tarifa)}.</div>
          </Tarjeta>
          <Button onClick={() => { setEncListo(null); setVista('list'); }}>Listo</Button>
        </div>
      )}
    </div>
  );
}
