import { telIntl } from '@domix/core/format';
import { BarraFlotante } from '../lib/BarraFlotante';
import { Volver } from '../lib/Volver';
import { suscribirPush } from '@domix/api/push';
import {
  copFormatter,
  PUNTOS_DOMIX_MIN_CANJE,
  PUNTOS_DOMIX_MONTO_POR_PUNTO,
  PUNTOS_DOMIX_PESOS_POR_PUNTO,
  PUNTOS_DOMIX_VIGENCIA_DIAS,
  valorarPuntosDomixWallet,
} from '@domix/core';
import { InstalarPwa, trackDomixEvent, useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Bike,
  ChevronRight,
  Crown,
  Gift,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Receipt,
  Star,
  Ticket,
} from 'lucide-react';
import { appUrl } from '@domix/core/links';
import { useClientSession } from '../lib/ClientSessionProvider';
import { leerTicketCali } from '../lib/cali';
import styles from './Cuenta.module.css';

export function Cuenta() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const session = useClientSession();
  const balance = session.wallet?.saldo ?? 0;
  const primerBono = session.wallet?.bonosNoLeidos[0];
  // Los puntos aún no tienen backend: se muestran en 0 y el canje queda en espera.
  const puntos = 0;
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
      badge: 'Puntos Domix · 1% cashback',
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
      onConfirm: () => {
        if (!canCanjear) return;
        toast('El canje de puntos se habilita muy pronto.', 'info');
      },
    });
  };

  const openPerfilExtraModal = () => {
    const docActual =
      typeof window === 'undefined' ? '' : (localStorage.getItem('domix_cliente_doc') ?? '');
    const cumpleActual =
      typeof window === 'undefined' ? '' : (localStorage.getItem('domix_cliente_cumple') ?? '');
    openModal({
      badge: 'Beneficios y cumpleaños',
      title: 'Completa tus datos opcionales',
      subtitle:
        'Compártenos tu documento y fecha de cumpleaños para sorpresas, facturación y beneficios en Puntos Domix.',
      fields: [
        {
          name: 'documento',
          label: 'Número de documento / cédula',
          defaultValue: docActual,
          placeholder: 'Ej. 1111222333',
        },
        {
          name: 'cumpleanos',
          label: 'Fecha de cumpleaños',
          type: 'date',
          defaultValue: cumpleActual,
        },
      ],
      confirmLabel: 'Guardar datos',
      onConfirm: (v) => {
        if (v.documento?.trim()) localStorage.setItem('domix_cliente_doc', v.documento.trim());
        if (v.cumpleanos?.trim())
          localStorage.setItem('domix_cliente_cumple', v.cumpleanos.trim());
        toast('¡Gracias! Tus datos quedaron guardados para beneficios.', 'success');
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

  const openRecibosModal = () => {
    openModal({
      badge: 'Historial de movimientos',
      title: 'Tus recibos recientes',
      summaryRows: [
        { label: 'Saldo disponible', value: copFormatter(balance) },
        { label: 'Movimientos', value: 'Tus recibos llegan por WhatsApp' },
      ],
      confirmLabel: 'Cerrar',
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

  const flecha = <ChevronRight size={16} aria-hidden="true" color="#9AA3AE" />;

  return (
    <div className={styles.pantalla}>
      <div>
        <header className={styles.cabeza}>
          <Volver />
          <span className={styles.avatar}>{iniciales}</span>
          <div>
            <h1>{nombre || 'Tu cuenta'}</h1>
            <p>{session.verified ? `${celular} · verificado` : celular}</p>
          </div>
        </header>

        <div className={styles.columnas}>
          <div>
            <div className={styles.banner}>
              <i>
                <Crown size={20} />
              </i>
              <div>
                <small>Saldo Domix</small>
                <b>{copFormatter(balance)}</b>
              </div>
              <em>Cliente</em>
            </div>
            <div className={styles.acciones}>
              <button type="button" onClick={openRecargarModal}>
                <Plus size={19} /> Recargar
              </button>
              <button type="button" onClick={() => navigate('/pedir')}>
                <ArrowUpRight size={19} /> Pagar
              </button>
              <button type="button" onClick={openRecibosModal}>
                <Receipt size={19} /> Recibos
              </button>
            </div>
            {primerBono ? (
              <div className={styles.lista} role="status">
                <button
                  type="button"
                  className={styles.fila}
                  onClick={() => void session.markBonusesRead()}
                >
                  <Gift size={18} />
                  <span>
                    {copFormatter(primerBono.monto)} de regalo · {primerBono.motivo}
                  </span>
                  <b>Gracias</b>
                </button>
              </div>
            ) : null}
          </div>

          <div>
            <nav className={styles.lista} aria-label="Mi cuenta">
              <Link to="/avisos" className={styles.fila}>
                <Bell size={18} /> <span>Notificaciones</span> {flecha}
              </Link>
              {permiso === 'default' ? (
                <button
                  type="button"
                  className={`${styles.fila} ${styles.oro}`}
                  onClick={activarAvisos}
                >
                  <BellRing size={18} /> <span>Activar notificaciones push</span>
                </button>
              ) : null}
              <Link to="/pedidos" className={styles.fila}>
                <Receipt size={18} /> <span>Mis pedidos</span> {flecha}
              </Link>
              <Link to="/cali/ticket" className={styles.fila}>
                <Ticket size={18} /> <span>Mis pases a Cali</span>{' '}
                {ticket ? <b>{ticket.codigo}</b> : flecha}
              </Link>
              <button type="button" className={styles.fila} onClick={openCanjeModal}>
                <Star size={18} /> <span>Puntos Domix</span> <b>{puntos} pts</b>
              </button>
              <button type="button" className={styles.fila} onClick={openPerfilExtraModal}>
                <Gift size={18} /> <span>Cédula y cumpleaños</span> {flecha}
              </button>
              <a href={appUrl('operadores', '/registro')} className={styles.fila}>
                <Bike size={18} /> <span>Trabaja con Domix</span> {flecha}
              </a>
            </nav>
            <InstalarPwa variante="banner" />
            <div className={styles.lista}>
              <a
                href="https://wa.me/573157924906?text=Hola%20Domix%2C%20necesito%20ayuda"
                target="_blank"
                rel="noreferrer"
                className={styles.fila}
              >
                <MessageCircle size={18} color="#1f9d55" /> <span>Centro de ayuda</span> {flecha}
              </a>
              {session.verified ? (
                <button
                  type="button"
                  className={`${styles.fila} ${styles.salir}`}
                  onClick={session.forgetDevice}
                >
                  <LogOut size={18} /> <span>Cerrar sesión</span>
                </button>
              ) : (
                <Link to="/acceso" className={styles.fila}>
                  <LogIn size={18} /> <span>Iniciar sesión</span> {flecha}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <BarraFlotante />
    </div>
  );
}
