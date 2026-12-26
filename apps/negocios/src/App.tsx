import { ScreenRouter } from '@domix/ui';
import { useSeo, type PaginaSeo } from '@domix/ui/seo';
import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router';
import { screenRoutes } from './screen-routes';

const SITIO = 'https://negocios.domixmensajeria.com';
const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domix para negocios | Entregas, bodega y envíos a Cali',
    descripcion:
      'Tú vendes, Domix entrega. Domicilios desde $6.000, rutas de hasta 60 entregas desde $4.000, bodega y envíos entre Buenaventura y Cali.',
  },
  '/trabaja': {
    titulo: 'Trabaja con tu moto o tu placa blanca | Domix',
    descripcion:
      'Gana el 60% de cada entrega con tu moto o el 90% de cada pasajero a Cali con tu placa blanca. Regístrate en un minuto.',
  },
};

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
