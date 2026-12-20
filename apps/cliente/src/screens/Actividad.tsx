import { misViajes } from '@domix/api';
import { copFormatter } from '@domix/core';
import { useEffect, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowRight, ChevronRight, Search } from 'lucide-react';
import { BarraFlotante } from '../lib/BarraFlotante';
import { horaCorta, leerTicketCali } from '../lib/cali';
import { useClientSession } from '../lib/ClientSessionProvider';
import { ESTADO_PEDIDO, pasoPedido, rutaDeCodigo, servicio } from '../lib/servicio';
import { Volver } from '../lib/Volver';
import styles from './Actividad.module.css';

interface Viaje {
  id: string;
  tracking_code: string;
  service_type: string;
  status: string;
  price: number;
  pickup_address: string;
  dropoff_address: string;
  created_at: string;
}

const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export function Actividad() {
  const { phone, deviceToken, verified } = useClientSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'curso' | 'anteriores'>('curso');
  const [codigo, setCodigo] = useState('');
  const [viajes, setViajes] = useState<Viaje[] | null>(null);
  const [error, setError] = useState(false);
  const [ahora] = useState(() => Date.now());
  const [ticket] = useState(leerTicketCali);

  useEffect(() => {
    if (!verified || !phone) return;
    let vivo = true;
    const cargar = () =>
      void misViajes(phone, deviceToken).then(({ data, error: e }) => {
        if (!vivo) return;
        setError(Boolean(e));
        setViajes(Array.isArray(data) ? (data as Viaje[]) : []);
      });
    cargar();
    const t = window.setInterval(cargar, 15000);
    return () => {
      vivo = false;
      window.clearInterval(t);
    };
  }, [phone, deviceToken, verified]);

  const lista = verified ? viajes : [];
  const abiertos = (lista ?? []).filter((v) => !['delivered', 'cancelled'].includes(v.status));
  const pasados = (lista ?? []).filter((v) => v.status === 'delivered');
  // El ticket a Cali sigue "en curso" hasta seis horas después de la salida.
  const vigente =
    ticket && ticket.estado !== 'cancelada' && new Date(ticket.hora).getTime() + 6 * 3600000 > ahora
      ? ticket
      : null;
  const sinNada = lista && (tab === 'curso' ? !vigente && !abiertos.length : !pasados.length);

  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    if (codigo.trim()) navigate(rutaDeCodigo(codigo));
  };

  return (
    <div className={styles.pantalla}>
      <main className={styles.contenido}>
        <Volver />
        <h1>Tus envíos</h1>
        <form onSubmit={rastrear} className={styles.buscar}>
          <Search size={19} aria-hidden="true" />
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Rastrea con tu código"
            aria-label="Código del pedido o ticket"
            autoCapitalize="none"
          />
          <button type="submit" aria-label="Rastrear" disabled={!codigo.trim()}>
            <ArrowRight size={19} aria-hidden="true" />
          </button>
        </form>
        <div role="group" aria-label="Filtro" className={styles.filtro}>
          <button type="button" aria-pressed={tab === 'curso'} onClick={() => setTab('curso')}>
            En curso
          </button>
          <button
            type="button"
            aria-pressed={tab === 'anteriores'}
            onClick={() => setTab('anteriores')}
          >
            Anteriores
          </button>
        </div>

        {error ? (
          <p className={styles.nota}>
            No pudimos actualizar tus envíos. Reintentamos en unos segundos.
          </p>
        ) : null}
        {lista === null ? <p className={styles.nota}>Cargando tus envíos…</p> : null}

        {tab === 'curso' && (vigente || abiertos.length) ? (
          <div className={styles.tarjetas}>
            {vigente ? (
              <RouterLink to="/cali/ticket" className={styles.viaje}>
                <div>
                  <span>{vigente.origen}</span>
                  <b>{horaCorta(vigente.hora)}</b>
                </div>
                <img src={servicio('placa_blanca').icono} alt="" />
                <div>
                  <span>{vigente.destino}</span>
                  <b>Puesto {vigente.puesto}</b>
                </div>
                <small>
                  {new Date(vigente.hora).toLocaleDateString('es-CO', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                  <em>Ver mi pase</em>
                </small>
              </RouterLink>
            ) : null}
            {abiertos.map((v) => {
              const s = servicio(v.service_type);
              const paso = pasoPedido(v.status);
              return (
                <RouterLink
                  key={v.id}
                  to={`/seguimiento/${v.tracking_code}`}
                  className={styles.tarjeta}
                >
                  <div className={styles.cabeza}>
                    <div>
                      <span data-activo={paso > 0}>{ESTADO_PEDIDO[v.status] ?? v.status}</span>
                      <b>{s.nombre}</b>
                    </div>
                    <img src={s.icono} alt="" />
                  </div>
                  <div className={styles.avance} aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <i key={i} data-on={i <= paso} data-actual={i === paso} />
                    ))}
                  </div>
                  <ul>
                    <li>{v.pickup_address}</li>
                    <li>{v.dropoff_address}</li>
                  </ul>
                  <footer>
                    <span>{v.tracking_code}</span>
                    <strong>{copFormatter(v.price)}</strong>
                  </footer>
                </RouterLink>
              );
            })}
          </div>
        ) : null}

        {tab === 'anteriores' && pasados.length ? (
          <div className={styles.historial}>
            {pasados.map((v) => {
              const s = servicio(v.service_type);
              return (
                <RouterLink key={v.id} to={`/seguimiento/${v.tracking_code}`}>
                  <img src={s.icono} alt="" />
                  <div>
                    <b>{v.dropoff_address}</b>
                    <span>
                      {s.nombre} · {fechaCorta(v.created_at)}
                    </span>
                  </div>
                  <strong>{copFormatter(v.price)}</strong>
                  <ChevronRight size={18} aria-hidden="true" />
                </RouterLink>
              );
            })}
          </div>
        ) : null}

        {sinNada ? (
          <section className={styles.vacio}>
            <img src="/intro/en-casa.webp" alt="" />
            <div>
              <h2>
                {!verified
                  ? 'Tus envíos en un solo lugar'
                  : tab === 'curso'
                    ? 'Nada en camino'
                    : 'Aún no hay entregas'}
              </h2>
              <p>
                {verified
                  ? 'Pide algo y lo sigues aquí, en vivo.'
                  : 'Verifica tu celular para ver tu historial, o rastrea con tu código.'}
              </p>
              <RouterLink to={verified ? '/pedir' : '/acceso'}>
                {verified ? 'Pedir ahora' : 'Verificar mi celular'}
              </RouterLink>
            </div>
          </section>
        ) : null}
      </main>
      <BarraFlotante />
    </div>
  );
}
