import { img_d1b9d809 } from '@domix/assets';
import { copFormatter } from '@domix/core';
import { PhoneViewport } from '@domix/ui';
import { BotonWhatsApp } from '@domix/ui/sitio';
import { UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Ajustes } from './lib/Ajustes';
import { useClientSession } from './lib/ClientSessionProvider';
import styles from './escritorio.module.css';

/** Computador y tablet: logo, bandera, luna y cuenta sueltos arriba; el menú es la barra flotante. */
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
      <header className={styles.tope}>
        <Link to="/" className={styles.logo}>
          <img src={img_d1b9d809} alt="Domix" />
        </Link>
        <div className={styles.siempre}>
          <Ajustes />
          <Link to="/cuenta" className={styles.cuenta}>
            <span>{iniciales || <UserRound size={16} aria-hidden="true" />}</span>
            {verified && wallet ? copFormatter(wallet.saldo) : 'Mi cuenta'}
          </Link>
        </div>
      </header>
      {children}
      {/^\/(chat|soporte)/.test(pathname) ? null : (
        <BotonWhatsApp desde={`domixmensajeria.com${pathname === '/' ? '' : pathname}`} />
      )}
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
