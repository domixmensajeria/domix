import { img_d1b9d809 } from '@domix/assets';
import { copFormatter } from '@domix/core';
import { PhoneViewport } from '@domix/ui';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Ajustes } from './lib/Ajustes';
import { useClientSession } from './lib/ClientSessionProvider';
import styles from './escritorio.module.css';

/** Barra superior del sitio en computador y tablet; en celular se usa la app. */
export function MarcoEscritorio({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { verified, wallet } = useClientSession();
  const nombre = localStorage.getItem('domix_cliente_nombre') ?? '';
  const iniciales = nombre
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className={styles.sitio}>
      {/* El pago ocupa toda la pantalla, como en el diseño. */}
      {pathname === '/pedir/pago' ? null : (
        <header
          className={styles.barra}
          data-lleno={['/cali', '/pedir', '/web/pedir'].includes(pathname) || undefined}
        >
          <div>
            <Link to="/" className={styles.logo}>
              <img src={img_d1b9d809} alt="Domix" />
            </Link>
            <nav aria-label="Secciones">
              {(
                [
                  ['/pedir', 'Pedir'],
                  ['/cali', 'Viajes a Cali'],
                  ['/logistica', 'Logística'],
                  ['/pedidos', 'Actividad'],
                ] as const
              ).map(([a, n]) => (
                <Link key={a} to={a} aria-current={pathname === a ? 'page' : undefined}>
                  {n}
                </Link>
              ))}
            </nav>
            <Ajustes />
            <Link to="/cuenta" className={styles.cuenta}>
              <span>{iniciales || 'D'}</span>
              {verified && wallet ? copFormatter(wallet.saldo) : 'Mi cuenta'}
            </Link>
          </div>
        </header>
      )}
      {children}
    </div>
  );
}

/** Pantalla de app dentro del sitio: columna centrada. Pedir y Pagar ya traen diseño ancho. */
export function ColumnaEscritorio({
  ancho,
  amplia,
  oscura,
  children,
}: {
  ancho: boolean;
  amplia?: boolean;
  /** Pantallas de fondo azul noche: conservan su color dentro de la página. */
  oscura?: boolean;
  children: ReactNode;
}) {
  if (ancho) return <>{children}</>;
  return (
    <div
      className={[styles.columna, amplia && styles.amplia, oscura && styles.oscura]
        .filter(Boolean)
        .join(' ')}
    >
      <PhoneViewport>{children}</PhoneViewport>
    </div>
  );
}
