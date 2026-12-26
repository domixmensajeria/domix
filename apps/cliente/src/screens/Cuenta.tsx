import { telIntl } from '@domix/core/format';
import { BarraFlotante } from '../lib/BarraFlotante';
import { Ajustes } from '../lib/Ajustes';
import { TarjetaSaldo } from '../lib/TarjetaSaldo';
import { LogosPago } from '@domix/ui/medios';
import { suscribirPush } from '@domix/api/push';
import {
  copFormatter,
  PUNTOS_DOMIX_MIN_CANJE,
  PUNTOS_DOMIX_MONTO_POR_PUNTO,
  PUNTOS_DOMIX_PESOS_POR_PUNTO,
  PUNTOS_DOMIX_VIGENCIA_DIAS,
  valorarPuntosDomixWallet,
} from '@domix/core';
import { activarSonido, sonar, sonidoActivo, useDomixFeedback } from '@domix/ui';
import { clienteNovedades } from '@domix/api/rpcs';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Bell,
  BellRing,
  Bike,
  ChevronRight,
  Gift,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Receipt,
  Star,
  Ticket,
  Volume2,
  VolumeX,
  ShieldCheck,
} from 'lucide-react';
import { appUrl } from '@domix/core/links';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useBeneficios } from '../lib/useBeneficios';
import { leerTicketCali } from '../lib/cali';
import styles from './Cuenta.module.css';

