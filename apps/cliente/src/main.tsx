import '@domix/ui/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('#root no encontrado');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Revisa si hay versión nueva al volver a la pestaña y cada 30 minutos.
if ('serviceWorker' in navigator) {
  const revisar = () =>
    void navigator.serviceWorker.getRegistration().then((r) => r?.update().catch(() => undefined));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revisar();
  });
  window.setInterval(revisar, 30 * 60_000);
}
