'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './ui';
import { useIdioma } from '../context/IdiomaProvider';
import { useClientSession } from '../context/ClientSessionProvider';

const TABS = [
  { clave: 'inicio', path: '/', icon: 'home' },
  { clave: 'servicios', path: '/servicios', icon: 'apps' },
  { clave: 'actividad', path: '/pedidos', icon: 'receipt_long' },
  { clave: 'cuenta', path: '/cuenta', icon: 'person' },
];

/* Barra flotante tipo píldora (estilo Rappi), centrada en cualquier pantalla. */
export default function BottomNav({ badges = {} }) {
  const pathname = usePathname();
  const { t } = useIdioma();
  const session = useClientSession();
  const pendientesGlobal = session?.pendientes || 0;

  return (
    <nav
      aria-label="Navegación principal"
      style={{
        position: 'absolute',
        bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(calc(100% - 24px), 460px)',
        height: 64,
        borderRadius: 999,
        background: 'rgba(20, 20, 24, 0.88)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.12)',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '6px 8px',
        zIndex: 50,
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
              flex: 1,
              height: 50,
              borderRadius: 999,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              background: active ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
              color: active ? '#fff' : 'rgba(255, 255, 255, 0.62)',
              textDecoration: 'none',
              transition: 'background .15s ease, color .15s ease',
            }}
          >
            <Icon name={tab.icon} size={20} fill={active} color={active ? '#fff' : 'rgba(255, 255, 255, 0.62)'} />
            <span style={{ font: active ? '800 10.5px Manrope,sans-serif' : '600 10.5px Manrope,sans-serif' }}>
              {t(`nav.${tab.clave}`)}
            </span>
            {active && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#5FBF45', marginTop: 1 }} />
            )}
            {badge > 0 && (
              <span style={{
                position: 'absolute', top: 5, right: '50%', marginRight: -20,
                minWidth: 16, height: 16, padding: '0 4px', borderRadius: 99,
                background: '#5FBF45', color: '#fff', font: '800 10px Manrope,sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
