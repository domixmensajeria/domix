import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { BrowserRouter } from 'react-router';
import { ClientSessionProvider } from './lib/ClientSessionProvider';
import { Servicios, screenRoutes } from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/servicios/:id', Component: Servicios, layout: 'phone' },
];

export function App() {
  return (
    <BrowserRouter>
      <ClientSessionProvider>
        <ScreenRouter routes={routes} fallbackPath="/" />
      </ClientSessionProvider>
    </BrowserRouter>
  );
}
