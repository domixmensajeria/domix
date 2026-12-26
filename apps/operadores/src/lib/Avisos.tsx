import { suscribirPush } from '@domix/api/push';
import { sonar, useDomixFeedback } from '@domix/ui';
import { BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';
import s from './Avisos.module.css';
import { useCourierSession } from './CourierSessionProvider';

const esIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
const permiso = () => ('Notification' in window ? Notification.permission : 'no');

/**
 * Avisos de pedidos nuevos. Mientras no estén activos se ve esta tarjeta: sin ellos el conductor
 * solo se entera con la app abierta.
 */
export function Avisos() {
  const { session } = useCourierSession();
  const { toast } = useDomixFeedback();
  const [estado, setEstado] = useState(permiso);
  const [registrado, setRegistrado] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const token = session?.token;

  useEffect(() => {
    if (estado !== 'granted' || !token) return;
    let vivo = true;
    void suscribirPush([], token).then((ok) => vivo && setRegistrado(ok));
    return () => {
      vivo = false;
    };
  }, [estado, token]);

  if (!token || (estado === 'granted' && registrado !== false)) return null;

  const activar = async () => {
    setOcupado(true);
    const p = 'Notification' in window ? await Notification.requestPermission() : 'no';
    setEstado(p);
    if (p === 'granted') {
      const ok = await suscribirPush([], token);
      setRegistrado(ok);
      if (ok) {
        sonar('listo');
        toast('Listo. Te avisamos aunque la app esté cerrada.', 'success');
      } else
        toast('No pudimos registrar este celular. Revisa tu internet e intenta otra vez.', 'warn');
    }
    setOcupado(false);
  };
  const texto =
    estado === 'no' && esIos() && !instalada()
      ? 'En iPhone: toca Compartir, luego «Agregar a inicio», y abre Domix desde ese ícono.'
      : estado === 'no'
        ? 'Este navegador no permite avisos. Abre Domix en Chrome.'
        : estado === 'denied'
          ? 'Están bloqueados. Toca el candado junto a la dirección, entra a Permisos y activa Notificaciones.'
          : 'Te suena cada pedido nuevo, aunque la app esté cerrada.';
  return (
    <section className={s.tarjeta}>
      <BellRing size={24} aria-hidden="true" />
      <div>
        <b>Activa los avisos</b>
        <p>{texto}</p>
      </div>
      {estado === 'default' || estado === 'granted' ? (
        <button type="button" disabled={ocupado} onClick={() => void activar()}>
          {ocupado ? 'Un momento…' : 'Activar'}
        </button>
      ) : null}
    </section>
  );
}
