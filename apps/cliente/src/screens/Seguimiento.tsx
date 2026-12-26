import { escucharVivo } from '@domix/api/vivo';
import {
  BUENAVENTURA,
  COBERTURA_BOUNDS,
  calcularRuta,
  clienteCancelarPedido,
  TILE_URL,
  trackServiceRequest,
} from '@domix/api';
import { iniciarPagoServicioWompi, wompiReconciliarTransaccion } from '@domix/api/functions';
import { copFormatter } from '@domix/core';
import { MapaDomix, medirCompra, useDomixFeedback, useRutaViva } from '@domix/ui';
import { useLlamar } from '@domix/ui/llamada';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  Bike,
  Car,
  ClipboardCheck,
  House,
  MessageCircle,
  Package,
  Phone,
  Share2,
  Star,
  UserCheck,
} from 'lucide-react';
import { BarraFlotante } from '../lib/BarraFlotante';
import { ESTADO_PEDIDO, movimiento, pasoPedido, servicio } from '../lib/servicio';
import { useClientSession } from '../lib/ClientSessionProvider';
import { pedidosLocales } from '../lib/pedidoActivo';
import { VerificarCuenta } from '../lib/VerificarCuenta';
import { Ajustes } from '../lib/Ajustes';
import styles from './Seguimiento.module.css';

interface Pedido {
  id: string;
  tracking_code: string;
  status: string;
  eta_minutes: number | null;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number | null;
  pickup_lon: number | null;
  dropoff_lat: number | null;
  dropoff_lon: number | null;
  courier_name: string | null;
  vehicle_plate: string | null;
  vehicle_type: string | null;
  courier_lat: number | null;
  courier_lon: number | null;
  /** Última señal del GPS del repartidor. */
  courier_seen_at: string | null;
  delivery_pin: string | null;
  service_type: string;
  price: number | null;
  turbo: boolean | null;
  description: string | null;
  created_at: string;
}

const PASOS = ['Recibido', 'Asignado', 'Recogido', 'En camino', 'Entregado'];
const ICONOS = [ClipboardCheck, UserCheck, Package, Bike, House];

function titulo(p: Pedido): { h: string; sub: string } {
  switch (p.status) {
    case 'pending_payment':
      return { h: 'Falta tu pago', sub: 'Buscamos domiciliario apenas se apruebe' };
    case 'pending_verification':
      return { h: 'Verifica tu celular', sub: 'Confirma el código para que despachemos tu pedido' };
    case 'requested':
      return { h: 'Buscando domiciliario', sub: 'Te avisamos apenas alguien lo tome' };
    case 'assigned':
      return {
        h: p.eta_minutes ? `Recoge en ${p.eta_minutes} min` : 'Va a recoger',
        sub: p.pickup_address,
      };
    case 'picked_up':
    case 'in_progress':
      return {
        h: p.eta_minutes ? `Llega en ${p.eta_minutes} min` : 'En camino',
        sub: `Hacia ${p.dropoff_address}`,
      };
    case 'delivered':
      return { h: '¡Entregado!', sub: p.dropoff_address };
    case 'cancelled':
      return { h: 'Pedido cancelado', sub: 'Si pagaste en línea, te devolvemos el saldo' };
    default:
      return { h: 'Seguimiento', sub: p.dropoff_address };
  }
}

const punto = (lat?: number | null, lon?: number | null) =>
  lat != null && lon != null ? { lat, lon } : null;

