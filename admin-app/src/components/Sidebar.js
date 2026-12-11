'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Icon } from './ui';
import { useOps } from '../context/OpsProvider';
import { useIdioma } from '../context/IdiomaProvider';
import { useAuth } from '../context/AuthProvider';

const NAV = [
  {
    clave: 'operacion',
    items: [
      { clave: 'dashboard', path: '/', icon: 'dashboard' },
      { clave: 'pedidos', path: '/pedidos', icon: 'receipt_long', badge: 'pending' },
      { clave: 'cali', label: 'Viajes a Cali', path: '/cali', icon: 'directions_bus', tag: 'PLACA BLANCA' },
      { clave: 'masiva', label: 'Entrega masiva', path: '/masiva', icon: 'local_shipping', tag: 'B2B' },
      { clave: 'mapa', path: '/mapa', icon: 'explore' },
      { clave: 'bandeja', path: '/bandeja', icon: 'chat', tag: 'IA' },
    ],
  },
  {
    clave: 'red',
    items: [
      { clave: 'repartidores', path: '/repartidores', icon: 'two_wheeler' },
      { clave: 'solicitudes', label: 'Solicitudes', path: '/solicitudes', icon: 'how_to_reg', tag: 'NUEVAS' },
      { clave: 'sedes', path: '/sedes', icon: 'location_city' },
    ],
  },
  {
    clave: 'dinero',
    items: [
      { clave: 'pagos', path: '/pagos', icon: 'account_balance_wallet', badge: 'retiros' },
      { clave: 'despacho', path: '/despacho', icon: 'tune' },
      { clave: 'turbo', path: '/turbo', icon: 'bolt', tag: 'PRO' },
    ],
  },
  {
    clave: 'sistema',
    items: [
      { clave: 'equipo', path: '/equipo', icon: 'shield_person' },
      { clave: 'api_docs', path: '/api-docs', icon: 'api', tag: 'SWAGGER' },
    ],
  },
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { stats, mobileNavOpen, setMobileNavOpen } = useOps();
  const { t } = useIdioma();
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === 'coordinador' || usuario?.rol === 'despachador';
  const gruposVisibles = NAV.filter((g) => !esCoordinador || !['dinero', 'sistema'].includes(g.clave)).map((g) => ({
    ...g,
    items: esCoordinador && g.clave === 'red' ? g.items.filter((n) => n.clave !== 'sedes') : g.items,
  }));

  const handleNav = (path) => {
    setMobileNavOpen(false);
    router.push(path);
  };

  const navContent = (
    <>
      {/* Marca */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ width: 38, height: 38, borderRadius: 11, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', overflow: 'hidden' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/domix-tile.webp" alt="Domix" style={{ width: 38, height: 38, objectFit: 'cover' }} />
          </span>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2.5 }}>
              <span style={{ font: '800 17px/1 Manrope,sans-serif', letterSpacing: '-.05em' }}>
                Domi<span style={{ color: '#5FBF45' }}>X</span>
              </span>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#5FBF45', marginBottom: 3 }} />
            </span>
            <span style={{ display: 'block', font: '600 9px Manrope,sans-serif', letterSpacing: '.12em', color: 'rgba(255,255,255,.45)', marginTop: 4 }}>
              EQUIPO · BUENAVENTURA
            </span>
          </span>
        </div>
        {mobileNavOpen && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,.1)', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon name="close" size={18} />
          </button>
        )}
      </div>

      {/* Navegación agrupada */}
      <nav className="sb" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {gruposVisibles.map((group) => (
          <div key={group.clave} style={{ marginBottom: 16 }}>
            <div style={{ font: '600 9.5px Manrope,sans-serif', letterSpacing: '.12em', color: 'rgba(255,255,255,.34)', padding: '0 11px 7px' }}>
              {t(`nav.${group.clave}`)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {group.items.map((n) => {
                const active = pathname === n.path;
                const badge = n.badge === 'pending' ? stats.pending
                  : n.badge === 'retiros' ? stats.porResolver
                  : 0;
                return (
                  <button key={n.path} className="dx-navitem" data-active={active} onClick={() => handleNav(n.path)}>
                    <Icon name={n.icon} size={19} fill={active} />
                    <span style={{ flex: 1 }}>{n.label || t(`nav.${n.clave}`)}</span>
                    {badge > 0 && (
                      <span className="num" style={{ minWidth: 19, height: 19, padding: '0 5px', borderRadius: 99, background: '#c98a1e', color: '#fff', font: "700 10.5px 'IBM Plex Mono',monospace", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {badge}
                      </span>
                    )}
                    {n.tag && (
                      <span style={{ padding: '2px 6px', borderRadius: 99, background: 'rgba(95,191,69,.18)', color: '#8FD46E', font: '800 8.5px Manrope,sans-serif', letterSpacing: '.06em' }}>
                        {n.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Pie: quién está operando */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 11px 0', borderTop: '1px solid rgba(255,255,255,.09)' }}>
        <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '700 12px Manrope,sans-serif', flex: 'none' }}>
          DX
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', font: '700 12px Manrope,sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{usuario?.nombre || t('nav.equipoDomix')}</span>
          <span style={{ display: 'block', font: '500 10.5px Manrope,sans-serif', color: 'rgba(255,255,255,.45)', marginTop: 1 }}>{esCoordinador ? 'Coordinador · Operación' : t('nav.operaciones')}</span>
        </span>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="dx-sidebar">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <>
          <div className="dx-mobile-drawer-backdrop" onClick={() => setMobileNavOpen(false)} />
          <aside className="dx-mobile-drawer">
            {navContent}
          </aside>
        </>
      )}

      {/* Mobile Bottom Dock (para acceso instantáneo en celular) */}
      <nav className="dx-admin-bottom-nav">
        {[
          { label: 'Inicio', path: '/', icon: 'dashboard' },
          { label: 'Pedidos', path: '/pedidos', icon: 'receipt_long', badge: stats.pending },
          { label: 'Cali', path: '/cali', icon: 'directions_bus' },
          { label: 'Mapa', path: '/mapa', icon: 'explore' },
          { label: 'Más', action: () => setMobileNavOpen(true), icon: 'menu', badge: stats.porResolver },
        ].map((item, idx) => {
          const active = item.path ? pathname === item.path : false;
          return (
            <button
              key={idx}
              type="button"
              className="dx-admin-bottom-item"
              data-active={active}
              onClick={item.action || (() => handleNav(item.path))}
            >
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={item.icon} size={20} fill={active} />
                {item.badge > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -10,
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 99,
                      background: '#c98a1e',
                      color: '#fff',
                      fontSize: 9.5,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
