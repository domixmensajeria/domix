'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Icon } from './ui';
import { useIdioma } from '../context/IdiomaProvider';
import { useCourierSession } from '../context/CourierSessionProvider';

const TABS_BASE = [
  { clave: 'inicio', path: '/home', icon: 'home' },
  { clave: 'ganancias', path: '/ganancias', icon: 'payments' },
  { clave: 'entregas', path: '/entregas', icon: 'receipt_long' },
  { clave: 'cuenta', path: '/cuenta', icon: 'person' },
];

/* Barra flotante tipo píldora (estilo Rappi), centrada en cualquier pantalla. */
export default function BottomNav({ badges = {} }) {
  const { tipoConductor } = useCourierSession();
  const acento = { taxi: '#f3b13c', placa_blanca: '#2fbf99' }[tipoConductor] || '#5FBF45';
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useIdioma();
  const TABS = tipoConductor === 'placa_blanca'
    ? [{ clave: 'viajes', path: '/cali', icon: 'airport_shuttle' }, TABS_BASE[1], TABS_BASE[3]]
    : tipoConductor === 'taxi'
      ? [TABS_BASE[0], TABS_BASE[1], { clave: 'carreras', path: '/entregas', icon: 'local_taxi' }, TABS_BASE[3]]
      : TABS_BASE;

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
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '6px 8px',
        background: 'rgba(20, 20, 24, 0.88)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.12)',
      }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.path;
        const badge = badges[tab.path];
        return (
          <button
            key={tab.path}
            type="button"
            onClick={() => router.push(tab.path)}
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
              transition: 'background .15s ease, color .15s ease',
            }}
          >
            <Icon name={tab.icon} size={20} fill={active} color={active ? '#fff' : 'rgba(255, 255, 255, 0.62)'} />
            <span style={{ font: active ? '800 10.5px Manrope,sans-serif' : '600 10.5px Manrope,sans-serif' }}>
              {t(`nav.${tab.clave}`)}
            </span>
            {active && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: acento, marginTop: 1 }} />
            )}
            {badge > 0 && (
              <span style={{
                position: 'absolute', top: 5, right: '50%', marginRight: -20,
                minWidth: 16, height: 16, padding: '0 4px', borderRadius: 99,
                background: 'var(--error)', color: '#fff', fontSize: 10, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
