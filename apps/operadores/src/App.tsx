import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { useSeo } from '@domix/ui/seo';
import { BrowserRouter, useLocation } from 'react-router';
import { CourierSessionProvider, PlacaBlancaGate } from './lib/CourierSessionProvider';
import { Llamadas } from './lib/Llamadas';
import { PAGINAS, SITIO } from './paginas';
import { RepEntrega, screenRoutes } from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/entregas', Component: RepEntrega, layout: 'desktop' },
];

function Seo() {
  useSeo(SITIO, PAGINAS, useLocation().pathname);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <Seo />
      <CourierSessionProvider>
        <PlacaBlancaGate>
          <Llamadas>
            <ScreenRouter routes={routes} fallbackPath="/" />
          </Llamadas>
        </PlacaBlancaGate>
      </CourierSessionProvider>
    </BrowserRouter>
  );
}
