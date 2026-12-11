'use client';

import { useEffect, useState, useCallback } from 'react';
import TopBar from '../../components/TopBar';
import GuiaSeccion from '../../components/GuiaSeccion';
import { Icon, Card, Overline, Button, Chip, Field, Spinner, EmptyState } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';
import { cotizarEncomiendaCali, DEFAULT_TARIFA_ENCOMIENDA_CALI } from '../../lib/pricing';

const money = (n) => `$${Math.round(n || 0).toLocaleString('es-CO')}`;

const toLocalInput = (d = new Date(Date.now() + 3600000)) => {
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fmtHoraCorta = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '--:--');

const calcularFinanzasSalida = (s, reservas) => {
  const resSalida = reservas.filter((r) => r.salida_id === s.id && r.estado !== 'cancelada');
  const pax = resSalida.length || Number(s.puestos_ocupados || 0);
  const precio = Number(s.precio_por_puesto || 70000);
  const comisionUnit = Number(s.comision_playero || Math.round(precio * 0.10));
  const bruto = pax * precio;
  const comisionDomix = pax * comisionUnit;
  const correspondeConductor = Math.max(0, bruto - comisionDomix);
  const abono30 = resSalida.length > 0
    ? resSalida.reduce((acc, r) => acc + Number(r.abono_pagado ?? Math.round(precio * 0.30)), 0)
    : pax * Math.round(precio * 0.30);
  const directoAbordar70 = resSalida.length > 0
    ? resSalida.reduce((acc, r) => acc + Number(r.saldo_pendiente ?? Math.round(precio * 0.70)), 0)
    : pax * Math.round(precio * 0.70);
  const retencion48hConductor = Math.max(0, abono30 - comisionDomix);
  return {
    pax,
    precio,
    comisionUnit,
    bruto,
    comisionDomix,
    correspondeConductor,
    abono30,
    directoAbordar70,
    retencion48hConductor,
  };
};