export function Seguimiento() {
  const { toast, openModal } = useDomixFeedback();
  const sesion = useClientSession();
  const llamar = useLlamar();
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'no_existe'>('cargando');
  const [leidoEn, setLeidoEn] = useState(0);
  const [pagado, setPagado] = useState<string | null>(null);

  // Consulta real y refresco cada 4 s mientras el pedido siga abierto.
  useEffect(() => {
    let vivo = true;
    let timer: number | undefined;
    const cargar = async () => {
      const { data, error } = await trackServiceRequest(code);
      if (!vivo) return;
      const fila = (Array.isArray(data) ? data[0] : data) as Pedido | null | undefined;
      if (fila) {
        setPedido(fila);
        setLeidoEn(Date.now());
        setEstado('ok');
        if (!['delivered', 'cancelled'].includes(fila.status)) {
          timer = window.setTimeout(() => void cargar(), 4000);
        }
      } else if (!error) {
        setEstado('no_existe');
      } else {
        timer = window.setTimeout(() => void cargar(), 12000);
      }
    };
    void cargar();
    const callar = escucharVivo([code], () => {
      window.clearTimeout(timer);
      void cargar();
    });
    return () => {
      vivo = false;
      callar();
      window.clearTimeout(timer);
    };
  }, [code]);

  // Al volver de Wompi se pregunta el resultado, por si el aviso automático no llega.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('pago');
    if (!ref) return;
    let vivo = true;
    void (async () => {
      for (let i = 0; i < 8 && vivo; i++) {
        const { data } = await wompiReconciliarTransaccion(ref);
        if (data?.ok && data.estado === 'APPROVED') return setPagado(ref);
        if (data?.estado && ['DECLINED', 'VOIDED', 'ERROR'].includes(data.estado)) return;
        await new Promise((fin) => window.setTimeout(fin, 3000));
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);
  const valor = Number(pedido?.price ?? 0);
  const queServicio = pedido?.service_type ?? '';
  useEffect(() => {
    if (pagado && valor) medirCompra(pagado, valor, queServicio);
  }, [pagado, valor, queServicio]);

  const pagar = async () => {
    if (!pedido?.price) return;
    const { data } = await iniciarPagoServicioWompi(
      localStorage.getItem('domix_cliente_phone') ?? '',
      pedido.id,
      Number(pedido.price),
      pedido.tracking_code,
    );
    if (data?.url) window.location.href = data.url;
    else toast('No pudimos abrir el pago. Ábrelo desde el celular con el que pediste.', 'warn');
  };

  const {
    pickup_lat: aLat,
    pickup_lon: aLon,
    dropoff_lat: bLat,
    dropoff_lon: bLon,
    courier_lat: vLat,
    courier_lon: vLon,
  } = pedido ?? {};
  const origen = useMemo(() => punto(aLat, aLon), [aLat, aLon]);
  const destino = useMemo(() => punto(bLat, bLon), [bLat, bLon]);
  const vivo = useMemo(() => punto(vLat, vLon), [vLat, vLon]);

  // Tramo que se está recorriendo: hacia la recogida y luego hacia la entrega.
  const recogiendo = pedido?.status === 'assigned';
  const enRuta = Boolean(
    vivo && pedido && ['assigned', 'picked_up', 'in_progress'].includes(pedido.status),
  );
  const tramo = useRutaViva(
    enRuta ? vivo : origen,
    enRuta && recogiendo ? origen : destino,
    pedido ? `${code}:${enRuta ? (recogiendo ? 'recoge' : 'entrega') : 'todo'}` : '',
    calcularRuta,
  );
  const minutos = enRuta ? tramo.minutos : null;
  // La señal puede perderse en un túnel o si el celular se bloquea: se dice, no se disimula.
  const callado =
    enRuta && pedido?.courier_seen_at
      ? Math.floor((leidoEn - Date.parse(pedido.courier_seen_at)) / 60000)
      : 0;
  const sinSenal = callado >= 2;

  const handleShare = async () => {
    if (navigator.share) {
      await navigator
        .share({
          title: 'Seguimiento Domix',
          text: `Sigue mi entrega Domix: ${code}`,
          url: window.location.href,
        })
        .catch(() => undefined);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href).catch(() => undefined);
      toast('Enlace de seguimiento copiado.', 'success');
    }
  };

  const t = pedido
    ? titulo(enRuta && minutos ? { ...pedido, eta_minutes: minutos } : pedido)
    : { h: estado === 'no_existe' ? 'No encontramos ese código' : 'Buscando tu envío…', sub: code };
  const idx = pedido ? pasoPedido(pedido.status) : 0;
  const hayRepartidor = Boolean(pedido?.courier_name && idx > 0);
  const enCurso = Boolean(pedido && !['delivered', 'cancelled'].includes(pedido.status));
  const tipo = servicio(pedido?.service_type ?? '');
  const carro =
    (pedido?.service_type ?? '') === 'placa_blanca' ||
    /carro|camioneta|van/i.test(pedido?.vehicle_type ?? '');
  const placa =
    pedido?.vehicle_plate && pedido.vehicle_plate !== 'Por asignar' ? pedido.vehicle_plate : null;
  const hora = (m: number) =>
    new Date(leidoEn + m * 60000).toLocaleTimeString('es-CO', {
      hour: 'numeric',
      minute: '2-digit',
    });

  // Solo quien lo pidió en este celular ve el botón; la base vuelve a comprobarlo.
  const celular = sesion.phone ?? localStorage.getItem('domix_cliente_phone') ?? '';
  const puedeCancelar =
    Boolean(celular) &&
    pedidosLocales().includes(code.toLowerCase()) &&
    ['requested', 'pending_payment', 'pending_verification'].includes(pedido?.status ?? '');
  const cancelar = () =>
    openModal({
      badge: `Pedido ${code}`,
      title: '¿Cancelar el pedido?',
      subtitle:
        pedido?.status === 'pending_payment'
          ? 'Todavía no has pagado. No se cobra nada.'
          : 'Nadie lo ha aceptado todavía. Si ya pagaste, te devolvemos todo a tu Saldo Domix ahora mismo.',
      danger: true,
      confirmLabel: 'Sí, cancelar',
      onConfirm: async () => {
        const { data, error } = await clienteCancelarPedido(code, celular, sesion.deviceToken);
        if (error || !data?.ok)
          throw new Error(data?.error ?? 'No pudimos cancelar. Intenta de nuevo.');
        setPedido((p) => (p ? { ...p, status: 'cancelled' } : p));
        void sesion.refreshWallet();
        toast(
          data.devuelto
            ? `Pedido cancelado. Tienes ${copFormatter(data.devuelto)} en tu Saldo Domix.`
            : 'Pedido cancelado.',
          'success',
        );
      },
    });

  const irA = (parte: string) => () =>
    navigate(`/seguimiento/${encodeURIComponent(code)}/${parte}`);
  const accion =
    pedido?.status === 'pending_payment'
      ? { texto: 'Pagar ahora', onClick: () => void pagar() }
      : pedido?.status === 'delivered'
        ? { texto: 'Calificar', onClick: irA('entregado'), Icono: Star }
        : hayRepartidor && enCurso
          ? { texto: 'Escribirle', onClick: irA('chat'), Icono: MessageCircle }
          : null;

  return (
    <div className={styles.marco}>
      <div className={styles.pantalla}>
        <div className={styles.mapa}>
          <MapaDomix
            tileUrl={TILE_URL}
            center={BUENAVENTURA}
            zoom={14}
            bounds={COBERTURA_BOUNDS}
            origen={origen}
            destino={destino}
            vivo={enRuta ? vivo : null}
            vivoTipo={carro ? 'carro' : 'moto'}
            ruta={tramo.linea}
            seguir
            etiqueta={minutos ? `${minutos} min` : null}
            sinSenal={sinSenal}
            paddingInferior={40}
          />
          <div className={styles.tope}>
            <RouterLink to="/pedidos" aria-label="Volver">
              <ArrowLeft size={20} aria-hidden="true" />
            </RouterLink>
            {enCurso ? (
              <span className={styles.vivo} data-callado={sinSenal || undefined}>
                {sinSenal ? `Señal de hace ${callado} min` : 'En vivo'}
              </span>
            ) : null}
            <Ajustes movil />
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Compartir recorrido"
            >
              <Share2 size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.hoja}>
          <section className={styles.estado} aria-live="polite">
            {pedido ? (
              <div className={styles.chapa}>
                <span data-estado={pedido.status}>
                  {ESTADO_PEDIDO[pedido.status] ?? pedido.status}
                </span>
                <small>{code}</small>
              </div>
            ) : null}
            {pedido ? (
              <img
                src={tipo.icono}
                alt=""
                className={`${styles.vehiculo} ${movimiento(pedido.service_type, enCurso) ?? ''}`}
              />
            ) : null}
            <h1>{t.h}</h1>
            <p>{t.sub}</p>
            {minutos && tramo.km != null ? (
              <dl className={styles.datos}>
                <div>
                  <dt>{recogiendo ? 'Recoge' : 'Llega'}</dt>
                  <dd>{hora(minutos)}</dd>
                </div>
                <div>
                  <dt>Faltan</dt>
                  <dd>{minutos} min</dd>
                </div>
                <div>
                  <dt>Distancia</dt>
                  <dd>
                    {tramo.km < 1
                      ? `${Math.max(10, Math.round(tramo.km * 100) * 10)} m`
                      : `${tramo.km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`}
                  </dd>
                </div>
              </dl>
            ) : null}
            {pedido && pedido.status !== 'cancelled' ? (
              <ol
                className={styles.pasos}
                aria-label={`Paso ${idx + 1} de ${PASOS.length}: ${PASOS[idx]}`}
                style={
                  {
                    '--avance': Math.min(1, (idx + (enRuta ? tramo.hecho : 0)) / 4),
                  } as CSSProperties
                }
              >
                {PASOS.map((p, i) => {
                  const Icono = i === 3 && carro ? Car : ICONOS[i]!;
                  return (
                    <li key={p} data-hecho={i <= idx} data-actual={i === idx && i < 4}>
                      <span>
                        <Icono size={17} aria-hidden="true" />
                      </span>
                      <small>{p}</small>
                    </li>
                  );
                })}
              </ol>
            ) : null}
            {hayRepartidor && pedido ? (
              <div className={styles.persona}>
                <i aria-hidden="true">{(pedido.courier_name ?? 'D').charAt(0)}</i>
                <div>
                  <b>{pedido.courier_name}</b>
                  <span>{placa ? `${carro ? 'Carro' : 'Moto'} · ${placa}` : 'Equipo Domix'}</span>
                </div>
                {enCurso ? (
                  <RouterLink
                    to={`/seguimiento/${encodeURIComponent(code)}/chat`}
                    aria-label={`Escribir a ${pedido.courier_name}`}
                  >
                    <MessageCircle size={20} aria-hidden="true" />
                  </RouterLink>
                ) : null}
                {enCurso && llamar ? (
                  <button
                    type="button"
                    onClick={() => llamar(`P:${code}`, pedido.courier_name)}
                    aria-label={`Llamar a ${pedido.courier_name}`}
                  >
                    <Phone size={19} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>

          {enCurso ? <VerificarCuenta volver={`/seguimiento/${code}`} /> : null}

          {pedido?.delivery_pin && enCurso && pedido.status !== 'pending_payment' ? (
            <section className={styles.pin}>
              <div>
                <b>Tu PIN de entrega</b>
                <span>Díctalo solo con el pedido en la mano</span>
              </div>
              <strong>{pedido.delivery_pin}</strong>
            </section>
          ) : pedido &&
            enCurso &&
            !['pending_payment', 'pending_verification'].includes(pedido.status) ? (
            <section className={styles.pin}>
              <div>
                <b>Tu PIN llegó por WhatsApp</b>
                <span>Confirma tu celular para verlo también aquí</span>
              </div>
            </section>
          ) : null}

          {pedido ? (
            <article className={styles.orden} aria-label={`Orden ${code}`}>
              <header>
                <img src={tipo.icono} alt="" />
                <div>
                  <span>Orden</span>
                  <b>{tipo.nombre}</b>
                </div>
                {pedido.price ? <strong>{copFormatter(Number(pedido.price))}</strong> : null}
              </header>
              <ul className={styles.ruta}>
                <li>
                  <span>Recogemos en</span>
                  <b>{pedido.pickup_address}</b>
                </li>
                <li>
                  <span>Entregamos en</span>
                  <b>{pedido.dropoff_address}</b>
                </li>
              </ul>
              <dl>
                <div>
                  <dt>Creada</dt>
                  <dd>
                    {new Date(pedido.created_at).toLocaleString('es-CO', {
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </dd>
                </div>
                <div>
                  <dt>Placa</dt>
                  <dd>{hayRepartidor && placa ? placa : 'Por asignar'}</dd>
                </div>
                <div>
                  <dt>Entrega</dt>
                  <dd>{pedido.turbo ? 'Turbo' : 'Normal'}</dd>
                </div>
              </dl>
              {pedido.description ? <p>{pedido.description}</p> : null}
            </article>
          ) : null}

          {puedeCancelar ? (
            <button type="button" className={styles.cancelar} onClick={cancelar}>
              Cancelar pedido
            </button>
          ) : null}

          {estado === 'no_existe' ? (
            <section className={styles.nada}>
              <p>Revisa que esté bien escrito, tal como te lo mandamos por mensaje.</p>
              <RouterLink to="/pedidos">Buscar otro código</RouterLink>
            </section>
          ) : null}
        </div>
        <BarraFlotante {...(accion ? { accion } : {})} />
      </div>
    </div>
  );
}
