import '@domix/ui/global.css';
import { montarCon } from '@domix/ui';
import { iniciarIdioma } from '@domix/ui/idioma';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { iniciarOndas } from './ondas';
import { screenRoutes } from './screen-routes';

const root = document.getElementById('root');
if (!root) throw new Error('#root no encontrado');
montarCon(screenRoutes, location.pathname, () =>
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
iniciarIdioma(() => import('./en'));
iniciarOndas();