export default function CaliAdminPage() {
  const [tab, setTab] = useState('salidas'); // 'salidas' | 'encomiendas' | 'playeros'
  const [salidas, setSalidas] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [encomiendas, setEncomiendas] = useState([]);
  const [conductores, setConductores] = useState([]);
  const [tarifasEnc, setTarifasEnc] = useState(DEFAULT_TARIFA_ENCOMIENDA_CALI);
  const [simEnc, setSimEnc] = useState({ largoCm: 30, altoCm: 20, anchoCm: 20, pesoKg: 3, valorDeclarado: 0 });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  // Modales
  const [modalSalida, setModalSalida] = useState(false);
  const [modalReserva, setModalReserva] = useState(null); // salida obj
  const [modalTraslado, setModalTraslado] = useState(null); // reserva obj
  const [modalPlayero, setModalPlayero] = useState(null); // salida obj

  // Formularios
  const [nuevaSalida, setNuevaSalida] = useState({
    placa: '',
    origen: 'Buenaventura',
    destino: 'Cali',
    hora_programada: toLocalInput(),
    ventana_min: '60',
    puestos_totales: 4,
    minimo_pasajeros: 3,
    conductor_id: '',
    precio_por_puesto: 70000,
    comision_playero: 7000,
    playero_nombre: '',
  });

  const [nuevaReserva, setNuevaReserva] = useState({
    pasajero_nombre: '',
    pasajero_telefono: '',
    pasajero_email: '',
    puesto_numero: 1,
    abono_pagado: 21000,
    saldo_pendiente: 49000,
    metodo_pago: 'efectivo',
  });

  const [destinoTrasladoId, setDestinoTrasladoId] = useState('');
  const [nombrePlayeroLiq, setNombrePlayeroLiq] = useState('');

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      const [resSalidas, resReservas, resEncomiendas, resChoferes] = await Promise.all([
        supabase.from('cali_salidas').select('*').order('created_at', { ascending: false }),
        supabase.from('cali_reservas').select('*').order('created_at', { ascending: false }),
        supabase.from('cali_encomiendas').select('*').order('created_at', { ascending: false }),
        supabase.rpc('cali_conductores_elegibles'),
      ]);
      const t = await supabase.rpc('cali_tarifas_encomienda');
      if (t.data && typeof t.data === 'object' && !Array.isArray(t.data)) {
        setTarifasEnc({ ...DEFAULT_TARIFA_ENCOMIENDA_CALI, ...t.data });
      }

      if (Array.isArray(resSalidas.data)) setSalidas(resSalidas.data);
      if (Array.isArray(resReservas.data)) setReservas(resReservas.data);
      if (Array.isArray(resEncomiendas.data)) setEncomiendas(resEncomiendas.data);
      if (Array.isArray(resChoferes.data)) setConductores(resChoferes.data);
    } catch (e) {
      console.error('Error cargando datos de Cali:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirModalRegreso = (s) => {
    const nuevoOrigen = s.destino === 'Cali' ? 'Cali' : 'Buenaventura';
    const nuevoDestino = nuevoOrigen === 'Cali' ? 'Buenaventura' : 'Cali';
    setNuevaSalida({
      placa: s.placa || '',
      origen: nuevoOrigen,
      destino: nuevoDestino,
      hora_programada: toLocalInput(new Date(Date.now() + 2 * 3600000)),
      ventana_min: '60',
      puestos_totales: s.puestos_totales || 4,
      minimo_pasajeros: s.minimo_pasajeros || 3,
      conductor_id: s.conductor_id || '',
      precio_por_puesto: s.precio_por_puesto || 70000,
      comision_playero: s.comision_playero || 7000,
      playero_nombre: s.playero_nombre || '',
    });
    setModalSalida(true);
  };

  const abrirModalReserva = (s) => {
    const precio = Number(s.precio_por_puesto || 70000);
    const abono = Math.round((precio * 0.30) / 100) * 100;
    setNuevaReserva({
      pasajero_nombre: '',
      pasajero_telefono: '',
      pasajero_email: '',
      puesto_numero: (s.puestos_ocupados || 0) + 1,
      abono_pagado: abono,
      saldo_pendiente: Math.max(0, precio - abono),
      metodo_pago: 'efectivo',
    });
    setModalReserva(s);
  };

  const handleCrearSalida = async (e) => {
    e.preventDefault();
    try {
      const inicioDate = nuevaSalida.hora_programada ? new Date(nuevaSalida.hora_programada) : new Date(Date.now() + 3600000);
      const ventanaMin = Number(nuevaSalida.ventana_min || 0);
      const finIso = ventanaMin > 0 ? new Date(inicioDate.getTime() + ventanaMin * 60000).toISOString() : null;
      const { error } = await supabase.from('cali_salidas').insert([
        {
          conductor_id: nuevaSalida.conductor_id || null,
          placa: nuevaSalida.placa.trim().toUpperCase(),
          origen: nuevaSalida.origen,
          destino: nuevaSalida.destino,
          hora_programada: inicioDate.toISOString(),
          hora_fin_ventana: finIso,
          puestos_totales: Number(nuevaSalida.puestos_totales),
          puestos_ocupados: 0,
          minimo_pasajeros: Number(nuevaSalida.minimo_pasajeros),
          precio_por_puesto: Number(nuevaSalida.precio_por_puesto),
          playero_nombre: nuevaSalida.playero_nombre || null,
          comision_playero: Number(nuevaSalida.comision_playero),
          estado: 'en_turno',
        },
      ]);
      if (error) throw error;
      setModalSalida(false);
      setMsg({ tipo: 'ok', texto: `Salida ${nuevaSalida.origen} ➔ ${nuevaSalida.destino} programada con éxito.` });
      cargarDatos();
    } catch (err) {
      setMsg({ tipo: 'err', texto: err.message });
    }
  };

  const handleCrearReserva = async (e) => {
    e.preventDefault();
    if (!modalReserva) return;
    try {
      const puesto = (modalReserva.puestos_ocupados || 0) + 1;
      const { error } = await supabase.from('cali_reservas').insert([
        {
          salida_id: modalReserva.id,
          pasajero_nombre: nuevaReserva.pasajero_nombre.trim(),
          pasajero_telefono: nuevaReserva.pasajero_telefono.trim(),
          pasajero_email: nuevaReserva.pasajero_email.trim() || null,
          puesto_numero: puesto,
          abono_pagado: Number(nuevaReserva.abono_pagado),
          saldo_pendiente: Number(nuevaReserva.saldo_pendiente),
          metodo_pago: nuevaReserva.metodo_pago,
          estado: 'confirmada',
        },
      ]);
      if (error) throw error;

      // Incrementar cupo en la salida
      const nuevosOcupados = (modalReserva.puestos_ocupados || 0) + 1;
      const estadoNuevo = nuevosOcupados >= modalReserva.minimo_pasajeros ? 'lista_para_salir' : 'en_turno';
      await supabase.from('cali_salidas').update({
        puestos_ocupados: nuevosOcupados,
        estado: estadoNuevo,
      }).eq('id', modalReserva.id);

      setModalReserva(null);
      setMsg({ tipo: 'ok', texto: `Pasajero registrado en puesto #${puesto}. Puestos ocupados: ${nuevosOcupados}` });
      cargarDatos();
    } catch (err) {
      setMsg({ tipo: 'err', texto: err.message });
    }
  };

  const handleEjecutarTraslado = async () => {
    if (!modalTraslado || !destinoTrasladoId) return;
    try {
      const { data, error } = await supabase.rpc('trasladar_pasajero_cali', {
        p_reserva_id: Number(modalTraslado.id),
        p_nueva_salida_id: Number(destinoTrasladoId),
      });
      if (error) throw error;
      setModalTraslado(null);
      setDestinoTrasladoId('');
      setMsg({ tipo: 'ok', texto: `Pasajero ${modalTraslado.pasajero_nombre} trasladado con urgencia al vehículo ${data?.nueva_placa || 'destino'}.` });
      cargarDatos();
    } catch (err) {
      setMsg({ tipo: 'err', texto: err.message });
    }
  };

  const handleLiquidarPlayero = async () => {
    if (!modalPlayero) return;
    try {
      const { data, error } = await supabase.rpc('liquidar_playero', {
        p_salida_id: Number(modalPlayero.id),
        p_playero_nombre: nombrePlayeroLiq || modalPlayero.playero_nombre || 'Playero de Turno',
        p_monto: Number(modalPlayero.comision_playero) || 7000,
      });
      if (error) throw error;
      setModalPlayero(null);
      setNombrePlayeroLiq('');
      setMsg({ tipo: 'ok', texto: `Comisión de ${money(data?.comision_liquidada)} liquidada exitosamente al despachador ${data?.playero || ''}.` });
      cargarDatos();
    } catch (err) {
      setMsg({ tipo: 'err', texto: err.message });
    }
  };

  const handleLiquidarConductor = async (s) => {
    try {
      const nuevoEstado = !s.liquidacion_conductor_pagada;
      const { error } = await supabase.rpc('liquidar_conductor_cali', {
        p_salida_id: Number(s.id),
        p_pagada: nuevoEstado,
        p_nota: nuevoEstado ? 'Dispersado 48h desde panel admin' : null,
      });
      if (error) throw error;
      setMsg({
        tipo: 'ok',
        texto: nuevoEstado
          ? `Saldo al conductor (${s.placa}) marcado como dispersado.`
          : `Saldo al conductor (${s.placa}) devuelto a pendiente 48h.`,
      });
      cargarDatos();
    } catch (err) {
      setMsg({ tipo: 'err', texto: err.message });
    }
  };

  // Stats y totales financieros consolidados
  const vansListas = salidas.filter((s) => s.puestos_ocupados >= s.minimo_pasajeros && s.estado !== 'completada');
  const totalPasajeros = reservas.filter((r) => r.estado !== 'cancelada').length;
  const resumenFinanciero = salidas.reduce((acc, s) => {
    const f = calcularFinanzasSalida(s, reservas);
    return {
      bruto: acc.bruto + f.bruto,
      domix: acc.domix + f.comisionDomix,
      conductorTotal: acc.conductorTotal + f.correspondeConductor,
      directo70: acc.directo70 + f.directoAbordar70,
      retencion48h: acc.retencion48h + f.retencion48hConductor,
    };
  }, { bruto: 0, domix: 0, conductorTotal: 0, directo70: 0, retencion48h: 0 });
  const conductorPorPagar48h = salidas
    .filter((s) => !s.liquidacion_conductor_pagada)
    .reduce((sum, s) => sum + calcularFinanzasSalida(s, reservas).retencion48hConductor, 0);

  return (
    <>
      <TopBar title="Viajes a Cali (Buenaventura ⇄ Cali)" />

      <div className="dx-content sb" style={{ animation: 'trFade .3s ease' }}>
        <GuiaSeccion
          id="cali"
          tono="navy"
          titulo="Viajes a Cali: Vans Placa Blanca & Encomiendas"
          frase="Control de turnos, cupos por camioneta, traslado de pasajeros por urgencia y liquidación de despacho."
          puntos={[
            { i: 'directions_bus', t: 'Vans en Turno', s: 'Salidas organizadas por cupo' },
            { i: 'local_shipping', t: 'Encomiendas', s: 'Envíos en camionetas platón' },
            { i: 'payments', t: 'Liquidación', s: 'Pago de comisiones de despacho' },
          ]}
        />

        {msg && (
          <div style={{
            margin: '16px 0', padding: '12px 16px', borderRadius: 12,
            background: msg.tipo === 'ok' ? 'rgba(95,191,69,0.15)' : 'rgba(239,68,68,0.15)',
            border: `1px solid ${msg.tipo === 'ok' ? 'var(--secondary)' : 'var(--error)'}`,
            color: msg.tipo === 'ok' ? '#2e7d32' : '#c62828',
            fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <span>{msg.texto}</span>
            <button onClick={() => setMsg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 800 }}>✕</button>
          </div>
        )}

        {/* Tarjetas de Métricas Clave */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, margin: '20px 0' }}>
          <Card elevation={2} style={{ padding: '16px 20px' }}>
            <Overline>Camionetas en Turno</Overline>
            <div style={{ font: '800 28px Manrope,sans-serif', marginTop: 4 }}>{salidas.filter((s) => s.estado === 'en_turno').length}</div>
            <div style={{ fontSize: 11.5, color: 'var(--mu)', marginTop: 2 }}>Placa Blanca en terminal o punto</div>
          </Card>

          <Card elevation={2} style={{ padding: '16px 20px', borderLeft: '4px solid #5FBF45' }}>
            <Overline>Listas para Salir (≥ 3 pax)</Overline>
            <div style={{ font: '800 28px Manrope,sans-serif', color: '#2e7d32', marginTop: 4 }}>{vansListas.length}</div>
            <div style={{ fontSize: 11.5, color: 'var(--mu)', marginTop: 2 }}>Cumplen cupo mínimo de salida</div>
          </Card>

          <Card elevation={2} style={{ padding: '16px 20px' }}>
            <Overline>Pasajeros Registrados</Overline>
            <div style={{ font: '800 28px Manrope,sans-serif', marginTop: 4 }}>{totalPasajeros}</div>
            <div style={{ fontSize: 11.5, color: 'var(--mu)', marginTop: 2 }}>Abono 30% / Saldo al abordar</div>
          </Card>

          <Card elevation={2} style={{ padding: '16px 20px', borderLeft: '4px solid #F59E0B' }}>
            <Overline>Domix 10% vs Conductor 90%</Overline>
            <div style={{ font: '800 24px Manrope,sans-serif', color: '#b45309', marginTop: 4 }}>{money(resumenFinanciero.domix)}</div>
            <div style={{ fontSize: 11.5, color: 'var(--mu)', marginTop: 2 }}>
              Corresponde a conductores: <strong>{money(resumenFinanciero.conductorTotal)}</strong>
            </div>
          </Card>
        </div>

        {/* Barra de Tabs y Acciones */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--bd)', paddingBottom: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={() => setTab('salidas')}
              style={{
                padding: '8px 18px', borderRadius: 10, fontWeight: 700, fontSize: 13.5, cursor: 'pointer',
                background: tab === 'salidas' ? 'var(--inv)' : 'var(--sf)',
                color: tab === 'salidas' ? 'var(--invtx)' : 'var(--tx)',
                border: 'none', display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <Icon name="directions_bus" size={18} />
              Vans & Turnos de Salida ({salidas.length})
            </button>

            <button
              onClick={() => setTab('encomiendas')}
              style={{
                padding: '8px 18px', borderRadius: 10, fontWeight: 700, fontSize: 13.5, cursor: 'pointer',
                background: tab === 'encomiendas' ? 'var(--inv)' : 'var(--sf)',
                color: tab === 'encomiendas' ? 'var(--invtx)' : 'var(--tx)',
                border: 'none', display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <Icon name="local_shipping" size={18} />
              Encomiendas Cali ⇄ B/tura ({encomiendas.length})
            </button>

            <button
              onClick={() => setTab('playeros')}
              style={{
                padding: '8px 18px', borderRadius: 10, fontWeight: 700, fontSize: 13.5, cursor: 'pointer',
                background: tab === 'playeros' ? 'var(--inv)' : 'var(--sf)',
                color: tab === 'playeros' ? 'var(--invtx)' : 'var(--tx)',
                border: 'none', display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <Icon name="payments" size={18} />
              Liquidación de Despacho ({salidas.length})
            </button>
          </div>

          <Button icon="add" onClick={() => setModalSalida(true)}>
            Programar Van en Turno
          </Button>
        </div>

        {/* TAB 1: SALIDAS Y TURNOS */}
        {tab === 'salidas' && (
          <div>
            {loading ? (
              <div style={{ padding: 60, textAlign: 'center' }}><Spinner /></div>
            ) : salidas.length === 0 ? (
              <EmptyState
                icon="directions_bus"
                title="No hay salidas programadas"
                body="Programa la primera van placa blanca para la ruta Buenaventura ⇄ Cali."
                action={<Button icon="add" onClick={() => setModalSalida(true)}>Crear Turno</Button>}
              />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
                {salidas.map((s) => {
                  const tieneMinimo = s.puestos_ocupados >= s.minimo_pasajeros;
                  const resSalida = reservas.filter((r) => r.salida_id === s.id);

                  return (
                    <Card key={s.id} elevation={2} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{
                            background: '#FFFFFF', color: '#000000', border: '2px solid #000000',
                            borderRadius: 6, padding: '2px 8px', font: "800 14px 'IBM Plex Mono',monospace",
                            letterSpacing: '1px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                          }}>
                            {s.placa}
                          </span>
                          <span style={{ font: '800 14px Manrope,sans-serif' }}>
                            {s.origen} ➔ {s.destino}
                          </span>
                        </div>
                        <Chip bg={tieneMinimo ? 'rgba(95,191,69,0.2)' : 'rgba(245,158,11,0.2)'} color={tieneMinimo ? '#2e7d32' : '#b45309'}>
                          {tieneMinimo ? 'LISTA PARA SALIR' : `FALTAN ${s.minimo_pasajeros - s.puestos_ocupados} PAX`}
                        </Chip>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 12, color: 'var(--mu)' }}>
                        <span>
                          🕒 {new Date(s.hora_programada).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · <strong>{fmtHoraCorta(s.hora_programada)}</strong>
                          {s.hora_fin_ventana ? ` – ${fmtHoraCorta(s.hora_fin_ventana)}` : ''}
                        </span>
                        <span>
                          {conductores.find((c) => c.id === s.conductor_id)?.nombre || 'Sin conductor'} · {money(s.precio_por_puesto || 70000)}/pax
                        </span>
                      </div>

                      {/* Progreso de Puestos */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                          <span>Ocupación de la Van</span>
                          <span>{s.puestos_ocupados} de {s.puestos_totales} puestos (Mínimo: {s.minimo_pasajeros})</span>
                        </div>
                        <div style={{ height: 10, borderRadius: 5, background: 'var(--sf)', overflow: 'hidden', display: 'flex' }}>
                          <div style={{
                            width: `${(s.puestos_ocupados / s.puestos_totales) * 100}%`,
                            background: tieneMinimo ? '#5FBF45' : '#F59E0B',
                            borderRadius: 5,
                            transition: 'width 0.3s ease',
                          }} />
                        </div>
                      </div>

                      {/* Pasajeros de la Van */}
                      <div style={{ background: 'var(--sf)', borderRadius: 12, padding: 12 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--mu)', letterSpacing: '.06em', marginBottom: 8 }}>
                          PASAJEROS CONFIRMADOS ({resSalida.length})
                        </div>
                        {resSalida.length === 0 ? (
                          <div style={{ fontSize: 12, color: 'var(--mu)', fontStyle: 'italic' }}>Ningún pasajero registrado aún.</div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {resSalida.map((r) => (
                              <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, padding: '4px 0', borderBottom: '1px solid var(--bd)' }}>
                                <div>
                                  <span style={{ fontWeight: 700 }}>#{r.puesto_numero} {r.pasajero_nombre}</span>
                                  <span style={{ color: 'var(--mu)', marginLeft: 6 }}>({r.pasajero_telefono})</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    title="Trasladar por urgencia a otra van"
                                    onClick={() => setModalTraslado(r)}
                                    style={{
                                      fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                                      background: 'rgba(59,130,246,0.15)', color: '#1d4ed8', border: 'none', cursor: 'pointer',
                                    }}
                                  >
                                    Trasladar ➔
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Botones de acción */}
                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                        <Button
                          full
                          variant="outline"
                          icon="person_add"
                          onClick={() => abrirModalReserva(s)}
                          disabled={s.puestos_ocupados >= s.puestos_totales}
                          style={{ height: 38, fontSize: 12, flex: 1, minWidth: 110 }}
                        >
                          + Pasajero
                        </Button>

                        <Button
                          variant="outline"
                          icon="sync_alt"
                          onClick={() => abrirModalRegreso(s)}
                          style={{ height: 38, fontSize: 12, flex: 1, minWidth: 130 }}
                        >
                          Programar regreso
                        </Button>

                        {!s.comision_playero_pagada ? (
                          <Button
                            full
                            icon="payments"
                            onClick={() => { setModalPlayero(s); setNombrePlayeroLiq(s.playero_nombre || ''); }}
                            style={{ height: 38, fontSize: 12, background: '#F59E0B', flex: 1, minWidth: 140 }}
                          >
                            Liquidar Despacho
                          </Button>
                        ) : (
                          <div style={{ padding: '0 12px', height: 38, borderRadius: 10, background: 'rgba(95,191,69,0.15)', color: '#2e7d32', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 11.5 }}>
                            <Icon name="check_circle" size={16} /> Despacho Liquidado
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ENCOMIENDAS INTERMUNICIPALES */}
        {tab === 'encomiendas' && (
          <div>
            <Card elevation={1} style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <div style={{ font: '800 15px Manrope,sans-serif' }}>Fórmula de Encomiendas Buenaventura ⇄ Cali</div>
                  <div style={{ fontSize: 12.5, color: 'var(--mu)', marginTop: 2 }}>
                    Fórmula: <strong>Piso mínimo ({money(tarifasEnc.baseMinima)}) + (Largo × Alto × Ancho) / Peso + % Valor declarado</strong>. Mínimos físicos: 0.5 cm por lado y 0.1 kg.
                  </div>
                </div>
                <Chip bg="rgba(95,191,69,0.16)" color="#2e7d32">Margen Domix: {tarifasEnc.margenDomixPct || 30}%</Chip>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 10, alignItems: 'end' }}>
                <label style={{ display: 'block' }}>
                  <span style={{ display: 'block', font: '700 11px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 4 }}>Base mínima ($)</span>
                  <input type="number" min="26000" step="500" value={tarifasEnc.baseMinima ?? 26000}
                    onChange={(ev) => setTarifasEnc({ ...tarifasEnc, baseMinima: ev.target.value })}
                    style={{ width: '100%', height: 40, borderRadius: 10, background: 'var(--sf)', padding: '0 10px', font: '700 14px Manrope,sans-serif' }} />
                </label>
                <label style={{ display: 'block' }}>
                  <span style={{ display: 'block', font: '700 11px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 4 }}>Margen Domix (%)</span>
                  <input type="number" min="5" max="70" step="1" value={tarifasEnc.margenDomixPct ?? 30}
                    onChange={(ev) => setTarifasEnc({ ...tarifasEnc, margenDomixPct: ev.target.value })}
                    style={{ width: '100%', height: 40, borderRadius: 10, background: 'var(--sf)', padding: '0 10px', font: '700 14px Manrope,sans-serif' }} />
                </label>
                <label style={{ display: 'block' }}>
                  <span style={{ display: 'block', font: '700 11px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 4 }}>Seguro valor declarado (%)</span>
                  <input type="number" min="0" max="10" step="0.5" value={tarifasEnc.seguroValorPct ?? 1}
                    onChange={(ev) => setTarifasEnc({ ...tarifasEnc, seguroValorPct: ev.target.value })}
                    style={{ width: '100%', height: 40, borderRadius: 10, background: 'var(--sf)', padding: '0 10px', font: '700 14px Manrope,sans-serif' }} />
                </label>
                <Button variant="green" icon="save" onClick={async () => {
                  const payload = {
                    baseMinima: Number(tarifasEnc.baseMinima || 26000),
                    factorVolumenPeso: Number(tarifasEnc.factorVolumenPeso || 1),
                    seguroValorPct: Number(tarifasEnc.seguroValorPct ?? 1),
                    margenDomixPct: Number(tarifasEnc.margenDomixPct ?? 30),
                  };
                  const { data, error } = await supabase.rpc('cali_guardar_tarifas_encomienda', { p: payload });
                  if (error) setMsg({ tipo: 'err', texto: error.message });
                  else { setTarifasEnc({ ...DEFAULT_TARIFA_ENCOMIENDA_CALI, ...data }); setMsg({ tipo: 'ok', texto: 'Fórmula de encomiendas actualizada.' }); }
                }}>Guardar fórmula</Button>
              </div>

              {(() => {
                const qEnc = cotizarEncomiendaCali({ ...simEnc, reglas: tarifasEnc });
                return (
                  <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: 'var(--sf)', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 12 }}>
                      <strong>Probar medida:</strong>
                      {[['largoCm', 'Largo cm', 0.5], ['altoCm', 'Alto cm', 0.5], ['anchoCm', 'Ancho cm', 0.5], ['pesoKg', 'Peso kg', 0.1], ['valorDeclarado', 'Valor decl. $', 0]].map(([k, lbl, minVal]) => (
                        <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ color: 'var(--mu)' }}>{lbl}:</span>
                          <input
                            type="number" min={minVal} step={k === 'pesoKg' ? '0.1' : k === 'valorDeclarado' ? '10000' : '0.5'}
                            value={simEnc[k]}
                            onChange={(ev) => setSimEnc({ ...simEnc, [k]: ev.target.value })}
                            style={{ width: k === 'valorDeclarado' ? 88 : 58, height: 30, borderRadius: 8, background: 'var(--bg)', padding: '0 6px', fontWeight: 700, border: '1px solid var(--bd)' }}
                          />
                        </label>
                      ))}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800 }}>
                      Total: <span style={{ color: '#2e7d32' }}>{money(qEnc.total)}</span> · Domix: {money(qEnc.domix)} · Conductor: {money(qEnc.conductor)}
                    </div>
                  </div>
                );
              })()}
            </Card>

            {encomiendas.length === 0 ? (
              <EmptyState
                icon="local_shipping"
                title="No hay encomiendas Cali ⇄ Buenaventura"
                body="Las encomiendas enviadas por clientes o registradas por conductores placa blanca aparecerán aquí."
              />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 16 }}>
                {encomiendas.map((e) => {
                  const totalEnc = Number(e.tarifa_envio || 26000);
                  const domixEnc = Number(e.comision_domix || Math.round((totalEnc * 0.30) / 100) * 100);
                  const condEnc = Number(e.pago_conductor || Math.max(0, totalEnc - domixEnc));
                  return (
                  <Card key={e.id} elevation={2} style={{ padding: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontWeight: 800, fontSize: 15 }}>
                        {e.tipo_ruta === 'enviar_a_cali' ? '📦 Buenaventura ➔ Cali' : '📥 Cali ➔ Buenaventura'}
                      </span>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {e.creada_por_rol === 'courier' && <Chip bg="rgba(59,130,246,0.14)" color="#1d4ed8">PRESENCIAL</Chip>}
                        <Chip bg="var(--sf)" color="var(--tx)">{e.estado.toUpperCase()}</Chip>
                      </div>
                    </div>

                    <div style={{ fontSize: 13, color: 'var(--tx)', marginBottom: 6 }}>
                      <strong>Paquete:</strong> {e.descripcion_paquete}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--mu)', marginBottom: 8 }}>
                      Medidas: <strong>{e.largo_cm || 20} × {e.alto_cm || 15} × {e.ancho_cm || 1} cm</strong> · Peso: <strong>{e.peso_kg || 0.5} kg</strong>
                      {Number(e.declarado_valor) > 0 ? ` · Declarado: ${money(e.declarado_valor)}` : ''}
                    </div>

                    <div style={{ fontSize: 12.5, color: 'var(--mu)', marginBottom: 4 }}>
                      <strong>Remitente:</strong> {e.remitente_nombre} ({e.remitente_telefono})
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--mu)', marginBottom: 10 }}>
                      <strong>Destinatario:</strong> {e.destinatario_nombre} ({e.destinatario_telefono})
                    </div>

                    <div style={{ background: 'var(--sf)', padding: 10, borderRadius: 10, fontSize: 12, marginBottom: 12 }}>
                      <div>📍 <strong>Recogida:</strong> {e.direccion_recogida}{e.referencia_recogida ? ` (${e.referencia_recogida})` : ''}</div>
                      <div style={{ marginTop: 4 }}>🏁 <strong>Entrega:</strong> {e.direccion_entrega}{e.referencia_entrega ? ` (${e.referencia_entrega})` : ''}</div>
                    </div>

                    {['pendiente', 'asignada'].includes(e.estado) && (
                      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                        <select
                          value={e.conductor_id || ''}
                          onChange={async (ev) => {
                            const { error } = await supabase.from('cali_encomiendas').update({ conductor_id: ev.target.value || null, estado: ev.target.value ? 'asignada' : 'pendiente' }).eq('id', e.id);
                            if (error) setMsg({ tipo: 'err', texto: error.message });
                            else cargarDatos();
                          }}
                          style={{ flex: 1, height: 38, borderRadius: 10, background: 'var(--sf)', padding: '0 10px', font: '600 12.5px Manrope,sans-serif' }}
                        >
                          <option value="">— Asignar placa blanca / platón —</option>
                          {conductores.filter((c) => (c.tipos || []).some((t) => ['placa_blanca', 'camioneta_platon'].includes(t))).map((c) => (
                            <option key={c.id} value={c.id}>{c.nombre || c.telefono}{c.placas?.length ? ` · ${c.placas.join(', ')}` : ''}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <span style={{ font: '800 16px Manrope,sans-serif' }}>{money(totalEnc)}</span>
                        <span style={{ display: 'block', fontSize: 11, color: 'var(--mu)' }}>Domix: {money(domixEnc)} · Conductor: {money(condEnc)}</span>
                      </div>
                      <span style={{ font: "700 12px 'IBM Plex Mono',monospace", background: 'var(--bd)', padding: '2px 8px', borderRadius: 6 }}>
                        PIN: {e.codigo_entrega}
                      </span>
                    </div>
                  </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LIQUIDACIÓN DE DESPACHO */}
        {tab === 'playeros' && (
          <Card elevation={2} style={{ padding: 24 }}>
            <h3 style={{ font: '800 18px Manrope,sans-serif', marginBottom: 8 }}>Control y Liquidación de Despacho &amp; Conductores (90/10)</h3>
            <p style={{ fontSize: 13.5, color: 'var(--mu)', lineHeight: 1.5, marginBottom: 16 }}>
              Pasaje estándar <strong>$70.000</strong>: <strong>30% ($21.000)</strong> se paga por adelantado en app/pasarela (<strong>$7.000 Domix 10%</strong> + <strong>$14.000 saldo al conductor a 48h</strong>) y el <strong>70% ($49.000)</strong> va directo al conductor al abordar. Total para el conductor: <strong>90% ($63.000/pasajero)</strong>.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--sf)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--mu)' }}>TOTAL BRUTO</div>
                <div style={{ font: '800 18px Manrope,sans-serif', marginTop: 2 }}>{money(resumenFinanciero.bruto)}</div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--sf)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--mu)' }}>COMISIÓN DOMIX (10%)</div>
                <div style={{ font: '800 18px Manrope,sans-serif', color: '#b45309', marginTop: 2 }}>{money(resumenFinanciero.domix)}</div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--sf)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--mu)' }}>CONDUCTORES (90%)</div>
                <div style={{ font: '800 18px Manrope,sans-serif', color: '#2e7d32', marginTop: 2 }}>{money(resumenFinanciero.conductorTotal)}</div>
                <div style={{ fontSize: 11, color: 'var(--mu)' }}>Directo 70%: {money(resumenFinanciero.directo70)}</div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(245,158,11,0.12)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>POR DISPERSAR A CONDUCTORES (48H)</div>
                <div style={{ font: '800 18px Manrope,sans-serif', color: '#b45309', marginTop: 2 }}>{money(conductorPorPagar48h)}</div>
                <div style={{ fontSize: 11, color: 'var(--mu)' }}>Total 20% abono: {money(resumenFinanciero.retencion48h)}</div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--bd)', color: 'var(--mu)' }}>
                    <th style={{ padding: '10px 12px' }}>Fecha</th>
                    <th style={{ padding: '10px 12px' }}>Van / Conductor</th>
                    <th style={{ padding: '10px 12px' }}>Ruta &amp; Pax</th>
                    <th style={{ padding: '10px 12px' }}>Recaudo Bruto</th>
                    <th style={{ padding: '10px 12px' }}>Domix (10%)</th>
                    <th style={{ padding: '10px 12px' }}>Corresponde al Conductor (90%)</th>
                    <th style={{ padding: '10px 12px' }}>Despacho</th>
                    <th style={{ padding: '10px 12px' }}>Pago Conductor (48h)</th>
                  </tr>
                </thead>
                <tbody>
                  {salidas.map((s) => {
                    const f = calcularFinanzasSalida(s, reservas);
                    const condNombre = conductores.find((c) => c.id === s.conductor_id)?.nombre || s.playero_nombre || 'Sin asignar';
                    return (
                      <tr key={s.id} style={{ borderBottom: '1px solid var(--bd)' }}>
                        <td style={{ padding: '12px' }}>
                          <div>{new Date(s.hora_programada || s.created_at).toLocaleDateString('es-CO')}</div>
                          <div style={{ fontSize: 11, color: 'var(--mu)' }}>
                            {fmtHoraCorta(s.hora_programada)}{s.hora_fin_ventana ? `–${fmtHoraCorta(s.hora_fin_ventana)}` : ''}
                          </div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ fontWeight: 800 }}>{s.placa}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--mu)' }}>{condNombre}</div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div>{s.origen} ➔ {s.destino}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--mu)' }}>{f.pax} / {s.puestos_totales} pasajero{f.pax === 1 ? '' : 's'}</div>
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{money(f.bruto)}</td>
                        <td style={{ padding: '12px', fontWeight: 800, color: '#b45309' }}>
                          <div>{money(f.comisionDomix)}</div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--mu)' }}>{money(f.comisionUnit)}/pax</div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ fontWeight: 800, color: '#2e7d32' }}>{money(f.correspondeConductor)}</div>
                          <div style={{ fontSize: 11, color: 'var(--mu)' }}>
                            Abordar (70%): {money(f.directoAbordar70)} · 48h (20%): <strong>{money(f.retencion48hConductor)}</strong>
                          </div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          {s.comision_playero_pagada ? (
                            <span style={{ color: '#2e7d32', fontWeight: 700 }}>✓ LIQUIDADO</span>
                          ) : (
                            <Button
                              style={{ height: 28, fontSize: 11, padding: '0 10px', background: '#F59E0B' }}
                              onClick={() => { setModalPlayero(s); setNombrePlayeroLiq(s.playero_nombre || ''); }}
                            >
                              Liquidar Comisión
                            </Button>
                          )}
                        </td>
                        <td style={{ padding: '12px' }}>
                          {s.liquidacion_conductor_pagada ? (
                            <button
                              type="button"
                              onClick={() => handleLiquidarConductor(s)}
                              style={{ color: '#2e7d32', fontWeight: 700, fontSize: 12, cursor: 'pointer', background: 'rgba(95,191,69,0.14)', padding: '4px 10px', borderRadius: 8 }}
                            >
                              ✓ DISPERSADO
                            </button>
                          ) : (
                            <Button
                              style={{ height: 28, fontSize: 11, padding: '0 10px', background: '#16a34a' }}
                              onClick={() => handleLiquidarConductor(s)}
                            >
                              Dispersar {money(f.retencion48hConductor)}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* MODAL CREAR SALIDA */}
        {modalSalida && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <Card elevation={4} style={{ width: 'min(480px, 100%)', maxHeight: '90dvh', overflowY: 'auto', padding: 24, borderRadius: 20 }}>
              <h3 style={{ font: '800 18px Manrope,sans-serif', marginBottom: 14 }}>Programar Salida Buenaventura ⇄ Cali</h3>
              <form onSubmit={handleCrearSalida} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Field label="Conductor (solo placa blanca)">
                  <select
                    value={nuevaSalida.conductor_id}
                    onChange={(e) => {
                      const c = conductores.find((x) => x.id === e.target.value);
                      setNuevaSalida({ ...nuevaSalida, conductor_id: e.target.value, placa: c?.placas?.[0] || nuevaSalida.placa });
                    }}
                  >
                    <option value="">— Elige un conductor —</option>
                    {conductores.filter((c) => (c.tipos || []).includes('placa_blanca')).map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre || c.telefono}{c.placas?.length ? ` · ${c.placas.join(', ')}` : ''}{c.activo ? '' : ' (pendiente de aprobar)'}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Placa del Vehículo (Placa Blanca)">
                  <input
                    required
                    placeholder="Ej: WBG123"
                    value={nuevaSalida.placa}
                    onChange={(e) => setNuevaSalida({ ...nuevaSalida, placa: e.target.value })}
                    style={{ textTransform: 'uppercase' }}
                  />
                </Field>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Field label="Origen">
                    <select value={nuevaSalida.origen} onChange={(e) => setNuevaSalida({ ...nuevaSalida, origen: e.target.value, destino: e.target.value === 'Buenaventura' ? 'Cali' : 'Buenaventura' })}>
                      <option value="Buenaventura">Buenaventura</option>
                      <option value="Cali">Cali</option>
                    </select>
                  </Field>
                  <Field label="Destino">
                    <input disabled value={nuevaSalida.destino} />
                  </Field>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
                  <Field label="Fecha y hora de salida">
                    <input
                      type="datetime-local"
                      required
                      value={nuevaSalida.hora_programada || toLocalInput()}
                      onChange={(e) => setNuevaSalida({ ...nuevaSalida, hora_programada: e.target.value })}
                    />
                  </Field>
                  <Field label="Franja horaria">
                    <select value={nuevaSalida.ventana_min} onChange={(e) => setNuevaSalida({ ...nuevaSalida, ventana_min: e.target.value })}>
                      <option value="0">Hora exacta</option>
                      <option value="30">+30 min</option>
                      <option value="60">+1 hora</option>
                      <option value="120">+2 horas</option>
                    </select>
                  </Field>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Field label="Puestos Totales">
                    <input type="number" min="3" max="8" value={nuevaSalida.puestos_totales} onChange={(e) => setNuevaSalida({ ...nuevaSalida, puestos_totales: e.target.value })} />
                  </Field>
                  <Field label="Mínimo Salida">
                    <input type="number" min="3" max="8" value={nuevaSalida.minimo_pasajeros} onChange={(e) => setNuevaSalida({ ...nuevaSalida, minimo_pasajeros: e.target.value })} />
                  </Field>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Field label="Pasaje por puesto ($60.000 – $70.000)">
                    <input
                      type="number" min="60000" max="70000" step="1000"
                      value={nuevaSalida.precio_por_puesto}
                      onChange={(e) => {
                        const p = Number(e.target.value || 70000);
                        setNuevaSalida({ ...nuevaSalida, precio_por_puesto: e.target.value, comision_playero: Math.round((p * 0.10) / 100) * 100 });
                      }}
                    />
                  </Field>
                  <Field label="Comisión Domix 10% ($5.000 – $8.000)">
                    <input type="number" min="5000" max="8000" step="500" value={nuevaSalida.comision_playero} onChange={(e) => setNuevaSalida({ ...nuevaSalida, comision_playero: e.target.value })} />
                  </Field>
                </div>
                <div style={{ padding: '11px 13px', borderRadius: 12, background: 'var(--greenS)', color: 'var(--green)', font: '600 12.5px/1.5 Manrope,sans-serif', marginBottom: 6 }}>
                  Por cada pasajero, el conductor recibe <b>{money(Number(nuevaSalida.precio_por_puesto) - Number(nuevaSalida.comision_playero))}</b>.
                  De ahí paga la planilla de viaje, el combustible y los peajes.
                  {(Number(nuevaSalida.precio_por_puesto) < 60000 || Number(nuevaSalida.precio_por_puesto) > 70000 || Number(nuevaSalida.comision_playero) < 5000 || Number(nuevaSalida.comision_playero) > 8000) && (
                    <span style={{ display: 'block', color: 'var(--red)', marginTop: 4 }}>Fuera de rango: la base no lo aceptará.</span>
                  )}
                </div>

                <Field label="Nombre del Despachador / Punto Responsable">
                  <input placeholder="Ej: Carlos Murillo (Terminal)" value={nuevaSalida.playero_nombre} onChange={(e) => setNuevaSalida({ ...nuevaSalida, playero_nombre: e.target.value })} />
                </Field>

                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  <Button full variant="outline" type="button" onClick={() => setModalSalida(false)}>Cancelar</Button>
                  <Button full type="submit">Guardar Turno</Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* MODAL REGISTRAR PASAJERO */}
        {modalReserva && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Card elevation={4} style={{ width: 440, padding: 24, borderRadius: 20 }}>
              <h3 style={{ font: '800 18px Manrope,sans-serif', marginBottom: 6 }}>Registrar Pasajero en Van {modalReserva.placa}</h3>
              <div style={{ fontSize: 12.5, color: 'var(--mu)', marginBottom: 14 }}>
                Ruta {modalReserva.origen} ➔ {modalReserva.destino} · Puesto #{(modalReserva.puestos_ocupados || 0) + 1}
              </div>
              <form onSubmit={handleCrearReserva} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Field label="Nombre del Pasajero">
                  <input required placeholder="Nombre y Apellidos" value={nuevaReserva.pasajero_nombre} onChange={(e) => setNuevaReserva({ ...nuevaReserva, pasajero_nombre: e.target.value })} />
                </Field>
                <Field label="Teléfono / WhatsApp">
                  <input required placeholder="Ej: 3151234567" value={nuevaReserva.pasajero_telefono} onChange={(e) => setNuevaReserva({ ...nuevaReserva, pasajero_telefono: e.target.value })} />
                </Field>
                <Field label="Email para Boleta de Viaje (Opcional)">
                  <input type="email" placeholder="cliente@correo.com" value={nuevaReserva.pasajero_email} onChange={(e) => setNuevaReserva({ ...nuevaReserva, pasajero_email: e.target.value })} />
                </Field>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Field label="Abono Pagado (30%)">
                    <input type="number" value={nuevaReserva.abono_pagado} onChange={(e) => setNuevaReserva({ ...nuevaReserva, abono_pagado: e.target.value })} />
                  </Field>
                  <Field label="Saldo en Abordaje">
                    <input type="number" value={nuevaReserva.saldo_pendiente} onChange={(e) => setNuevaReserva({ ...nuevaReserva, saldo_pendiente: e.target.value })} />
                  </Field>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  <Button full variant="outline" type="button" onClick={() => setModalReserva(null)}>Cancelar</Button>
                  <Button full type="submit">Confirmar Pasajero</Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* MODAL TRASLADAR PASAJERO POR URGENCIA */}
        {modalTraslado && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Card elevation={4} style={{ width: 440, padding: 24, borderRadius: 20 }}>
              <h3 style={{ font: '800 18px Manrope,sans-serif', marginBottom: 6 }}>Traslado de Pasajero por Urgencia</h3>
              <p style={{ fontSize: 13, color: 'var(--mu)', marginBottom: 14 }}>
                Reasignar a <strong>{modalTraslado.pasajero_nombre}</strong> a otra camioneta con cupo que vaya a salir primero.
              </p>

              <Field label="Seleccionar Van Destino">
                <select value={destinoTrasladoId} onChange={(e) => setDestinoTrasladoId(e.target.value)}>
                  <option value="">-- Selecciona una van con cupos libres --</option>
                  {salidas
                    .filter((s) => s.id !== modalTraslado.salida_id && s.puestos_ocupados < s.puestos_totales)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.placa} ({s.origen} ➔ {s.destino}) - Cupos: {s.puestos_totales - s.puestos_ocupados} libres
                      </option>
                    ))}
                </select>
              </Field>

              <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                <Button full variant="outline" onClick={() => setModalTraslado(null)}>Cancelar</Button>
                <Button full disabled={!destinoTrasladoId} onClick={handleEjecutarTraslado}>
                  Ejecutar Traslado
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* MODAL LIQUIDAR COMISIÓN DE DESPACHO */}
        {modalPlayero && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Card elevation={4} style={{ width: 420, padding: 24, borderRadius: 20 }}>
              <h3 style={{ font: '800 18px Manrope,sans-serif', marginBottom: 6 }}>Liquidar Comisión de Despacho</h3>
              <p style={{ fontSize: 13, color: 'var(--mu)', marginBottom: 14 }}>
                Vehículo <strong>{modalPlayero.placa}</strong> ({modalPlayero.origen} ➔ {modalPlayero.destino}).
              </p>

              <Field label="Nombre del Despachador / Punto">
                <input
                  required
                  placeholder="Nombre del despachador o punto de salida"
                  value={nombrePlayeroLiq}
                  onChange={(e) => setNombrePlayeroLiq(e.target.value)}
                />
              </Field>

              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(245,158,11,0.12)', color: '#b45309', fontWeight: 800, fontSize: 16, textAlign: 'center', margin: '14px 0' }}>
                Total a Entregar: {money(modalPlayero.comision_playero || 7000)}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Button full variant="outline" onClick={() => setModalPlayero(null)}>Cancelar</Button>
                <Button full onClick={handleLiquidarPlayero}>Registrar Pago</Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
