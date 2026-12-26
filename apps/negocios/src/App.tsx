import { ScreenRouter } from '@domix/ui';
import { useSeo } from '@domix/ui/seo';
import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router';
import { PAGINAS, SITIO } from './paginas';
import { screenRoutes } from './screen-routes';

/** Título de cada página, y arriba de todo al pasar de una a otra. */
function Pagina() {
  const { pathname, hash } = useLocation();
  useSeo(SITIO, PAGINAS, pathname);
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <Pagina />
      <ScreenRouter routes={screenRoutes} fallbackPath="/" />
    </BrowserRouter>
  );
}
