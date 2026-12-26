import '@domix/ui/global.css';
import { montarCon, precargarMapa } from '@domix/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { screenRoutes } from './screen-routes';
import { getSession } from '@domix/api/storage';

const root = document.getElementById('root');
if (!root) throw new Error('#root no encontrado');
montarCon(
  screenRoutes,
  location.pathname === '/' && getSession()
    ? localStorage.getItem('domix_vehiculo') === 'placa_blanca'
      ? '/cali'
      : '/home'
    : location.pathname,
  () =>
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
);

// Con la app ya abierta, trae las demás pantallas: al tocarlas aparecen sin espera ni parpadeo.
const ahorra = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  ?.saveData;
if (!ahorra)
  window.addEventListener('load', () =>
    window.setTimeout(() => {
      void Promise.allSettled(screenRoutes.map((r) => r.Component.traer?.())).then(precargarMapa);
    }, 1500),
  );
