import { domix_logo_blanco } from '@domix/assets';
import { sonar } from '@domix/ui';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Cable,
  CalendarClock,
  CarFront,
  House,
  LifeBuoy,
  Package,
  PackagePlus,
  Truck,
  User,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useCourierSession } from './CourierSessionProvider';
import { alta } from './Escena';
import { Guia } from './Guia';
import s from './app.module.css';

interface Opcion {
  a: string;
  n: string;
  I: LucideIcon;
  /** Solo en la barra lateral de pantallas grandes: en el celular van tres íconos. */
  grande?: boolean;
}
const REPARTIDOR: Opcion[] = [
  { a: '/home', n: 'Inicio', I: House },
  { a: '/home/entrega', n: 'Servicio', I: Package, grande: true },
  { a: '/ganancias', n: 'Ganancias', I: Wallet },
  { a: '/soporte', n: 'Soporte', I: LifeBuoy, grande: true },
  { a: '/cuenta', n: 'Cuenta', I: User },
];
const PLACA: Opcion[] = [
  { a: '/cali', n: 'Mi viaje', I: CarFront },
  { a: '/cali/programar', n: 'Turnos', I: CalendarClock, grande: true },
  { a: '/envios', n: 'Envíos', I: Box },
  { a: '/cali/liquidacion', n: 'Pagos', I: Wallet },
  { a: '/soporte', n: 'Soporte', I: LifeBuoy, grande: true },
  { a: '/cuenta', n: 'Cuenta', I: User },
];

const EMPRESA: Opcion[] = [
  { a: '/empresa', n: 'Inicio', I: House },
  { a: '/empresa/inventario', n: 'Inventario', I: Warehouse },
  { a: '/empresa/cajas', n: 'Llevar a bodega', I: PackagePlus, grande: true },
  { a: '/empresa/envios', n: 'Envíos', I: Truck },
  { a: '/empresa/conexion', n: 'Conexiones', I: Cable, grande: true },
  { a: '/soporte', n: 'Soporte', I: LifeBuoy, grande: true },
];

export interface AccionMarco {
  texto: string;
  onClick: () => void;
  disabled?: boolean;
  I?: LucideIcon;
  /** Apagar, retirar… va sin color para no competir. */
  suave?: boolean;
}

/** Marco de la app: tres íconos y el botón de lo que toca hacer; barra lateral en pantallas grandes. */
export function Marco({
  children,
  menu = true,
  accion,
}: {
  children: ReactNode;
  menu?: boolean;
  accion?: AccionMarco | null;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { session, vehicleRole } = useCourierSession();
  const empresa = session?.role === 'empresa';
  const placa = pathname.startsWith('/cali') || vehicleRole === 'placa_blanca';
  const c: AccionMarco =
    accion ??
    (empresa
      ? { texto: 'Crear envío', onClick: () => navigate('/empresa/envios/nuevo'), I: Truck }
      : placa
        ? { texto: 'Tomar turno', onClick: () => navigate('/cali/programar'), I: CalendarClock }
        : { texto: 'Ver pedidos', onClick: () => navigate('/home'), I: Package });
  const Icono = c.I ?? ArrowRight;
  // La foto solo se baja donde hay barra lateral.
  const [ancho] = useState(() => window.matchMedia('(min-width: 960px)').matches);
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
          {(empresa ? EMPRESA : placa ? PLACA : REPARTIDOR).map(({ a, n, I, grande }) => (
            <Link
              key={a}
              to={a}
              aria-label={n}
              data-grande={grande || undefined}
              aria-current={
                pathname === a ||
                (a !== '/empresa' && a.startsWith('/empresa') && pathname.startsWith(a)) ||
                (a === '/envios' && placa && /^\/(home|cali\/encomienda)/.test(pathname))
                  ? 'page'
                  : undefined
              }
            >
              <I size={21} strokeWidth={1.9} aria-hidden="true" />
              <span>{n}</span>
            </Link>
          ))}
          <button
            type="button"
            className={s.accion}
            disabled={c.disabled}
            data-suave={c.suave || undefined}
            onClick={() => {
              sonar('toque');
              c.onClick();
            }}
          >
            <span>{c.texto}</span>
            <Icono size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
          {ancho ? (
            <div className={s.vista} aria-hidden="true">
              <img
                src={
                  empresa ? '/fotos/bodega.webp' : placa ? '/fotos/van.webp' : '/fotos/reparto.webp'
                }
                alt=""
                style={{ objectPosition: empresa ? '50% 14%' : placa ? '50% 60%' : '50% 24%' }}
              />
            </div>
          ) : null}
          <div className={s.yo}>
            <div>
              <b>{session?.firstName ?? 'Conductor'}</b>
              <small>{empresa ? 'Empresa' : placa ? 'Placa blanca' : 'Repartidor Domix'}</small>
            </div>
          </div>
        </nav>
      ) : null}
      {empresa ? null : <Guia tipo={placa ? 'placa' : 'repartidor'} />}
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
      <img
        src={`/fotos/${foto}.webp`}
        srcSet={alta(foto)}
        sizes="(min-width: 960px) 60vw, 100vw"
        alt=""
        style={{ objectPosition: foco }}
      />
      <h1 className={s.titulo}>{titulo}</h1>
      {texto ? <p>{texto}</p> : null}
      {children}
    </section>
  );
}
