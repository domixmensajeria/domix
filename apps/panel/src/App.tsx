import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { useSeo } from '@domix/ui/seo';
import { BrowserRouter, useLocation } from 'react-router';
import { PAGINAS, SITIO } from './paginas';
import { AdminGuard, PanelAuthProvider } from './lib/PanelAuthProvider';
import { Llamadas } from './lib/Llamadas';
import { MenuPanel } from './lib/MenuPanel';
import menu from './lib/MenuPanel.module.css';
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

function Seo() {
  useSeo(SITIO, PAGINAS, useLocation().pathname);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <Seo />
      <PanelAuthProvider>
        <AdminGuard>
          <MenuPanel />
          <div className={menu.contenido}>
            <Llamadas>
              <ScreenRouter routes={routes} fallbackPath="/" />
            </Llamadas>
          </div>
          <GuiaPanel />
        </AdminGuard>
      </PanelAuthProvider>
    </BrowserRouter>
  );
}
