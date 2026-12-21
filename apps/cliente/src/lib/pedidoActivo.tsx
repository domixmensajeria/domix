import { misViajes, suscribirPush, trackServiceRequest } from '@domix/api';
import { pide_caja } from '@domix/assets';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { Bell, ChevronRight } from 'lucide-react';
import { leerTicketCali } from './cali';
import { useClientSession } from './ClientSessionProvider';
import styles from './pedidoActivo.module.css';

const CLAVE = 'domix_pedido_activo';

/** [badge, titulo, paso (0..3)] */
const TEXTO: Record<string, [string, string, number]> = {
  pending_payment: ['Pago pendiente', 'Falta confirmar tu pago', 0],
  pending_verification: ['Por verificar', 'Confirma tu celular', 0],
  requested: ['Buscando', 'Asignando domiciliario', 0],
  assigned: ['Asignado', '¡Tu domiciliario va hacia allá!', 1],
  picked_up: ['Recogido', 'Pedido listo y recogido', 2],
  in_progress: ['En camino', 'Va hacia tu destino', 2],
  delivered: ['Entregado', '¡Pedido entregado!', 3],
  cancelled: ['Cancelado', 'Pedido cancelado', 0],
};

const SERVICIO_LABEL: Record<string, string> = {
  domicilio: 'Domicilio',
  mandado: 'Mandado',
  cali: 'Viaje a Cali',
  encomienda_cali: 'Encomienda',
  distribucion_masiva: 'Distribución',
};

function vehiculoDe(tipo?: string | null): string {
  switch (tipo) {
    case 'cali':
    case 'placa_blanca':
      return '/icons-v2/viajes-cali.webp';
    case 'encomienda_cali':
      return pide_caja;
    case 'distribucion_masiva':
      return '/icons-v2/distribucion.webp';
    case 'mandado':
      return '/icons-v2/mandados.webp';
    default:
      return '/icons-v2/domicilios.webp';
  }
}

interface Activo {
  codigo: string;
  estado: string;
  destino: string;
  minutos: number | null;
  servicio?: string | null;
}

let actual: Activo | null = null;
const oyentes = new Set<() => void>();
const publicar = (a: Activo | null) => {
  actual = a;
  oyentes.forEach((f) => f());
};
const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => void oyentes.delete(f);
};

export const recordarPedido = (codigo: string) => {
  try {
    localStorage.setItem(CLAVE, codigo);
  } catch {
    /* sin almacenamiento */
  }
};

async function avisar(a: Activo) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const [, titulo] = TEXTO[a.estado] ?? ['Aviso', 'Tu pedido cambió', 0];
  const opciones = {
    body: `${a.codigo} · ${a.destino}`,
    icon: '/icon-192.png',
    tag: a.codigo,
  };
  if (reg) await reg.showNotification(titulo, opciones);
  else new Notification(titulo, opciones);
}

/** Sigue el pedido abierto desde cualquier pantalla y avisa en cada cambio de estado. */
export function VigilarPedido() {
  const { phone, deviceToken, verified } = useClientSession();
  useEffect(() => {
    let vivo = true;
    let timer: number | undefined;
    let anterior: string | null = null;
    let suscritas = '';
    const cargar = async () => {
      let codigo = localStorage.getItem(CLAVE);
      if (!codigo && verified && phone) {
        const { data } = await misViajes(phone, deviceToken);
        const lista = (Array.isArray(data) ? data : []) as Array<{
          tracking_code: string;
          status: string;
        }>;
        codigo =
          lista.find((v) => !['delivered', 'cancelled'].includes(v.status))?.tracking_code ?? null;
      }
      // Con permiso dado, el servidor avisa aunque la app esté cerrada.
      const refs = [codigo, leerTicketCali()?.codigo].filter((r): r is string => Boolean(r));
      if (refs.length && suscritas !== refs.join() && (await suscribirPush(refs)))
        suscritas = refs.join();
      if (codigo) {
        const { data } = await trackServiceRequest(codigo);
        const f = (Array.isArray(data) ? data[0] : data) as
          | {
              status: string;
              dropoff_address: string;
              eta_minutes: number | null;
              service_type?: string | null;
            }
          | null
          | undefined;
        if (!vivo) return;
        if (f) {
          const a: Activo = {
            codigo,
            estado: f.status,
            destino: f.dropoff_address,
            minutos: f.eta_minutes,
            servicio: f.service_type ?? null,
          };
          const cerrado = f.status === 'delivered' || f.status === 'cancelled';
          if (!suscritas && anterior && anterior !== `${codigo}:${f.status}`) void avisar(a);
          anterior = `${codigo}:${f.status}`;
          if (cerrado) localStorage.removeItem(CLAVE);
          publicar(cerrado ? null : a);
        }
      }
      if (vivo) timer = window.setTimeout(() => void cargar(), 6000);
    };
    void cargar();
    return () => {
      vivo = false;
      window.clearTimeout(timer);
    };
  }, [phone, deviceToken, verified]);
  return null;
}

