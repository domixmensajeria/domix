import '@domix/ui/global.css';
import { cuandoHayaCalma, montarCon, precargarMapa } from '@domix/ui';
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
cuandoHayaCalma(() => {
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  if (!ahorra)
    void Promise.allSettled(screenRoutes.map((r) => r.Component.traer?.())).then(precargarMapa);
});
