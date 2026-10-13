'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '../../components/BottomNav';
import { Icon, Row, Pill, Button, Field, EmptyState, Esqueleto } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import VerificarTelefono from '../../components/VerificarTelefono';
import { estadoVerificacion } from '../../lib/verificacion';
import { fetchMyRequests, listDemoRequests, serviceInfo } from '../../lib/services';
import { money } from '../../lib/pricing';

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
  const { client, ready, saveClient } = useClientSession();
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
      setRows(listDemoRequests(client?.phone));
      setLoading(false);
      const t2 = setInterval(() => setRows(listDemoRequests(client?.phone)), 4000);
      return () => clearInterval(t2);
    }
    if (!client?.phone) return setLoading(false);
    estadoVerificacion(client.phone).then((e) => setSinVerificar(e.activa && !e.verificado)).catch(() => {});
    const cargarVivo = () => fetchMyRequests(client.phone).then(setRows).catch(() => {}).finally(() => setLoading(false));
    cargarVivo();
    const t3 = setInterval(cargarVivo, 10000);
    return () => clearInterval(t3);
  }, [ready, client?.phone, isDemo, recarga]);

  const buscar = (e) => {
    e.preventDefault();
    saveClient({ name: client?.name || '', phone });
    setLoading(true);
  };

  const abiertos = rows.filter((r) => !['delivered', 'cancelled'].includes(r.status));

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '10px 0 104px' }}>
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

        {rows.length > 0 && <div style={{ padding: '4px 16px 2px', font: '800 22px Manrope,sans-serif', letterSpacing: '-.03em' }}>Pasados</div>}
        <div style={{ padding: '0 16px' }}>
          {rows.map((r, i) => {
            const info = serviceInfo(r.service_type);
            const clave = CLAVE_ESTADO[r.status] || 'recibido';
            const abierto = !['delivered', 'cancelled'].includes(r.status);
            const fecha = r.created_at ? new Date(r.created_at).toLocaleString('es-CO', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
            return (
              <div
                key={r.id || r.tracking_code}
                onClick={() => router.push(`/seguimiento/${r.tracking_code}`)}
                className="dx-toque"
                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', cursor: 'pointer', borderBottom: i < rows.length - 1 ? '1px solid var(--bd)' : 'none', animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${Math.min(i, 6) * 40}ms both` }}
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

      <BottomNav badges={{ '/pedidos': abiertos.length }} />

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
