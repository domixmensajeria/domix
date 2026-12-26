import { escucharVivo } from '@domix/api/vivo';
import { misViajes, suscribirPush, trackServiceRequest } from '@domix/api';
import { sonar, type Sonido } from '@domix/ui';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Bell } from 'lucide-react';
import { caliTicket } from '@domix/api/rpcs';
import { guardarTicketCali, leerTicketCali, ticketVigente, type TicketCali } from './cali';
import { useClientSession } from './ClientSessionProvider';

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

const LOCALES = 'domix_pedidos_locales';
/** Códigos pedidos desde este celular (los últimos seis). */
export const pedidosLocales = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCALES) ?? '[]') as string[];
  } catch {
    return [];
  }
};

export const recordarPedido = (codigo: string) => {
  try {
    localStorage.setItem(CLAVE, codigo);
    localStorage.setItem(
      LOCALES,
      JSON.stringify([codigo, ...pedidosLocales().filter((c) => c !== codigo)].slice(0, 6)),
    );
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

const SUENA: Record<string, Sonido> = {
  requested: 'listo',
  assigned: 'aviso',
  picked_up: 'camino',
  in_progress: 'camino',
  delivered: 'llegada',
  cancelled: 'aviso',
};

/** Sigue el viaje a Cali comprado en este celular: confirmado, a bordo, en ruta y llegada. */
function useVigilarViaje() {
  useEffect(() => {
    let antes: string | null = null;
    const revisar = async () => {
      const t = leerTicketCali();
      const celular = localStorage.getItem('domix_cliente_phone');
      if (!t || !celular || !ticketVigente() || document.hidden) return;
      const { data } = await caliTicket(t.codigo, celular);
      const r = data as Partial<TicketCali> | null;
      if (!r?.codigo) return;
      const ahora = `${r.estado}|${r.estado_salida}`;
      if (antes && antes !== ahora) {
        sonar(
          r.estado_salida === 'completada'
            ? 'llegada'
            : r.estado === 'abordado' || r.estado_salida === 'en_ruta'
              ? 'camino'
              : 'listo',
        );
        window.dispatchEvent(new CustomEvent('domix-ticket', { detail: r }));
      }
      antes = ahora;
      guardarTicketCali({ ...t, ...r } as TicketCali);
    };
    void revisar();
    const i = window.setInterval(() => void revisar(), 10000);
    const t = leerTicketCali();
    const callar = escucharVivo([t?.codigo ?? 'cali', 'cali'], () => void revisar());
    return () => {
      window.clearInterval(i);
      callar();
    };
  }, []);
}

/** Sigue el pedido abierto desde cualquier pantalla y avisa en cada cambio de estado. */
export function VigilarPedido() {
  const { phone, deviceToken, verified } = useClientSession();
  useVigilarViaje();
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
          if (anterior && anterior !== `${codigo}:${f.status}`) {
            sonar(SUENA[f.status] ?? 'aviso');
            if (!suscritas) void avisar(a);
          }
          anterior = `${codigo}:${f.status}`;
          if (cerrado) localStorage.removeItem(CLAVE);
          publicar(cerrado ? null : a);
        }
      }
      if (vivo) timer = window.setTimeout(() => void cargar(), 6000);
    };
    void cargar();
    const callar = escucharVivo([localStorage.getItem(CLAVE) ?? 'cliente'], () => {
      window.clearTimeout(timer);
      void cargar();
    });
    return () => {
      vivo = false;
      callar();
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

/** Hay un pedido abierto o un viaje a Cali por hacer: enciende el punto de Actividad. */
export function useHayActivo(): boolean {
  return useSyncExternalStore(suscribir, () => Boolean(actual) || ticketVigente());
}
