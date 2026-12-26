import '@domix/ui/global.css';
import { cuandoHayaCalma, montarCon, precargarMapa } from '@domix/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { screenRoutes } from './screen-routes';
import { iniciarIdioma } from '@domix/ui/idioma';
import './lib/imagenes';

const root = document.getElementById('root');
if (!root) throw new Error('#root no encontrado');
montarCon(screenRoutes, location.pathname, () =>
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);

iniciarIdioma(() => import('./lib/en'));

// Revisa si hay versión nueva al volver a la pestaña y cada 30 minutos.
if ('serviceWorker' in navigator) {
  const revisar = () =>
    void navigator.serviceWorker.getRegistration().then((r) => r?.update().catch(() => undefined));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revisar();
  });
  window.setInterval(revisar, 30 * 60_000);
}

// Con la app ya abierta, trae las demás pantallas: al tocarlas aparecen sin espera ni parpadeo.
const ahorra = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  ?.saveData;
cuandoHayaCalma(() => {
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  if (!ahorra)
    void Promise.allSettled(screenRoutes.map((r) => r.Component.traer?.())).then(precargarMapa);
});
