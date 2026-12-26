import { clienteWalletEstado, misViajes, suscribirPush } from '@domix/api';
import { copFormatter, normTel } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { img_c26a806b, pide_carro } from '@domix/assets';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Bell, BellRing } from 'lucide-react';
import { BarraFlotante } from '../lib/BarraFlotante';
import { horaCorta, leerTicketCali } from '../lib/cali';
import { useClientSession } from '../lib/ClientSessionProvider';
import { ESTADO_PEDIDO, servicio } from '../lib/servicio';
import { Volver } from '../lib/Volver';
import { Ajustes } from '../lib/Ajustes';
import styles from './Avisos.module.css';

interface Aviso {
  id: string;
  icono: string;
  titulo: string;
  texto: string;
  fecha: string;
  a: string;
}

type Viaje = {
  id: string;
  tracking_code: string;
  service_type: string;
  status: string;
  dropoff_address: string;
  created_at: string;
};
type Movimiento = { id: string; monto: number; motivo: string | null; created_at: string };

const cuando = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
};

/** Avisos reales: pedidos, movimientos del saldo y el viaje a Cali guardado. */
export function Avisos() {
  const { phone, deviceToken, verified } = useClientSession();
  const { toast } = useDomixFeedback();
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [permiso, setPermiso] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );

  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      const lista: Aviso[] = [];
      const t = leerTicketCali();
      if (t) {
        lista.push({
          id: t.codigo,
          icono: pide_carro,
          titulo: `Viaje a ${t.destino}, puesto ${t.puesto}`,
          texto: `Sale ${new Date(t.hora).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} a las ${horaCorta(t.hora)}`,
          fecha: (t as { creado?: string }).creado ?? t.hora,
          a: '/cali/ticket',
        });
      }
      if (verified && phone) {
        const [v, w] = await Promise.all([
          misViajes(phone, deviceToken),
          clienteWalletEstado(normTel(phone)),
        ]);
        for (const x of (Array.isArray(v.data) ? v.data : []) as Viaje[]) {
          const s = servicio(x.service_type);
          lista.push({
            id: x.id,
            icono: s.icono,
            titulo: `${s.nombre}: ${(ESTADO_PEDIDO[x.status] ?? x.status).toLowerCase()}`,
            texto: x.dropoff_address,
            fecha: x.created_at,
            a: `/seguimiento/${x.tracking_code}`,
          });
        }
        for (const m of (w.data as { movimientos?: Movimiento[] } | null)?.movimientos ?? []) {
          lista.push({
            id: m.id,
            icono: img_c26a806b,
            titulo: `${m.monto >= 0 ? 'Entraron' : 'Usaste'} ${copFormatter(Math.abs(Number(m.monto)))}`,
            texto: m.motivo ?? 'Movimiento de tu saldo',
            fecha: m.created_at,
            a: '/cuenta',
          });
        }
      }
      if (vivo) setAvisos(lista.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 30));
    };
    void cargar();
    return () => {
      vivo = false;
    };
  }, [phone, deviceToken, verified]);

  const activar = async () => {
    const p = await Notification.requestPermission();
    setPermiso(p);
    if (p !== 'granted') return;
    const refs = (avisos ?? [])
      .map((x) => x.a.split('/seguimiento/')[1])
      .filter((x): x is string => Boolean(x))
      .slice(0, 5);
    const ticket = leerTicketCali()?.codigo;
    if (ticket) refs.push(ticket);
    if (refs.length) await suscribirPush(refs);
    toast('Listo. Te avisaremos en este celular.', 'success');
  };

  return (
    <div className={styles.pantalla}>
      <Ajustes movil esquina />
      <main className={styles.contenido}>
        <Volver />
        <h1>Avisos</h1>

        <section className={styles.canal} data-activo={permiso === 'granted'}>
          {permiso === 'granted' ? (
            <BellRing size={24} aria-hidden="true" />
          ) : (
            <Bell size={24} aria-hidden="true" />
          )}
          <div>
            <b>{permiso === 'granted' ? 'Avisos activados' : 'Entérate al instante'}</b>
            <p>
              {permiso === 'granted'
                ? 'Te contamos cada cambio, aunque la app esté cerrada.'
                : permiso === 'denied'
                  ? 'Este navegador los tiene bloqueados. Actívalos en los permisos del sitio.'
                  : 'Cuando asignen tu envío, vaya en camino y llegue.'}
            </p>
          </div>
          {permiso === 'default' ? (
            <button type="button" onClick={() => void activar()}>
              Activar
            </button>
          ) : null}
        </section>

        {avisos === null ? <p className={styles.nota}>Cargando tus avisos…</p> : null}
        {avisos?.length ? (
          <ul className={styles.lista}>
            {avisos.map((x) => (
              <li key={x.id}>
                <RouterLink to={x.a}>
                  <img src={x.icono} alt="" />
                  <div>
                    <b>{x.titulo}</b>
                    <span>{x.texto}</span>
                  </div>
                  <time dateTime={x.fecha}>{cuando(x.fecha)}</time>
                </RouterLink>
              </li>
            ))}
          </ul>
        ) : null}
        {avisos && !avisos.length ? (
          <p className={styles.nota}>
            {verified ? (
              'Todo tranquilo. Aquí verás tus envíos y los movimientos de tu saldo.'
            ) : (
              <>
                <RouterLink to="/acceso">Verifica tu celular</RouterLink> para ver aquí tus envíos y
                tu saldo.
              </>
            )}
          </p>
        ) : null}
      </main>
      <BarraFlotante />
    </div>
  );
}
