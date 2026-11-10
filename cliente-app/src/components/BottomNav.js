'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './ui';
import { useIdioma } from '../context/IdiomaProvider';
import { useClientSession } from '../context/ClientSessionProvider';

const TABS = [
  { clave: 'inicio', path: '/', icon: 'home' },
  { clave: 'servicios', path: '/servicios', icon: 'menu' },
  { clave: 'actividad', path: '/pedidos', icon: 'receipt_long' },
  { clave: 'cuenta', path: '/cuenta', icon: 'person' },
];

/* Barra flotante tipo píldora, con navegación ultra rápida prefetch y sin parpadeos. */
export default function BottomNav({ badges = {} }) {
  const pathname = usePathname();
  const { t } = useIdioma();
  const session = useClientSession();
  const pendientesGlobal = session?.pendientes || 0;

  return (
    <nav
      aria-label="Navegación principal"
      style={{
        position: 'absolute', bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))', left: 12, right: 12, height: 62,
        borderRadius: 99, background: 'var(--bg)',
        boxShadow: 'var(--sh3), 0 0 0 1px var(--bd2)',
        display: 'flex', alignItems: 'center', padding: 5, zIndex: 50,
        contain: 'layout style paint',
      }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.path || (tab.path === '/servicios' && pathname.startsWith('/servicios'));
        const badge = badges[tab.path] !== undefined ? badges[tab.path] : (tab.path === '/pedidos' ? pendientesGlobal : 0);
        return (
          <Link
            key={tab.path}
            href={tab.path}
            prefetch={true}
            className="dx-toque"
            style={{
              flex: 1, height: 52, borderRadius: 99, position: 'relative',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
              background: active ? 'var(--sf2)' : 'transparent',
              color: active ? 'var(--tx)' : 'var(--mu)',
              textDecoration: 'none',
              transition: 'background .15s ease, color .15s ease',
            }}
          >
            <Icon name={tab.icon} size={21} fill={active} />
            <span style={{ font: '700 10.5px Manrope,sans-serif' }}>{t(`nav.${tab.clave}`)}</span>
            {badge > 0 && (
              <span style={{ position: 'absolute', top: 7, right: '50%', marginRight: -20, minWidth: 17, height: 17, padding: '0 4px', borderRadius: 99, background: 'var(--green)', color: '#fff', font: '800 10px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
