import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { BrowserRouter } from 'react-router';
import { AdminGuard, PanelAuthProvider } from './lib/PanelAuthProvider';
import { GuiaPanel } from './lib/GuiaPanel';
import {
  AdminEquipo,
  AdminInicio,
  AdminPedidos,
  AdminTarifas,
  screenRoutes,
} from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/mapa', Component: AdminPedidos, layout: 'desktop' },
  { path: '/turbo', Component: AdminTarifas, layout: 'desktop' },
  { path: '/sedes', Component: AdminEquipo, layout: 'desktop' },
  { path: '/api-docs', Component: AdminInicio, layout: 'desktop' },
];

export function App() {
  return (
    <BrowserRouter>
      <PanelAuthProvider>
        <AdminGuard>
          <ScreenRouter routes={routes} fallbackPath="/" />
          <GuiaPanel />
        </AdminGuard>
      </PanelAuthProvider>
    </BrowserRouter>
  );
}