/** Botón para recibir avisos de un ticket o pedido. */
export function ActivarAvisos({
  codigo,
  className,
  texto = 'Avisarme de mi viaje',
}: {
  codigo: string;
  className?: string;
  texto?: string;
}) {
  const [permiso, setPermiso] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );
  if (permiso !== 'default') return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        void Notification.requestPermission().then((p) => {
          setPermiso(p);
          if (p === 'granted') void suscribirPush([codigo]);
        })
      }
    >
      <Bell size={16} aria-hidden="true" /> {texto}
    </button>
  );
}

/** Tarjeta premium del pedido en curso con vehículo animado y etapas claras. */
export function PedidoActivo() {
  const a = useSyncExternalStore(suscribir, () => actual);
  const { toast } = useDomixFeedback();
  const [permiso, setPermiso] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );
  if (!a) return null;

  const [badge, tituloBase, paso] = TEXTO[a.estado] ?? ['En curso', 'Tu pedido', 0];
  const headline =
    a.minutos && (a.estado === 'in_progress' || a.estado === 'picked_up' || a.estado === 'assigned')
      ? `Llega en ${a.minutos} min`
      : tituloBase;
  const etiqueta = SERVICIO_LABEL[a.servicio ?? ''] ?? 'Pedido';
  const subtitulo = a.destino ? `${etiqueta} a ${a.destino}` : `${etiqueta} · ${a.codigo}`;
  const moviendo = a.estado === 'assigned' || a.estado === 'picked_up' || a.estado === 'in_progress';
  const progreso = `${Math.min(3, Math.max(0, paso)) * 33.333}%`;

  return (
    <div className={styles.tarjeta}>
      <Link to={`/seguimiento/${encodeURIComponent(a.codigo)}`} className={styles.contenido}>
        <div className={styles.izq}>
          <span className={styles.badge}>{badge}</span>
          <b className={styles.titulo}>{headline}</b>
          <span className={styles.sub}>{subtitulo}</span>

          <div className={styles.stepper} aria-hidden="true">
            <span className={styles.lineaFondo} />
            <span className={styles.lineaActiva} style={{ width: progreso }} />
            {[0, 1, 2, 3].map((i) => (
              <i
                key={i}
                className={styles.punto}
                data-on={i <= paso}
                data-actual={i === paso}
              />
            ))}
          </div>
        </div>

        <div className={styles.der}>
          <img
            src={vehiculoDe(a.servicio)}
            alt=""
            className={moviendo ? `${styles.vehiculo} ${styles.enMovimiento}` : styles.vehiculo}
          />
          <span className={styles.flecha} aria-hidden="true">
            <ChevronRight size={16} />
          </span>
        </div>
      </Link>

      {permiso === 'default' ? (
        <button
          type="button"
          className={styles.avisoBtn}
          onClick={() =>
            void Notification.requestPermission().then((p) => {
              setPermiso(p);
              if (p === 'granted') {
                void suscribirPush([a.codigo]);
                toast('Te avisaremos cuando tu domiciliario vaya en camino.', 'success');
              }
            })
          }
        >
          <Bell size={14} aria-hidden="true" /> Activar avisos en vivo
        </button>
      ) : null}
    </div>
  );
}
