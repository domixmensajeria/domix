import { useEffect } from 'react';
import { getPanelBadges, usePanelStore } from './panelStore';
import { usePanelAuth } from './PanelAuthProvider';

const ROL_TXT = { admin: 'Super admin', coordinador: 'Coordinador', despachador: 'Despachador' };

/** Contador del menú lateral; no se muestra en cero. */
export function NavBadge({
  tipo,
  className,
}: {
  tipo: 'pedidos' | 'bandeja' | 'solicitudes';
  className: string | undefined;
}) {
  const b = getPanelBadges(usePanelStore());
  const n =
    tipo === 'pedidos' ? b.liveOrders : tipo === 'bandeja' ? b.unreadInbox : b.pendingApplicants;
  return n > 0 ? <span className={className}>{n}</span> : null;
}

export function SesionIniciales() {
  const { session } = usePanelAuth();
  // En celular el menú es una fila que se desliza: deja a la vista la sección actual.
  useEffect(() => {
    document
      .querySelector('aside a[aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, []);
  return <>{(session?.firstName ?? 'DX').slice(0, 2).toUpperCase()}</>;
}

export function SesionNombre() {
  const { session } = usePanelAuth();
  return <>{session?.firstName ?? 'Equipo Domix'}</>;
}

export function SesionRol() {
  const { role, logout } = usePanelAuth();
  return (
    <>
      {ROL_TXT[role]}
      {' · '}
      <button
        type="button"
        onClick={logout}
        style={{
          border: 0,
          padding: 0,
          background: 'none',
          color: 'inherit',
          font: 'inherit',
          textDecoration: 'underline',
          cursor: 'pointer',
        }}
      >
        Salir
      </button>
    </>
  );
}
