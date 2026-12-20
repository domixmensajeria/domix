import { misViajes, suscribirPush, trackServiceRequest } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { Bell, Bike, ChevronRight } from 'lucide-react';
import { leerTicketCali } from './cali';
import { useClientSession } from './ClientSessionProvider';
import styles from './pedidoActivo.module.css';

const CLAVE = 'domix_pedido_activo';
const TEXTO: Record<string, [string, number]> = {
  pending_payment: ['Falta tu pago', 0],
  pending_verification: ['Verifica tu celular para despachar', 0],
  requested: ['Buscando domiciliario', 0],
  assigned: ['Tu domiciliario va a recoger', 1],
  picked_up: ['Pedido recogido', 2],
  in_progress: ['Va en camino', 3],
  delivered: ['¡Entregado!', 4],
  cancelled: ['Pedido cancelado', 0],
};

interface Activo {
  codigo: string;
  estado: string;
  destino: string;
  minutos: number | null;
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
  const titulo = TEXTO[a.estado]?.[0] ?? 'Tu pedido cambió';
  const opciones = { body: `${a.codigo} · ${a.destino}`, icon: '/icon-192.png', tag: a.codigo };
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
          | { status: string; dropoff_address: string; eta_minutes: number | null }
          | null
          | undefined;
        if (!vivo) return;
        if (f) {
          const a = {
            codigo,
            estado: f.status,
            destino: f.dropoff_address,
            minutos: f.eta_minutes,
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

/** Tarjeta del pedido en curso para el inicio. */
export function PedidoActivo() {
  const a = useSyncExternalStore(suscribir, () => actual);
  const { toast } = useDomixFeedback();
  const [permiso, setPermiso] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );
  if (!a) return null;
  const [titulo, paso] = TEXTO[a.estado] ?? ['Tu pedido', 0];
  return (
    <div className={styles.tarjeta}>
      <Link to={`/seguimiento/${encodeURIComponent(a.codigo)}`}>
        <span className={styles.icono}>
          <Bike size={20} aria-hidden="true" />
        </span>
        <span className={styles.texto}>
          <b>{titulo}</b>
          <small>
            {a.codigo}
            {a.minutos && paso > 1 ? ` · ${a.minutos} min aprox.` : ''}
          </small>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </Link>
      <div className={styles.barra} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} data-on={i <= paso} data-actual={i === paso} />
        ))}
      </div>
      {permiso === 'default' ? (
        <button
          type="button"
          onClick={() =>
            void Notification.requestPermission().then((p) => {
              setPermiso(p);
              if (p === 'granted') {
                void suscribirPush([a.codigo]);
                toast('Te avisaremos en cada cambio de tu pedido.', 'success');
              }
            })
          }
        >
          <Bell size={14} aria-hidden="true" /> Activar avisos de este pedido
        </button>
      ) : null}
    </div>
  );
}
