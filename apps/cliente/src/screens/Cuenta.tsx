import { telIntl } from '@domix/core/format';
import { BarraFlotante } from '../lib/BarraFlotante';
import { Ajustes } from '../lib/Ajustes';
import { img_d1b9d809 } from '@domix/assets';
import { suscribirPush } from '@domix/api/push';
import {
  copFormatter,
  PUNTOS_DOMIX_MIN_CANJE,
  PUNTOS_DOMIX_MONTO_POR_PUNTO,
  PUNTOS_DOMIX_PESOS_POR_PUNTO,
  PUNTOS_DOMIX_VIGENCIA_DIAS,
  valorarPuntosDomixWallet,
} from '@domix/core';
import { activarSonido, sonar, sonidoActivo, trackDomixEvent, useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Bike,
  ChevronRight,
  Eye,
  EyeOff,
  Gift,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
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
  const balance = session.wallet?.saldo ?? 0;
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

  const openRecargarModal = () => {
    openModal({
      badge: 'Recarga instantánea segura',
      title: 'Recargar saldo Domix',
      subtitle: 'Úsalo con un toque en domicilios, mandados o reservas a Cali.',
      summaryRows: [{ label: 'Saldo actual', value: copFormatter(balance) }],
      fields: [
        {
          name: 'monto',
          label: 'Monto a recargar (COP)',
          type: 'number',
          defaultValue: '20000',
          required: true,
        },
        {
          name: 'metodo',
          label: 'Medio de pago',
          type: 'select',
          defaultValue: 'Nequi / PSE',
          options: [
            { value: 'Nequi / PSE', label: 'Pasarela segura · Nequi, PSE o Bancolombia' },
            { value: 'Tarjeta', label: 'Tarjeta débito o crédito' },
          ],
        },
      ],
      confirmLabel: 'Ir a pasarela de pagos',
      onConfirm: async (v) => {
        const monto = Math.max(10000, Number(v.monto) || 20000);
        trackDomixEvent({
          eventName: 'InitiateCheckout',
          value: monto,
          currency: 'COP',
          metadata: { wompi_flow: 'cliente_wallet', metodo: v.metodo || 'Nequi / PSE' },
        });
        if (!session.verified) {
          toast('Verifica tu celular para recargar.', 'info');
          navigate('/acceso');
          return;
        }
        const url = await session.startWalletTopup(monto, nombre || 'Cliente Domix');
        if (!url) {
          toast('No pudimos abrir la pasarela de pagos. Intenta en unos minutos.', 'warn');
          return;
        }
        toast(`Abriendo pasarela de pagos por ${copFormatter(monto)}…`, 'success');
        window.location.href = url;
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

  const flecha = <ChevronRight size={16} aria-hidden="true" />;
  const [oculto, setOculto] = useState(() => localStorage.getItem('domix_saldo_oculto') === '1');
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
        <Ajustes />
      </header>

      <div className={styles.columnas}>
        <div>
          <section className={styles.saldo}>
            <span>
              Saldo Domix
              <button
                type="button"
                aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}
                onClick={() => {
                  localStorage.setItem('domix_saldo_oculto', oculto ? '0' : '1');
                  setOculto(!oculto);
                }}
              >
                {oculto ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
            <b>{oculto ? '$ • • • • •' : copFormatter(balance)}</b>
            <img src={img_d1b9d809} alt="" />
            <div>
              <button type="button" onClick={openRecargarModal}>
                <Plus size={17} aria-hidden="true" /> Recargar
              </button>
              <button type="button" onClick={() => navigate('/pedir')}>
                <ArrowUpRight size={17} aria-hidden="true" /> Usar
              </button>
            </div>
          </section>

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
          <nav className={styles.lista} aria-label="Mi cuenta">
            <Link to="/pedidos" className={styles.fila}>
              <i data-t="crema">
                <Receipt size={18} />
              </i>
              <span>Mis pedidos</span> {flecha}
            </Link>
            <Link to="/cali/ticket" className={styles.fila}>
              <i data-t="cielo">
                <Ticket size={18} />
              </i>
              <span>Mis tiquetes</span> {flecha}
            </Link>
            <button type="button" className={styles.fila} onClick={openPerfilExtraModal}>
              <i data-t="rosa">
                <Gift size={18} />
              </i>
              <span>Mi cumpleaños</span> {flecha}
            </button>
          </nav>
          <div className={styles.lista}>
            {permiso === 'default' ? (
              <button type="button" className={styles.fila} onClick={activarAvisos}>
                <i data-t="verde">
                  <BellRing size={18} />
                </i>
                <span>Activar avisos</span> {flecha}
              </button>
            ) : (
              <Link to="/avisos" className={styles.fila}>
                <i data-t="verde">
                  <Bell size={18} />
                </i>
                <span>Avisos</span> {flecha}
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
              <i data-t="verde">{suena ? <Volume2 size={18} /> : <VolumeX size={18} />}</i>
              <span>Sonidos</span>
              <s data-on={suena || undefined} />
            </button>
          </div>
          <div className={styles.lista}>
            <a
              href="https://wa.me/573157924906?text=Hola%20Domix%2C%20necesito%20ayuda"
              target="_blank"
              rel="noreferrer"
              className={styles.fila}
            >
              <i data-t="crema">
                <MessageCircle size={18} />
              </i>
              <span>Ayuda por WhatsApp</span> {flecha}
            </a>
            <Link to="/legal" className={styles.fila}>
              <i data-t="rosa">
                <ShieldCheck size={18} />
              </i>
              <span>Legal y mis datos</span> {flecha}
            </Link>
            <a href={appUrl('operadores', '/registro')} className={styles.fila}>
              <i data-t="cielo">
                <Bike size={18} />
              </i>
              <span>Trabaja con Domix</span> {flecha}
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