export function Cuenta() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const session = useClientSession();
  const primerBono = session.wallet?.bonosNoLeidos[0];
  const beneficios = useBeneficios();
  const { puntos } = beneficios;
  const nombre =
    (typeof window !== 'undefined' && localStorage.getItem('domix_cliente_nombre')) || '';
  const iniciales =
    nombre
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '··';

  const openCanjeModal = () => {
    const min = PUNTOS_DOMIX_MIN_CANJE;
    const canCanjear = puntos >= min;
    const bonoCop = valorarPuntosDomixWallet(puntos);
    const minCop = valorarPuntosDomixWallet(min);
    openModal({
      badge: 'Puntos Domix',
      title: canCanjear ? 'Canjear puntos a tu Wallet' : `Te faltan ${min - puntos} puntos`,
      subtitle: `Ganas 1 punto por cada ${copFormatter(PUNTOS_DOMIX_MONTO_POR_PUNTO)} consumidos. Cada punto vale ${copFormatter(PUNTOS_DOMIX_PESOS_POR_PUNTO)} en Saldo Domix y vence a los ${PUNTOS_DOMIX_VIGENCIA_DIAS} días.`,
      summaryRows: [
        { label: 'Puntos disponibles', value: `${puntos} pts` },
        { label: 'Equivalente en Saldo Domix', value: copFormatter(bonoCop) },
        { label: 'Mínimo para redimir', value: `${min} pts (${copFormatter(minCop)})` },
        { label: 'Vigencia de puntos', value: `${PUNTOS_DOMIX_VIGENCIA_DIAS} días` },
      ],
      confirmLabel: canCanjear
        ? `Abonar ${copFormatter(bonoCop)} a mi Wallet`
        : 'Seguir acumulando',
      onConfirm: async () => {
        if (!canCanjear) return;
        const motivo = await beneficios.canjear(puntos);
        if (motivo) throw new Error(motivo);
        toast(`${copFormatter(bonoCop)} ya están en tu Saldo Domix.`, 'success');
      },
    });
  };

  const openPerfilExtraModal = () => {
    if (!beneficios.verificado) {
      navigate('/acceso');
      return;
    }
    openModal({
      badge: 'Opcional',
      title: '¿Cuándo cumples años?',
      subtitle: 'Solo lo usamos para darte un beneficio ese día. Puedes borrarlo cuando quieras.',
      fields: [
        {
          name: 'cumpleanos',
          label: 'Fecha de cumpleaños',
          type: 'date',
        },
      ],
      confirmLabel: 'Guardar datos',
      onConfirm: async (v) => {
        const motivo = await beneficios.guardar('', v.cumpleanos ?? '');
        if (motivo) throw new Error(motivo);
        toast('Guardamos tus datos.', 'success');
      },
    });
  };

  const [permiso, setPermiso] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );
  const ticket = leerTicketCali();
  const celular = session.phone ? telIntl(session.phone) : 'Sin ingresar';

  const activarAvisos = () =>
    void Notification.requestPermission().then((r) => {
      setPermiso(r);
      if (r !== 'granted') return;
      if (ticket) void suscribirPush([ticket.codigo]);
      toast('Avisos activados en este dispositivo.', 'success');
    });

  // Consejos y novedades por correo: solo con permiso, y se apagan aquí mismo.
  const [novedades, setNovedades] = useState<{ correo: string; activo: boolean } | null>(null);
  const telefono = session.verified ? session.phone : null;
  useEffect(() => {
    if (!telefono) return;
    let vivo = true;
    void clienteNovedades(telefono).then(({ data }) => {
      if (vivo && data?.ok) setNovedades({ correo: data.correo ?? '', activo: !!data.activo });
    });
    return () => {
      vivo = false;
    };
  }, [telefono]);
  const cambiarNovedades = () => {
    if (!telefono || !novedades) return;
    const guardar = async (correo: string, activo: boolean) => {
      const { data } = await clienteNovedades(telefono, correo, activo);
      if (!data?.ok) throw new Error(data?.error ?? 'No pudimos guardarlo. Intenta de nuevo.');
      setNovedades({ correo: data.correo ?? correo, activo: !!data.activo });
      toast(activo ? 'Listo. Te escribimos pocas veces.' : 'No te enviaremos más.', 'success');
    };
    if (novedades.activo)
      return void guardar(novedades.correo, false).catch((e: Error) => toast(e.message, 'warn'));
    openModal({
      badge: 'Opcional',
      title: 'Consejos y novedades',
      subtitle: 'Viajes, envíos y cómo ahorrar. Lo apagas cuando quieras.',
      fields: [
        { name: 'correo', label: 'Tu correo', type: 'email', defaultValue: novedades.correo },
      ],
      confirmLabel: 'Recibir correos',
      onConfirm: (v) => guardar((v.correo ?? '').trim(), true),
    });
  };

  const flecha = <ChevronRight size={16} aria-hidden="true" />;
  const [suena, setSuena] = useState(sonidoActivo);
  const meta = PUNTOS_DOMIX_MIN_CANJE;

  return (
    <div className={styles.pantalla}>
      <header className={styles.cabeza}>
        <span className={styles.avatar} data-ok={session.verified || undefined}>
          {iniciales}
        </span>
        <div>
          <h1>{nombre || 'Tu cuenta'}</h1>
          <p>{celular}</p>
        </div>
        <Ajustes movil />
      </header>

      <div className={styles.columnas}>
        <div>
          <TarjetaSaldo />

          <Link to="/recargar" className={styles.medios}>
            <span>
              <b>Medios de pago</b>
              <small>Pagas por una pasarela segura</small>
            </span>
            <LogosPago ancho={36} />
          </Link>

          {primerBono ? (
            <button
              type="button"
              className={styles.regalo}
              onClick={() => void session.markBonusesRead()}
            >
              <Gift size={20} aria-hidden="true" />
              <span>
                <b>{copFormatter(primerBono.monto)} de regalo</b>
                <small>{primerBono.motivo}</small>
              </span>
              <em>Gracias</em>
            </button>
          ) : null}

          <button type="button" className={styles.puntos} onClick={openCanjeModal}>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="27" />
              <circle
                cx="32"
                cy="32"
                r="27"
                pathLength={100}
                strokeDasharray={`${Math.min(100, (puntos / meta) * 100)} 100`}
              />
            </svg>
            <Star size={20} aria-hidden="true" />
            <span>
              <b>{puntos} puntos</b>
              <small>
                {puntos >= meta
                  ? `Valen ${copFormatter(valorarPuntosDomixWallet(puntos))}`
                  : `Te faltan ${meta - puntos} para canjear`}
              </small>
            </span>
            <em>{puntos >= meta ? 'Canjear' : 'Ver'}</em>
          </button>
        </div>

        <div>
          <h2 className={styles.grupo}>Mi actividad</h2>
          <nav className={styles.lista} aria-label="Mi cuenta">
            <Link to="/pedidos" className={styles.fila}>
              <i className="dx-icono-oro">
                <Receipt size={18} />
              </i>
              <span>
                <b>Mis pedidos</b>
                <small>Sigue uno o repítelo</small>
              </span>{' '}
              {flecha}
            </Link>
            <Link to="/cali/ticket" className={styles.fila}>
              <i className="dx-icono-verde">
                <Ticket size={18} />
              </i>
              <span>
                <b>Mis tiquetes</b>
                <small>Tus viajes a Cali</small>
              </span>{' '}
              {flecha}
            </Link>
            <button type="button" className={styles.fila} onClick={openPerfilExtraModal}>
              <i className="dx-icono-naranja">
                <Gift size={18} />
              </i>
              <span>
                <b>Mi cumpleaños</b>
                <small>Recibe un beneficio ese día</small>
              </span>{' '}
              {flecha}
            </button>
          </nav>
          <h2 className={styles.grupo}>Preferencias</h2>
          <div className={styles.lista}>
            {permiso === 'default' ? (
              <button type="button" className={styles.fila} onClick={activarAvisos}>
                <i className="dx-icono-verde">
                  <BellRing size={18} />
                </i>
                <span>
                  <b>Activar avisos</b>
                  <small>Te contamos cómo va tu pedido</small>
                </span>{' '}
                {flecha}
              </button>
            ) : (
              <Link to="/avisos" className={styles.fila}>
                <i className="dx-icono-verde">
                  <Bell size={18} />
                </i>
                <span>
                  <b>Avisos</b>
                  <small>Novedades de tus pedidos</small>
                </span>{' '}
                {flecha}
              </Link>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={suena}
              className={styles.fila}
              onClick={() => {
                activarSonido(!suena);
                setSuena(!suena);
                if (!suena) sonar('listo');
              }}
            >
              <i className="dx-icono-verde">
                {suena ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </i>
              <span>
                <b>Sonidos</b>
                <small>Al tocar y al llegar un aviso</small>
              </span>
              <s data-on={suena || undefined} />
            </button>
            {novedades ? (
              <button
                type="button"
                role="switch"
                aria-checked={novedades.activo}
                className={styles.fila}
                onClick={cambiarNovedades}
              >
                <i className="dx-icono-oro">
                  <Mail size={18} />
                </i>
                <span>
                  <b>Novedades por correo</b>
                  <small>
                    {novedades.activo ? novedades.correo : 'Consejos para viajar, enviar y ahorrar'}
                  </small>
                </span>
                <s data-on={novedades.activo || undefined} />
              </button>
            ) : null}
          </div>
          <h2 className={styles.grupo}>Ayuda</h2>
          <div className={styles.lista}>
            <Link to="/soporte" className={styles.fila}>
              <i className="dx-icono-oro">
                <MessageCircle size={18} />
              </i>
              <span>
                <b>Soporte</b>
                <small>Escríbenos y sigue tu caso</small>
              </span>{' '}
              {flecha}
            </Link>
            <Link to="/legal" className={styles.fila}>
              <i className="dx-icono-naranja">
                <ShieldCheck size={18} />
              </i>
              <span>
                <b>Legal y mis datos</b>
                <small>Términos, permisos y tus datos</small>
              </span>{' '}
              {flecha}
            </Link>
            <a href={appUrl('operadores', '/registro')} className={styles.fila}>
              <i className="dx-icono-verde">
                <Bike size={18} />
              </i>
              <span>
                <b>Trabaja con Domix</b>
                <small>En moto o placa blanca</small>
              </span>{' '}
              {flecha}
            </a>
          </div>
          {session.verified ? (
            <button type="button" className={styles.salir} onClick={session.forgetDevice}>
              <LogOut size={16} aria-hidden="true" /> Cerrar sesión
            </button>
          ) : null}
        </div>
      </div>
      <BarraFlotante
        {...(session.verified
          ? {}
          : {
              accion: { texto: 'Iniciar sesión', onClick: () => navigate('/acceso'), Icono: LogIn },
            })}
      />
    </div>
  );
}
