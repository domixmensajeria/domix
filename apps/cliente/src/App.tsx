import { ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { BrowserRouter } from 'react-router';
import { ClientSessionProvider } from './lib/ClientSessionProvider';
import { Cuenta, Servicios, screenRoutes } from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/servicios/:id', Component: Servicios, layout: 'phone' },
  { path: '/privacidad', Component: Cuenta, layout: 'phone' },
  { path: '/terminos', Component: Cuenta, layout: 'phone' },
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
