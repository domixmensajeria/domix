'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, Row, Pill, Button, Field, EmptyState, Esqueleto } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import VerificarTelefono from '../../components/VerificarTelefono';
import { estadoVerificacion } from '../../lib/verificacion';
import { fetchMyRequests, listDemoRequests, serviceInfo } from '../../lib/services';
import { money } from '../../lib/pricing';
import MapView from '../../components/MapView';
import { routeBetween, BUENAVENTURA } from '../../lib/geo';

const TONO = {
  pending_verification: 'amber',
  requested: 'default',
  assigned: 'navy',
  picked_up: 'navy',
  in_progress: 'navy',
  delivered: 'green',
  cancelled: 'red',
};

const CLAVE_ESTADO = {
  requested: 'recibido',
  assigned: 'asignado',
  picked_up: 'recogido',
  in_progress: 'enCamino',
  delivered: 'entregado',
  cancelled: 'cancelado',
};

export default function ActividadPage() {
  const router = useRouter();
  const { client, ready, saveClient, setPendientes: setGlobalPendientes } = useClientSession();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [sinVerificar, setSinVerificar] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!ready) return;
    if (isDemo) {
      const demoRows = listDemoRequests(client?.phone);
      setRows(demoRows);
      setGlobalPendientes?.(demoRows.filter((r) => !['delivered', 'cancelled'].includes(r.status)).length);
      setLoading(false);
      const t2 = setInterval(() => {
        const dr = listDemoRequests(client?.phone);
        setRows(dr);
        setGlobalPendientes?.(dr.filter((r) => !['delivered', 'cancelled'].includes(r.status)).length);
      }, 4000);
      return () => clearInterval(t2);
    }
    if (!client?.phone) return setLoading(false);
    estadoVerificacion(client.phone).then((e) => setSinVerificar(e.activa && !e.verificado)).catch(() => {});
    const cargarVivo = () =>
      fetchMyRequests(client.phone)
        .then((r) => {
          setRows(r);
          setGlobalPendientes?.(r.filter((x) => !['delivered', 'cancelled'].includes(x.status)).length);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    cargarVivo();
    const t3 = setInterval(cargarVivo, 10000);
    return () => clearInterval(t3);
  }, [ready, client?.phone, isDemo, recarga, setGlobalPendientes]);

  const buscar = (e) => {
    e.preventDefault();
    saveClient({ name: client?.name || '', phone });
    setLoading(true);
  };

  const ultimo = rows[0] || null;
  const [rutaUltimo, setRutaUltimo] = useState([]);
  useEffect(() => {
    let vivo = true;
    setRutaUltimo([]);
    if (ultimo?.pickup_lat != null && ultimo?.dropoff_lat != null) {
      routeBetween({ lat: ultimo.pickup_lat, lon: ultimo.pickup_lon }, { lat: ultimo.dropoff_lat, lon: ultimo.dropoff_lon })
        .then((r) => { if (vivo) setRutaUltimo(r.coords || []); }).catch(() => {});
    }
    return () => { vivo = false; };
  }, [ultimo?.tracking_code, ultimo?.pickup_lat, ultimo?.dropoff_lat]);

  const abiertos = rows.filter((r) => !['delivered', 'cancelled'].includes(r.status));

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: 'max(14px, env(safe-area-inset-top, 0px)) 0 calc(96px + env(safe-area-inset-bottom, 0px))' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 4px', animation: 'dxSube .34s cubic-bezier(.2,.8,.2,1) both' }}>
          <div style={{ font: '800 26px Manrope,sans-serif', letterSpacing: '-.035em' }}>{t('actividad.titulo')}</div>
        </div>
        <div style={{ padding: '0 16px 20px', font: '500 13px Manrope,sans-serif', color: 'var(--mu)' }}>
          {t('actividad.subtitulo')}
        </div>

        {/* Sin celular no hay nada que buscar. No es registro: es la única
            forma de encontrar los pedidos de alguien que nunca creó cuenta. */}
        {ready && !client?.phone && !isDemo && (
          <div style={{ padding: '0 16px' }}>
            <div style={{ borderRadius: 18, background: 'var(--sf)', padding: 19 }}>
              <div style={{ font: '700 15px Manrope,sans-serif', marginBottom: 5 }}>{t('actividad.consulta')}</div>
              <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginBottom: 15 }}>
                {t('actividad.consultaTexto')}
              </div>
              <form onSubmit={buscar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Field required icon="call" type="tel" placeholder="315 792 4906" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Button type="submit" icon="search">{t('actividad.verPedidos')}</Button>
              </form>
            </div>
          </div>
        )}

        {/* Siluetas mientras carga: la espera se siente más corta que
            frente a una pantalla vacía. */}
        {sinVerificar && client?.phone && !isDemo && (
          <div style={{ padding: '0 16px 16px' }}>
            <div style={{ borderRadius: 18, background: 'var(--navyS)', padding: 17, display: 'flex', gap: 13, alignItems: 'center' }}>
              <Icon name="verified_user" size={26} fill color="var(--navy)" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: '800 14px Manrope,sans-serif', color: 'var(--navy)' }}>Verifica tu celular</div>
                <div style={{ font: '500 12px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
                  Con un código SMS recuperas todo tu historial en este dispositivo.
                </div>
              </div>
              <Button full={false} onClick={() => setVerificando(true)} style={{ height: 38, padding: '0 14px', fontSize: 12.5 }}>Verificar</Button>
            </div>
          </div>
        )}

        {loading && client?.phone && (
          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 9 }}>
            {[0, 1, 2].map((i) => <Esqueleto key={i} h={72} r={14} />)}
          </div>
        )}

        {!loading && client?.phone && rows.length === 0 && (
          <EmptyState
            icon="receipt_long"
            title={t('actividad.vacioTitulo')}
            body={t('actividad.vacioTexto')}
            action={<Button full={false} icon="add" onClick={() => router.push('/pedir')}>{t('actividad.pedirAlgo')}</Button>}
          />
        )}

        {ultimo && (() => {
          const info = serviceInfo(ultimo.service_type);
          const abierto = !['delivered', 'cancelled'].includes(ultimo.status);
          const fecha = ultimo.created_at ? new Date(ultimo.created_at).toLocaleString('es-CO', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
          const clave = CLAVE_ESTADO[ultimo.status] || 'recibido';
          return (
            <div style={{ padding: '4px 16px 8px' }}>
              <div style={{ font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em', marginBottom: 12 }}>{abierto ? 'En curso' : 'Último viaje'}</div>
              <div style={{ borderRadius: 22, border: '1px solid var(--bd2)', padding: 12, animation: 'dxSube .34s cubic-bezier(.2,.8,.2,1) both' }}>
                <div style={{ position: 'relative', height: 168, borderRadius: 14, overflow: 'hidden', background: 'var(--sf)' }}>
                  <MapView
                    height={168} center={BUENAVENTURA}
                    pickup={ultimo.pickup_lat != null ? { lat: ultimo.pickup_lat, lon: ultimo.pickup_lon } : null}
                    dropoff={ultimo.dropoff_lat != null ? { lat: ultimo.dropoff_lat, lon: ultimo.dropoff_lon } : null}
                    route={rutaUltimo} interactive={false}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '800 20px/1.2 Manrope,sans-serif', letterSpacing: '-.03em' }}>{(ultimo.dropoff_address || '').split(',')[0] || t(`servicios.${ultimo.service_type}`)}</div>
                    <div style={{ font: '500 13.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 3 }}>{fecha}</div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={info.img} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: 'contain', flex: 'none' }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '12px 0', padding: '12px 0', borderTop: '1px solid var(--bd)', borderBottom: '1px solid var(--bd)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, font: '600 13px Manrope,sans-serif' }}>
                    <span style={{ width: 11, height: 11, borderRadius: '50%', border: '3px solid #FF5A1F', flex: 'none' }} />
                    <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ultimo.pickup_address}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, font: '600 13px Manrope,sans-serif' }}>
                    <Icon name="flag" size={14} fill />
                    <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ultimo.dropoff_address}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 14 }}>
                  <Pill tone={TONO[ultimo.status]}>{ultimo.status === 'pending_verification' ? 'Por verificar' : t(`actividad.${clave}`)}</Pill>
                  <Pill icon="payments">{money(ultimo.price)} · efectivo</Pill>
                  {ultimo.distance_km > 0 && <Pill icon="near_me">{Number(ultimo.distance_km).toFixed(1)} km{ultimo.eta_minutes ? ` · ${ultimo.eta_minutes} min` : ''}</Pill>}
                  {ultimo.turbo && <Pill icon="bolt" tone="navy">Turbo</Pill>}
                  {ultimo.courier_name && <Pill icon="person">{ultimo.courier_name}</Pill>}
                </div>

                <div style={{ display: 'flex', gap: 9 }}>
                  <button type="button" onClick={() => router.push(`/seguimiento/${ultimo.tracking_code}`)} className="dx-toque" style={{ flex: 1, height: 46, borderRadius: 99, background: 'var(--inv)', color: 'var(--invtx)', font: '800 14px Manrope,sans-serif' }}>
                    {abierto ? 'Seguir mi pedido' : 'Ver detalle'}
                  </button>
                  <button type="button" onClick={() => router.push(`/pedir?tipo=${ultimo.service_type}`)} className="dx-toque" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: 1, height: 46, borderRadius: 99, background: 'var(--sf)', color: 'var(--tx)', font: '800 14px Manrope,sans-serif' }}>
                    <Icon name="refresh" size={17} /> Repetir
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {rows.length > 1 && <div style={{ padding: '18px 16px 2px', font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em' }}>Anteriores</div>}
        <div style={{ padding: '0 16px' }}>
          {rows.slice(1).map((r, i) => {
            const info = serviceInfo(r.service_type);
            const clave = CLAVE_ESTADO[r.status] || 'recibido';
            const abierto = !['delivered', 'cancelled'].includes(r.status);
            const fecha = r.created_at ? new Date(r.created_at).toLocaleString('es-CO', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
            return (
              <div
                key={r.id || r.tracking_code}
                onClick={() => router.push(`/seguimiento/${r.tracking_code}`)}
                className="dx-toque"
                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', cursor: 'pointer', borderBottom: i < rows.length - 2 ? '1px solid var(--bd)' : 'none', animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${Math.min(i, 6) * 40}ms both` }}
              >
                <span style={{ width: 64, height: 64, borderRadius: 14, background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={info.img} alt="" width={50} height={50} style={{ width: 50, height: 50, objectFit: 'contain' }} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: '800 15.5px Manrope,sans-serif', letterSpacing: '-.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(r.dropoff_address || '').split(',')[0] || t(`servicios.${r.service_type}`)}</span>
                  <span style={{ display: 'block', font: '500 12.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{fecha} · {money(r.price)}</span>
                  {abierto && <span style={{ display: 'inline-block', marginTop: 6 }}><Pill tone={TONO[r.status]}>{r.status === 'pending_verification' ? 'Por verificar' : t(`actividad.${clave}`)}</Pill></span>}
                </span>
                {!abierto && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); router.push(`/pedir?tipo=${r.service_type}`); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, height: 38, padding: '0 14px', borderRadius: 99, background: 'var(--sf)', font: '700 13px Manrope,sans-serif', flex: 'none', color: 'var(--tx)' }}
                  >
                    <Icon name="refresh" size={16} /> Repetir
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {verificando && (
        <VerificarTelefono
          telefono={client.phone}
          titulo="Recupera tu historial"
          subtitulo="Verifica este celular y verás todos tus viajes también en este dispositivo."
          onVerificado={() => { setVerificando(false); setSinVerificar(false); setRecarga((n) => n + 1); }}
          onCerrar={() => setVerificando(false)}
        />
      )}
    </>
  );
}
