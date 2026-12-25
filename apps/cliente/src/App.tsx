import { InstalarPwa, ScreenRouter, type AppScreenRoute } from '@domix/ui';
import { useSeo } from '@domix/ui/seo';
import { useSyncExternalStore, type ComponentType } from 'react';
import { BrowserRouter, useLocation } from 'react-router';
import { ClientSessionProvider } from './lib/ClientSessionProvider';
import { VigilarPedido } from './lib/pedidoActivo';
import { Introduccion } from './lib/Introduccion';
import './lib/coherencia.css';
import { PAGINAS, SITIO } from './paginas';
import { ColumnaEscritorio, MarcoEscritorio } from './MarcoEscritorio';
import { WebPago } from './screens/WebPago';
import { WebInicio } from './screens/WebInicio';
import { Servicios, screenRoutes } from './screen-routes';

const routes: readonly AppScreenRoute[] = [
  ...screenRoutes,
  { path: '/servicios/:id', Component: Servicios, layout: 'phone' },
];

/** Listas que en pantalla grande usan dos columnas. */
const AMPLIAS = [
  '/servicios',
  '/logistica',
  '/cuenta',
  '/pedidos',
  '/avisos',
  '/seguimiento/:code',
  '/masiva',
  '/cali/encomienda',
  '/bienvenida',
];

/** En computador y tablet: Inicio, Pedir, Pagar y Cali a lo ancho (diseño web); el resto centrado. */
function enEscritorio(ruta: AppScreenRoute): AppScreenRoute {
  const { path, Component, layout } = ruta;
  // Ingreso y código ya son pantallas completas en todos los tamaños.
  if (layout === 'desktop' && !path.startsWith('/web/')) return ruta;
  const Ancha =
    path === '/'
      ? WebInicio
      : ['/pedir/pago', '/web/pago'].includes(path)
        ? WebPago
        : ['/cali', '/pedir', '/web/pedir'].includes(path)
          ? Component
          : null;
  const Pantalla: ComponentType = () => (
    <MarcoEscritorio>
      <ColumnaEscritorio
        ancho={Ancha !== null}
        amplia={AMPLIAS.includes(path)}
        oscura={['/masiva', '/cali/encomienda'].includes(path)}
      >
        {Ancha ? <Ancha /> : <Component />}
      </ColumnaEscritorio>
    </MarcoEscritorio>
  );
  return { path, layout: 'desktop', Component: Pantalla };
}

const rutasEscritorio = routes.map(enEscritorio);
const CONSULTA = '(min-width: 768px) and (min-height: 500px)';
const escuchar = (avisar: () => void) => {
  const m = window.matchMedia(CONSULTA);
  m.addEventListener('change', avisar);
  return () => m.removeEventListener('change', avisar);
};

function Seo() {
  useSeo(SITIO, PAGINAS, useLocation().pathname);
  return null;
}

export function App() {
  const escritorio = useSyncExternalStore(escuchar, () => window.matchMedia(CONSULTA).matches);
  return (
    <BrowserRouter>
      <ClientSessionProvider>
        <Seo />
        <VigilarPedido />
        <Introduccion />
        <ScreenRouter routes={escritorio ? rutasEscritorio : routes} fallbackPath="/" />
        <InstalarPwa variante="prompt" retrasoMs={20000} />
      </ClientSessionProvider>
    </BrowserRouter>
  );
}
