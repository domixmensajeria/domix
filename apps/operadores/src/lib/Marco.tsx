import { domix_logo_blanco } from '@domix/assets';
import { ArrowLeft, Box, BusFront, CalendarPlus, House, Package, User, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useCourierSession } from './CourierSessionProvider';
import { Guia } from './Guia';
import s from './app.module.css';

const REPARTIDOR = [
  { a: '/home', n: 'Inicio', I: House },
  { a: '/home/entrega', n: 'Servicio', I: Package },
  { a: '/ganancias', n: 'Ganancias', I: Wallet },
  { a: '/cuenta', n: 'Cuenta', I: User },
];
const PLACA = [
  { a: '/cali', n: 'Mi viaje', I: BusFront },
  { a: '/cali/programar', n: 'Programar', I: CalendarPlus },
  { a: '/cali/encomienda', n: 'Carga', I: Box },
  { a: '/cali/liquidacion', n: 'Pagos', I: Wallet },
  { a: '/cuenta', n: 'Cuenta', I: User },
];

/** Marco de la app: menú flotante en celular, barra lateral en pantallas grandes y guía la primera vez. */
export function Marco({
  children,
  menu = true,
  aviso,
}: {
  children: ReactNode;
  menu?: boolean;
  aviso?: string;
}) {
  const { pathname } = useLocation();
  const { session, vehicleRole } = useCourierSession();
  const placa = pathname.startsWith('/cali') || vehicleRole === 'placa_blanca';
  return (
    <div className={s.app} data-menu={menu || undefined}>
      {children}
      {menu ? (
        <nav aria-label="Principal" className={s.menu}>
          <img
            src={domix_logo_blanco}
            alt="Domix Mensajería y Logística"
            width="900"
            height="616"
          />
          {(placa ? PLACA : REPARTIDOR).map(({ a, n, I }) => (
            <Link key={a} to={a} aria-label={n} aria-current={pathname === a ? 'page' : undefined}>
              <I size={21} strokeWidth={1.9} aria-hidden="true" />
              <span>{n}</span>
              {aviso === a && pathname !== a ? <i aria-label="Pendiente" /> : null}
            </Link>
          ))}
          <div className={s.yo}>
            <div>
              <b>{session?.firstName ?? 'Conductor'}</b>
              <small>{placa ? 'Placa blanca' : 'Repartidor Domix'}</small>
            </div>
          </div>
        </nav>
      ) : null}
      <Guia tipo={placa ? 'placa' : 'repartidor'} />
    </div>
  );
}

export function Volver({ a }: { a: string }) {
  return (
    <Link to={a} aria-label="Volver" className={s.redondo}>
      <ArrowLeft size={21} aria-hidden="true" />
    </Link>
  );
}

/** Foto a todo el ancho con una frase y lo siguiente que conviene hacer. */
export function Portada({
  foto,
  foco = '50% 24%',
  titulo,
  texto,
  children,
  alto = false,
}: {
  foto: string;
  foco?: string;
  titulo: string;
  texto?: string;
  children?: ReactNode;
  alto?: boolean;
}) {
  return (
    <section className={`${s.foto} ${s.portada}`} style={alto ? { minHeight: '62dvh' } : undefined}>
      <img src={`/fotos/${foto}.webp`} alt="" style={{ objectPosition: foco }} />
      <h1 className={s.titulo}>{titulo}</h1>
      {texto ? <p>{texto}</p> : null}
      {children}
    </section>
  );
}
