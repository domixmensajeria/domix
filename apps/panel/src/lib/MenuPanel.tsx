import { domix_logo_blanco } from '@domix/assets';
import {
  Banknote,
  Boxes,
  BusFront,
  ClipboardCheck,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import s from './MenuPanel.module.css';
import { usePanelAuth } from './PanelAuthProvider';
import { getPanelBadges, usePanelStore } from './panelStore';

const ROL = { admin: 'Super admin', coordinador: 'Coordinador', despachador: 'Despachador' };
interface Opcion {
  a: string;
  n: string;
  I: LucideIcon;
  admin?: boolean;
  aviso?: 'liveOrders' | 'unreadInbox' | 'pendingApplicants';
}
const OPCIONES: Opcion[] = [
  { a: '/', n: 'Inicio', I: LayoutDashboard },
  { a: '/pedidos', n: 'Pedidos', I: Package, aviso: 'liveOrders' },
  { a: '/soporte', n: 'Soporte', I: LifeBuoy },
  { a: '/empresas', n: 'Empresas', I: Warehouse },
  { a: '/cali', n: 'Viajes a Cali', I: BusFront },
  { a: '/masiva', n: 'Entrega masiva', I: Boxes },
  { a: '/bandeja', n: 'WhatsApp', I: MessageCircle, aviso: 'unreadInbox' },
  { a: '/solicitudes', n: 'Conductores', I: ClipboardCheck, aviso: 'pendingApplicants' },
  { a: '/opiniones', n: 'Opiniones', I: Star },
  { a: '/correos', n: 'Correos', I: Mail },
  { a: '/pagos', n: 'Pagos', I: Banknote, admin: true },
  { a: '/despacho', n: 'Tarifas', I: Gauge, admin: true },
  { a: '/avisos', n: 'Avisos y PIN', I: KeyRound, admin: true },
  { a: '/equipo', n: 'Equipo', I: Users, admin: true },
  { a: '/datos', n: 'Datos personales', I: ShieldCheck, admin: true },
];

/** Un solo menú para todo el panel: al lado en computador y flotando abajo en celular. */
export function MenuPanel() {
  const { pathname } = useLocation();
  const { session, role, logout } = usePanelAuth();
  const avisos = getPanelBadges(usePanelStore());
  const lista = useRef<HTMLElement | null>(null);
  useEffect(() => {
    lista.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [pathname]);
  return (
    <div className={s.menu}>
      <img src={domix_logo_blanco} alt="Domix" className={s.logo} />
      <nav aria-label="Principal" ref={lista}>
        {OPCIONES.filter((o) => !o.admin || role === 'admin').map(({ a, n, I, aviso }) => {
          const aqui = a === '/' ? pathname === '/' : pathname.startsWith(a);
          const k = aviso ? avisos[aviso] : 0;
          return (
            <Link key={a} to={a} aria-current={aqui ? 'page' : undefined}>
              <I size={19} strokeWidth={1.8} aria-hidden="true" />
              <span>{n}</span>
              {k > 0 ? <i aria-label={`${k} pendientes`}>{k}</i> : null}
            </Link>
          );
        })}
      </nav>
      <div className={s.yo}>
        <div>
          <b>{session?.firstName ?? 'Equipo Domix'}</b>
          <small>{ROL[role]}</small>
        </div>
        <button type="button" onClick={logout} aria-label="Salir">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
