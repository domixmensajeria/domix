import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { BrowserRouter } from 'react-router';
import { CourierSessionProvider, PlacaBlancaGate } from './lib/CourierSessionProvider';
import { RepEntrega, screenRoutes } from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/entregas', Component: RepEntrega, layout: 'desktop' },
];

export function App() {
  return (
    <BrowserRouter>
      <CourierSessionProvider>
        <PlacaBlancaGate>
          <ScreenRouter routes={routes} fallbackPath="/" />
        </PlacaBlancaGate>
      </CourierSessionProvider>
    </BrowserRouter>
  );
}
