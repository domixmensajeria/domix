import { Onboarding, type PaginaOnboarding } from '@domix/ui';
import { useState } from 'react';
import { usePanelAuth } from './PanelAuthProvider';

const PEDIDOS: PaginaOnboarding = {
  foto: '/fotos/reparto.webp',
  foco: '50% 25%',
  titulo: 'Todo lo que se mueve hoy',
  texto: 'Pedidos en vivo, repartidores conectados y salidas a Cali en un solo mapa.',
};
const PAGINAS: Record<string, PaginaOnboarding[]> = {
  despachador: [
    PEDIDOS,
    {
      foto: '/fotos/equipo.webp',
      foco: '50% 48%',
      titulo: 'Asigna en un toque',
      texto: 'Abre un pedido sin repartidor y elige quién lo lleva. El cliente se entera solo.',
    },
  ],
  coordinador: [
    PEDIDOS,
    {
      foto: '/fotos/equipo.webp',
      foco: '50% 48%',
      titulo: 'Aprueba a tu equipo',
      texto: 'En Solicitudes revisas documentos antes de activar a cada conductor.',
    },
  ],
  admin: [
    PEDIDOS,
    {
      foto: '/fotos/equipo.webp',
      foco: '50% 48%',
      titulo: 'Tu equipo y tus tarifas',
      texto: 'Decides quién entra, qué puede ver y cuánto cuesta cada servicio.',
    },
    {
      foto: '/fotos/bodega.webp',
      foco: '50% 22%',
      titulo: 'Cuida los datos',
      texto: 'En Datos personales respondes a quien pida corregir o borrar su información.',
    },
  ],
};
const CLAVE = 'domix_guia_panel_';

/** La primera vez que cada rol entra, le muestra lo que puede hacer. */
export function GuiaPanel() {
  const { session, role } = usePanelAuth();
  const [vistas, setVistas] = useState<Record<string, boolean>>({});
  if (!session?.token || vistas[role] || localStorage.getItem(CLAVE + role)) return null;
  return (
    <Onboarding
      key={role}
      id={`panel_${role}`}
      paginas={PAGINAS[role] ?? [PEDIDOS]}
      accion="Entrar al panel"
      cerrar={() => {
        localStorage.setItem(CLAVE + role, '1');
        setVistas((v) => ({ ...v, [role]: true }));
      }}
    />
  );
}
