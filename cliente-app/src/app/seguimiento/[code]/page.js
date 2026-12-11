'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import MapView from '../../../components/MapView';
import { useClientSession } from '../../../context/ClientSessionProvider';
import { Icon, Button, Pill, EmptyState, Esqueleto, Field } from '../../../components/ui';
import { useAppMode } from '../../../context/AppModeProvider';
import { useIdioma } from '../../../context/IdiomaProvider';
import { trackRequest, loadDemoRequest, serviceInfo, STATUS_STEPS } from '../../../lib/services';
import { routeBetween } from '../../../lib/geo';
import { money } from '../../../lib/pricing';
import { pushNotify, notificationPermission, requestNotificationPermission } from '../../../lib/notify';
import ChatPedido, { useChatNoLeidos } from '../../../components/ChatPedido';
import { tokenPara } from '../../../lib/verificacion';
import VerificarTelefono from '../../../components/VerificarTelefono';
import { estadoWompiCliente } from '../../../lib/wallet';

const WHATSAPP = 'https://wa.me/573157924906';

const CLAVE = {
  requested: 'buscando',
  assigned: 'asignado',
  picked_up: 'recogido',
  in_progress: 'enCamino',
  delivered: 'entregado',
  cancelled: 'cancelado',
};

export default function SeguimientoPage() {
  const { code } = useParams();
  const router = useRouter();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const [req, setReq] = useState(undefined);
  const [route, setRoute] = useState([]);
  const [error, setError] = useState('');
  const [ultimoEstado, setUltimoEstado] = useState(null);
  const [verificando, setVerificando] = useState(false);
  const { client } = useClientSession();
  const [telManual, setTelManual] = useState('');
  const [chat, setChat] = useState(false);
  const [pagoMsg, setPagoMsg] = useState(null);
  const telefono = client?.phone || telManual;

  useEffect(() => {
    if (typeof window === 'undefined' || isDemo) return undefined;
    const ref = new URLSearchParams(window.location.search).get('pago');
    if (!ref || !ref.startsWith('DXS-')) return undefined;
    let vivo = true;
    let n = 0;
    setPagoMsg({ tono: 'amber', texto: 'Confirmando tu pago con Wompi…' });
    const limpiarUrl = () => { try { window.history.replaceState({}, '', window.location.pathname); } catch { /* ignorar */ } };
    const tick = async () => {
      n += 1;
      const st = await estadoWompiCliente(ref);
      if (!vivo) return;
      if (st?.estado === 'aprobada') {
        setPagoMsg({ tono: 'green', texto: `¡Pago confirmado con Wompi por ${money(st.monto)}!` });
        limpiarUrl();
        return;
      }
      if (st?.estado === 'rechazada') {
        setPagoMsg({ tono: 'red', texto: 'El pago en Wompi no fue aprobado. Puedes cancelar en efectivo al conductor.' });
        limpiarUrl();
        return;
      }
      if (n >= 15) {
        setPagoMsg({ tono: 'amber', texto: 'Tu pago sigue validándose con Wompi.' });
        limpiarUrl();
        return;
      }
      setTimeout(tick, 2500);
    };
    tick();
    return () => { vivo = false; };
  }, [isDemo]);

  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      try {
        const r = isDemo ? loadDemoRequest(code) : await trackRequest(code);
        if (vivo) setReq(r);
      } catch (e) {
        if (vivo) setError(e.message);
      }
    };
    cargar();
    const t2 = setInterval(cargar, isDemo ? 3000 : 8000);
    return () => { vivo = false; clearInterval(t2); };
  }, [code, isDemo]);

  /* Avisar solo cuando el estado cambia de verdad, no la primera vez que
     se abre la pantalla: nadie quiere una notificación por mirar. */
  useEffect(() => {
    if (!req?.status || req.status === ultimoEstado) return;
    if (ultimoEstado !== null) {
      const paso = STATUS_STEPS.find((s) => s.id === req.status);
      if (paso) pushNotify(paso.label, { body: paso.desc, tag: `estado-${code}` });
    }
    setUltimoEstado(req.status);
  }, [req?.status, ultimoEstado, code]);

  const pickup = req?.pickup_lat != null ? { lat: req.pickup_lat, lon: req.pickup_lon } : req?.pickup_point || null;
  const dropoff = req?.dropoff_lat != null ? { lat: req.dropoff_lat, lon: req.dropoff_lon } : req?.dropoff_point || null;
  const courier = req?.courier_lat != null ? { lat: req.courier_lat, lon: req.courier_lon } : null;

  useEffect(() => {
    let vivo = true;
    if (!pickup || !dropoff) return;
    routeBetween(pickup, dropoff).then((r) => vivo && setRoute(r.coords));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lon, dropoff?.lat, dropoff?.lon]);

  const paso = req ? STATUS_STEPS.findIndex((s) => s.id === req.status) : -1;
  const cancelado = req?.status === 'cancelled';
  const entregado = req?.status === 'delivered';
  const sinVerificar = req?.status === 'pending_verification';
  const info = req ? serviceInfo(req.service_type) : null;
  const chatActivo = !!(req?.courier_name && paso >= 1 && !cancelado && !sinVerificar);
  const { noLeidos, recargar: recargarChat } = useChatNoLeidos({ codigo: code, phone: telefono, token: tokenPara(telefono), activo: chatActivo });

  /* Mensaje nuevo del conductor: suena, vibra, sale como notificación y marca el título de la pestaña.
     Antes solo cambiaba el numerito del botón, y si el cliente no miraba la pantalla no se enteraba. */
  const [permiso, setPermiso] = useState('granted');
  useEffect(() => { setPermiso(notificationPermission()); }, []);
  const previo = useRef(null);
  useEffect(() => {
    if (previo.current !== null && noLeidos > previo.current && !chat) {
      pushNotify('Tu conductor te escribió', { body: 'Toca para responder en el chat del pedido.', tag: `chat-${code}`, onClick: () => setChat(true) });
    }
    previo.current = noLeidos;
    const base = 'Domix';
    document.title = noLeidos > 0 ? `(${noLeidos}) Mensaje nuevo · ${base}` : base;
    return () => { document.title = base; };
  }, [noLeidos, chat, code]);

  const esTaxi = req?.service_type === 'taxi';
  const clave0 = CLAVE[req?.status] || 'buscando';
  const TAXI_K = ['buscando', 'asignado', 'recogido', 'enCamino', 'entregado'];
  const clave = esTaxi && TAXI_K.includes(clave0) ? `${clave0}Taxi` : clave0;
  // Los pedidos pendientes de verificación no tienen aún un paso del recorrido
  const titulo = sinVerificar ? 'Falta verificar tu celular' : t(`seguimiento.${clave}`);
  const descripcion = sinVerificar
    ? 'Tu pedido está guardado. Confirma el código SMS y lo enviamos a los repartidores.'
    : t(`seguimiento.${clave}Desc`);

  return (
    <>
      {/* Volver flotando sobre el mapa, como en las apps de viaje: la
          cabecera fija robaría altura justo donde importa ver el mapa. */}
      <button
        aria-label={t('comun.volver')}
        onClick={() => router.push('/')}
        style={{
          position: 'absolute', top: 14, left: 14, zIndex: 40,
          width: 40, height: 40, borderRadius: '50%', background: 'var(--bg)',
          boxShadow: 'var(--sh)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Icon name="arrow_back" size={20} />
      </button>

      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
        {req === undefined && !error && (
          <>
            <Esqueleto h={300} r={0} />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Esqueleto h={26} w="55%" />
              <Esqueleto h={84} />
              <Esqueleto h={120} />
            </div>
          </>
        )}

        {(error || req === null) && (
          <div style={{ paddingTop: 40 }}>
            <EmptyState
              icon="search_off"
              title={t('seguimiento.noEncontrado')}
              body={`${t('seguimiento.noEncontradoTexto')} · ${code}`}
              action={
                <Button full={false} variant="green" icon="chat" onClick={() => window.open(WHATSAPP, '_blank')}>
                  {t('seguimiento.escribirWhatsapp')}
                </Button>
              }
            />
          </div>
        )}

        {req && (
          <>
            {/* El mapa manda. Ocupa casi la mitad de la pantalla y la hoja
                de información se le monta encima con las esquinas
                redondeadas, que es lo que hace que se sienta una capa
                sobre el mundo y no dos bloques pegados. */}
            {(pickup || dropoff) && (
              <MapView
                height="46vh"
                pickup={pickup}
                dropoff={dropoff}
                courier={courier}
                route={route}
                style={{ borderRadius: 0, border: 'none' }}
              />
            )}

            <div
              style={{
                position: 'relative', marginTop: (pickup || dropoff) ? -26 : 0,
                borderRadius: '26px 26px 0 0', background: 'var(--bg)',
                boxShadow: '0 -14px 34px rgba(0,0,0,.13)',
                padding: '10px 16px 30px', minHeight: '54vh',
              }}
            >
              <span style={{ display: 'block', width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 16px' }} />

              {/* Qué está pasando ahora */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {!cancelado && !entregado && !sinVerificar && (
                      <span className="dx-vivo" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', flex: 'none' }} />
                    )}
                    <span style={{ font: '800 24px/1.15 Manrope,sans-serif', letterSpacing: '-.04em' }}>{titulo}</span>
                  </div>
                  <div style={{ font: '500 13.5px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 4 }}>{descripcion}</div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={info.img} alt="" width={64} height={64} style={{ width: 64, height: 64, objectFit: 'contain', flex: 'none' }} />
              </div>

              {!cancelado && !sinVerificar && (
                <div style={{ display: 'flex', gap: 5, marginBottom: 18 }}>
                  {STATUS_STEPS.map((st, i) => (
                    <span key={st.id} className={i === paso && !entregado ? 'dx-vivo' : undefined} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= paso ? 'var(--tx)' : 'var(--sf2)', transition: 'background .4s var(--ease)' }} />
                  ))}
                </div>
              )}
              {req.turbo && !cancelado && !entregado && <div style={{ marginBottom: 14 }}><Pill icon="bolt" tone="navy">TURBO</Pill></div>}

              {pagoMsg && (
                <div style={{
                  marginBottom: 14, padding: '11px 14px', borderRadius: 14,
                  background: pagoMsg.tono === 'green' ? 'var(--greenS)' : pagoMsg.tono === 'red' ? 'var(--redS)' : 'var(--amberS)',
                  color: pagoMsg.tono === 'green' ? 'var(--green)' : pagoMsg.tono === 'red' ? 'var(--red)' : 'var(--amber)',
                  font: '700 12.5px Manrope,sans-serif',
                }}>
                  {pagoMsg.texto}
                </div>
              )}

              {/* El código de entrega: lo único que el cliente tiene que
                  hacer, así que va antes que cualquier otro dato. */}
              {sinVerificar && (
                <div style={{ marginBottom: 18 }}>
                  {!client?.phone && (
                    <div style={{ marginBottom: 10 }}>
                      <Field label='Celular con el que hiciste el pedido' icon='call' type='tel' placeholder='315 792 4906' value={telManual} onChange={(e) => setTelManual(e.target.value)} />
                    </div>
                  )}
                  <Button icon='sms' onClick={() => telefono.replace(/D/g, '').length >= 10 && setVerificando(true)} style={{ opacity: telefono.replace(/D/g, '').length >= 10 ? 1 : 0.55 }}>Verificar mi celular</Button>
                  <div style={{ font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', textAlign: 'center', marginTop: 8 }}>
                    Si no verificas en 30 minutos, el pedido se cancela solo.
                  </div>
                </div>
              )}

              {req.delivery_pin && !cancelado && !entregado && !sinVerificar && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 18, border: '1px solid var(--bd)', background: 'var(--sf)', padding: '12px 14px', marginBottom: 14 }}>
                  <span style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name="lock" size={18} fill />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '800 13.5px Manrope,sans-serif', letterSpacing: '-.01em' }}>{t('seguimiento.tuCodigoCorto')}</div>
                    <div style={{ font: '500 11.5px/1.35 Manrope,sans-serif', color: 'var(--mu)', marginTop: 1 }}>{t('seguimiento.codigoCorto')}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4, flex: 'none' }}>
                    {String(req.delivery_pin).split('').map((d, i) => (
                      <span key={i} style={{ width: 28, height: 38, borderRadius: 9, background: 'var(--bg)', border: '1px solid var(--bd)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "800 18px 'IBM Plex Mono',monospace", animation: `dxSube .4s cubic-bezier(.2,.8,.2,1) ${i * 60}ms both` }}>
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Quién lo lleva, con datos completos del conductor y vehículo a un toque */}
              {req.courier_name && paso >= 1 && (
                <div style={{ borderRadius: 20, background: 'var(--sf)', padding: '14px 16px', marginBottom: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <span style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--inv)', color: 'var(--invtx)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 17px Manrope,sans-serif', flex: 'none' }}>
                      {req.courier_name[0]?.toUpperCase()}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ font: '800 15px Manrope,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {req.courier_name}
                      </div>
                      <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {req.courier_cedula && (
                          <span>C.C. {req.courier_cedula}</span>
                        )}
                        {req.service_type === 'taxi' && (
                          <span style={{ background: '#FFF3C4', color: '#795548', padding: '1px 6px', borderRadius: 6, fontWeight: 700, fontSize: 10 }}>TAXI</span>
                        )}
                        {req.service_type === 'placa_blanca' && (
                          <span style={{ background: '#E2E8F0', color: '#1E293B', padding: '1px 6px', borderRadius: 6, fontWeight: 700, fontSize: 10 }}>PLACA BLANCA</span>
                        )}
                      </div>
                    </div>
                    {req.courier_phone && (
                      <a
                        aria-label={t('seguimiento.llamar')}
                        href={`tel:${req.courier_phone}`}
                        style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg)', border: '1px solid var(--bd)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
                      >
                        <Icon name="call" size={18} fill />
                      </a>
                    )}
                    <button
                      aria-label="Chat con tu conductor"
                      onClick={() => setChat(true)}
                      className="dx-toque"
                      style={{ position: 'relative', width: 40, height: 40, borderRadius: '50%', background: 'var(--inv)', color: 'var(--invtx)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
                    >
                      <Icon name="forum" size={18} fill color="var(--invtx)" />
                      {noLeidos > 0 && <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 99, background: '#ef4444', color: '#fff', font: '800 10.5px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{noLeidos}</span>}
                    </button>
                    <a
                      aria-label={t('seguimiento.escribir')}
                      href={req.courier_phone ? `https://wa.me/57${String(req.courier_phone).replace(/\D/g, '').slice(-10)}` : WHATSAPP}
                      target="_blank"
                      rel="noreferrer"
                      style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--greenS)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
                    >
                      <Icon name="chat" size={18} fill color="var(--green)" />
                    </a>
                  </div>

                  {chatActivo && permiso === 'default' && (
                    <button
                      type="button"
                      onClick={async () => setPermiso(await requestNotificationPermission())}
                      className="dx-toque"
                      style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', marginTop: 12, padding: '10px 12px', borderRadius: 12, background: 'var(--amberS)', color: 'var(--amber)', font: '700 12.5px/1.35 Manrope,sans-serif', textAlign: 'left' }}
                    >
                      <Icon name="notifications_active" size={18} fill color="var(--amber)" />
                      Activa los avisos para enterarte cuando tu conductor te escriba.
                    </button>
                  )}

                  {/* Placa y modelo del vehículo */}
                  {req.vehicle_plate && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--bd)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          background: req.service_type === 'taxi' ? '#FEE715' : '#FFFFFF',
                          color: '#000000',
                          border: '2px solid #000000',
                          borderRadius: 6,
                          padding: '2px 8px',
                          font: "800 13px 'IBM Plex Mono',monospace",
                          letterSpacing: '1px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                        }}>
                          {req.vehicle_plate.toUpperCase()}
                        </span>
                        {req.vehicle_model && (
                          <span style={{ font: '600 12px Manrope,sans-serif', color: 'var(--mu)' }}>
                            {req.vehicle_model}
                          </span>
                        )}
                      </div>
                      {req.servicio_especial && req.servicio_especial !== 'ninguno' && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 8, background: 'rgba(255, 122, 0, 0.12)', color: 'var(--accent)' }}>
                          ★ {req.servicio_especial === 'polarizado' ? 'Vidrios polarizados' : req.servicio_especial === 'bodega' ? 'Con bodega' : req.servicio_especial}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Instrucciones detalladas o descripción del mandado */}
              {(req.instrucciones_detalladas || req.description) && (
                <div style={{ borderRadius: 16, border: '1px dashed var(--bd)', background: 'var(--sf)', padding: '12px 14px', marginBottom: 18 }}>
                  <div style={{ font: '700 10.5px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--mu)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Icon name="notes" size={14} /> Detalle e Instrucciones
                  </div>
                  <div style={{ font: '500 13px/1.45 Manrope,sans-serif', marginTop: 5, color: 'var(--tx)', whiteSpace: 'pre-line' }}>
                    {req.instrucciones_detalladas || req.description}
                  </div>
                </div>
              )}

              {/* Cifras del pedido */}
              <div style={{ display: 'flex', margin: '4px 0 18px', padding: '14px 0', borderTop: '1px solid var(--bd)', borderBottom: '1px solid var(--bd)' }}>
                {[
                  [t('seguimiento.tarifa'), money(req.price)],
                  ...(req.eta_minutes > 0 && !entregado ? [[t('seguimiento.llegaEn'), `${req.eta_minutes} ${t('comun.minutos')}`]] : []),
                  [t('seguimiento.codigo'), `#${(req.tracking_code || code).slice(0, 6)}`],
                ].map(([k, v], i) => (
                  <div key={k} style={{ flex: 1, paddingLeft: i ? 14 : 0, borderLeft: i ? '1px solid var(--bd)' : 'none' }}>
                    <div style={{ font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--mu)' }}>{k.toUpperCase()}</div>
                    <div className="num" style={{ font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em', marginTop: 4 }}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Dónde va */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 14 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', border: '3px solid #FF5A1F', flex: 'none', marginTop: 5 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--mu)' }}>{t('seguimiento.recogerEn')}</span>
                    <span style={{ display: 'block', font: '700 14px/1.4 Manrope,sans-serif', marginTop: 2 }}>{req.pickup_address}</span>
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 14 }}>
                  <Icon name="flag" size={16} fill style={{ flex: 'none', marginTop: 3 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '700 10px Manrope,sans-serif', letterSpacing: '.1em', color: 'var(--mu)' }}>{t('seguimiento.entregarEn')}</span>
                    <span style={{ display: 'block', font: '700 14px/1.4 Manrope,sans-serif', marginTop: 2 }}>{req.dropoff_address}</span>
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Button variant="soft" onClick={() => window.open(WHATSAPP, '_blank')} icon="chat">{t('seguimiento.ayuda')}</Button>
                <Button onClick={() => router.push('/pedir')} icon="add">{t('seguimiento.pedirOtro')}</Button>
              </div>
            </div>
          </>
        )}
      </div>

      {chat && req && (
        <ChatPedido
          codigo={code} phone={telefono} token={tokenPara(telefono)}
          otro={req.courier_name} telefono={req.courier_phone} acento="#16a34a"
          onClose={() => { setChat(false); recargarChat(); }} onLeidos={recargarChat}
        />
      )}

      {verificando && req && (
        <VerificarTelefono
          telefono={telefono}
          onVerificado={() => { setVerificando(false); setReq((r) => (r ? { ...r, status: 'requested' } : r)); }}
          onCerrar={() => setVerificando(false)}
        />
      )}
    </>
  );
}
