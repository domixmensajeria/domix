import { caliMisTickets, misViajes, trackServiceRequest } from '@domix/api';
import { ico_viajes } from '@domix/assets';
import { copFormatter } from '@domix/core';
import { ArrowRight, Bell, ChevronRight, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import {
  faltan,
  horaCorta,
  leerTicketCali,
  ticketVigente,
  useAhora,
  type TicketCali,
} from '../lib/cali';
import { useClientSession } from '../lib/ClientSessionProvider';
import { pedidosLocales } from '../lib/pedidoActivo';
import { ESTADO_PEDIDO, movimiento, pasoPedido, rutaDeCodigo, servicio } from '../lib/servicio';
import { Ajustes } from '../lib/Ajustes';
import styles from './Actividad.module.css';

interface Viaje {
  id: string;
  tracking_code: string;
  service_type: string;
  status: string;
  price: number | null;
  pickup_address: string;
  dropoff_address: string;
  created_at: string;
  eta_minutes?: number | null;
}

const corta = (d: string) => d.split(',')[0] ?? d;
const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
const TONO: Record<string, string> = {
  mandado: 'verde',
  mensajeria: 'cielo',
  encomienda: 'cielo',
  masiva: 'rosa',
};

/** Todo lo que pasó y lo que viene: tiempos, dinero y en qué va cada cosa. */
export function Actividad() {
  const { phone, deviceToken, verified } = useClientSession();
  const navigate = useNavigate();
  const ahora = useAhora(15000);
  const [codigo, setCodigo] = useState('');
  const [viajes, setViajes] = useState<Viaje[] | null>(null);
  const [tickets, setTickets] = useState<TicketCali[]>(() => {
    const t = leerTicketCali();
    return t ? [t] : [];
  });

  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      let lista: Viaje[] = [];
      if (verified && phone) {
        const [v, t] = await Promise.all([
          misViajes(phone, deviceToken),
          caliMisTickets(phone, deviceToken),
        ]);
        if (Array.isArray(v.data)) lista = v.data as Viaje[];
        if (vivo && Array.isArray(t.data) && t.data.length) setTickets(t.data as TicketCali[]);
      } else {
        // Sin cuenta también se ve lo que se pidió desde este celular.
        const r = await Promise.all(pedidosLocales().map((c) => trackServiceRequest(c)));
        lista = r.flatMap(({ data }) => {
          const f = (Array.isArray(data) ? data[0] : data) as Viaje | null | undefined;
          return f ? [f] : [];
        });
      }
      if (vivo) setViajes(lista);
    };
    void cargar();
    const i = window.setInterval(() => void cargar(), 15000);
    return () => {
      vivo = false;
      window.clearInterval(i);
    };
  }, [phone, deviceToken, verified]);

  const abiertos = (viajes ?? []).filter((v) => !['delivered', 'cancelled'].includes(v.status));
  const pasados = (viajes ?? []).filter((v) => v.status === 'delivered');
  const porViajar = tickets.filter((t) => ticketVigente(t));
  const viajados = tickets.filter((t) => t.estado !== 'cancelada' && !ticketVigente(t));
  const gastado = pasados.reduce((t, v) => t + Number(v.price ?? 0), 0);
  const nada =
    viajes !== null && !abiertos.length && !pasados.length && !porViajar.length && !viajados.length;

  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    if (codigo.trim()) navigate(rutaDeCodigo(codigo));
  };

  return (
    <div className={styles.pantalla}>
      <header className={styles.cabeza}>
        <h1>Actividad</h1>
        <Ajustes movil />
        <Link to="/avisos" aria-label="Avisos">
          <Bell size={19} aria-hidden="true" />
        </Link>
      </header>
      <form onSubmit={rastrear} className={styles.buscar}>
        <Search size={18} aria-hidden="true" />
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Rastrea con un código"
          aria-label="Código del pedido o tiquete"
          autoCapitalize="none"
        />
        <button type="submit" aria-label="Rastrear" disabled={!codigo.trim()}>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>

      {viajes === null ? (
        <div className={styles.curso} aria-label="Cargando">
          <div className={`cargando ${styles.hueco}`} />
          <div className={`cargando ${styles.hueco}`} />
        </div>
      ) : null}

      {porViajar.length || abiertos.length ? (
        <section className={styles.curso}>
          {porViajar.map((t) => {
            const f = new Date(t.hora).getTime() - ahora;
            return (
              <Link
                key={t.codigo}
                to={`/cali/ticket?codigo=${t.codigo}`}
                className={styles.tarjeta}
                data-tono="noche"
              >
                <span className={styles.chapa}>
                  {t.estado === 'por_verificar'
                    ? 'Falta el abono'
                    : t.estado === 'abordado'
                      ? 'En viaje'
                      : f > 0
                        ? `Sale en ${faltan(f)}`
                        : 'Es hora'}
                </span>
                <b className={styles.titulo}>
                  {t.origen} a {t.destino}
                </b>
                <dl>
                  <div>
                    <dt>{fecha(t.hora)}</dt>
                    <dd>{horaCorta(t.hora)}</dd>
                  </div>
                  <div>
                    <dt>Puesto</dt>
                    <dd>{t.puesto}</dd>
                  </div>
                  <div>
                    <dt>Al subir</dt>
                    <dd>{copFormatter(Number(t.saldo ?? 0))}</dd>
                  </div>
                </dl>
                <img src={ico_viajes} alt="" className="en-carro" />
              </Link>
            );
          })}
          {abiertos.map((v) => {
            const s = servicio(v.service_type);
            const paso = pasoPedido(v.status);
            return (
              <Link
                key={v.id}
                to={`/seguimiento/${v.tracking_code}`}
                className={styles.tarjeta}
                data-tono={TONO[v.service_type] ?? 'crema'}
              >
                <span className={styles.chapa}>{ESTADO_PEDIDO[v.status] ?? v.status}</span>
                <b className={styles.titulo}>
                  {paso > 0 && v.eta_minutes ? `Llega en ${v.eta_minutes} min` : s.nombre}
                </b>
                <div className={styles.avance} role="img" aria-label={`Paso ${paso + 1} de 5`}>
                  <s style={{ width: `${paso * 25}%` }} />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <i
                      key={i}
                      data-on={i <= paso || undefined}
                      data-actual={i === paso || undefined}
                    />
                  ))}
                </div>
                <dl>
                  <div>
                    <dt>De</dt>
                    <dd>{corta(v.pickup_address)}</dd>
                  </div>
                  <div>
                    <dt>A</dt>
                    <dd>{corta(v.dropoff_address)}</dd>
                  </div>
                </dl>
                <p>
                  <span translate="no">{v.tracking_code}</span>
                  <b>{copFormatter(Number(v.price ?? 0))}</b>
                </p>
                <img src={s.icono} alt="" className={movimiento(v.service_type)} />
              </Link>
            );
          })}
        </section>
      ) : null}

      {pasados.length || viajados.length ? (
        <section className={styles.historial}>
          <h2>
            Anteriores {pasados.length ? <small>{copFormatter(gastado)} en total</small> : null}
          </h2>
          {viajados.map((t) => (
            <Link key={t.codigo} to={`/cali/ticket?codigo=${t.codigo}`}>
              <i>
                <img src={ico_viajes} alt="" />
              </i>
              <span>
                <b>
                  {t.origen} a {t.destino}
                </b>
                <small>{fecha(t.hora)}</small>
              </span>
              <strong>{copFormatter(t.precio)}</strong>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          ))}
          {pasados.map((v) => {
            const s = servicio(v.service_type);
            return (
              <Link key={v.id} to={`/seguimiento/${v.tracking_code}`}>
                <i>
                  <img src={s.icono} alt="" />
                </i>
                <span>
                  <b>{corta(v.dropoff_address)}</b>
                  <small>
                    {s.nombre}, {fecha(v.created_at)}
                  </small>
                </span>
                <strong>{copFormatter(Number(v.price ?? 0))}</strong>
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            );
          })}
        </section>
      ) : null}

      {nada ? (
        <section className={styles.vacio}>
          <img src="/intro/en-casa.webp" alt="" />
          <h2>Nada en camino</h2>
          <p>
            {verified
              ? 'Pide algo y lo sigues aquí, en vivo.'
              : 'Entra con tu celular para ver tu historial.'}
          </p>
          {verified ? null : <Link to="/acceso">Entrar</Link>}
        </section>
      ) : null}
      <BarraFlotante />
    </div>
  );
}
